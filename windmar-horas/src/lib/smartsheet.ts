import { redis } from './redis'

const VENDORS_SHEET_ID = '3063424633595780'
const FOLLOWUP_SHEET_ID = '8150231922567044'
const CACHE_TTL = 6 * 60 * 60 // 6 hours

export type Vendedor = {
  email: string
  name: string
  salesRole: string
  ciudad: string
  supervisorRegional: string
}

export type FollowUpEntry = {
  email: string
  leads: number
  citas: number
  orientaciones: number
}

async function fetchSmartsheet(sheetId: string) {
  const token = process.env.SMARTSHEET_TOKEN
  if (!token) throw new Error('SMARTSHEET_TOKEN not configured')
  const res = await fetch(`https://api.smartsheet.com/2.0/sheets/${sheetId}`, {
    headers: { Authorization: `Bearer ${token}` },
    next: { revalidate: 0 },
  })
  if (!res.ok) throw new Error(`Smartsheet error: ${res.status}`)
  return res.json()
}

export async function getVendedores(): Promise<Vendedor[]> {
  if (!process.env.SMARTSHEET_TOKEN) return []
  const cached = await redis.get<string>('smartsheet:vendedores')
  if (cached) return typeof cached === 'string' ? JSON.parse(cached) : cached

  const data = await fetchSmartsheet(VENDORS_SHEET_ID)
  const cols = data.columns.map((c: { title: string }) => c.title)
  const vendedores: Vendedor[] = data.rows.map((row: { cells: { value: unknown }[] }) => {
    const get = (name: string) => {
      const idx = cols.indexOf(name)
      return idx >= 0 ? String(row.cells[idx]?.value || '') : ''
    }
    return {
      email: get('Email').toLowerCase(),
      name: get('Nombre'),
      salesRole: get('Sales Role'),
      ciudad: get('Ciudad'),
      supervisorRegional: get('Supervisor Regional'),
    }
  })

  await redis.setex('smartsheet:vendedores', CACHE_TTL, JSON.stringify(vendedores))
  return vendedores
}

export async function getFollowUp(): Promise<FollowUpEntry[]> {
  if (!process.env.SMARTSHEET_TOKEN) return []
  const cached = await redis.get<string>('smartsheet:followup')
  if (cached) return typeof cached === 'string' ? JSON.parse(cached) : cached

  const data = await fetchSmartsheet(FOLLOWUP_SHEET_ID)
  const cols = data.columns.map((c: { title: string }) => c.title)
  const entries: FollowUpEntry[] = data.rows.map((row: { cells: { value: unknown }[] }) => {
    const get = (name: string) => {
      const idx = cols.indexOf(name)
      return idx >= 0 ? Number(row.cells[idx]?.value || 0) : 0
    }
    const emailIdx = cols.indexOf('Email')
    return {
      email: emailIdx >= 0 ? String(row.cells[emailIdx]?.value || '').toLowerCase() : '',
      leads: get('Leads'),
      citas: get('Citas'),
      orientaciones: get('Orientaciones'),
    }
  })

  await redis.setex('smartsheet:followup', CACHE_TTL, JSON.stringify(entries))
  return entries
}
