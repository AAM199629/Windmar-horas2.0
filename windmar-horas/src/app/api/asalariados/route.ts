import { NextRequest, NextResponse } from 'next/server'
import { getActiveAsalariados, getVentasFromRedshift } from '@/lib/redshift'
import { getAllComunicados } from '@/lib/asalariados-kv'
import { redis } from '@/lib/redis'
import type { VentaRow, ComunicadoRecord } from '@/lib/types'

const CACHE_TTL = 10 * 60
const MONTHLY_TARGET = 5

function pipelineToField(pipeline: string, financeCompany: string): keyof Pick<VentaRow, 'solar' | 'roofing' | 'water' | 'pps' | 'cdbg'> {
  const p = pipeline.toLowerCase()
  const f = (financeCompany || '').toLowerCase()
  if (f.includes('cdbg')) return 'cdbg'
  if (p.includes('roof')) return 'roofing'
  if (p.includes('water')) return 'water'
  if (p.includes('pps') || p.includes('pure profit') || p.includes('battery')) return 'pps'
  return 'solar'
}

export async function GET(req: NextRequest) {
  const month = req.nextUrl.searchParams.get('month') || new Date().toISOString().slice(0, 7)
  const [year, mon] = month.split('-').map(Number)
  const from = `${month}-01`
  const lastDay = new Date(year, mon, 0).getDate()
  const to = `${month}-${String(lastDay).padStart(2, '0')}`

  const cacheKey = `asalariados:data:${month}`

  try {
    const cached = await redis.get<string>(cacheKey)
    if (cached) {
      return NextResponse.json(typeof cached === 'string' ? JSON.parse(cached) : cached, {
        headers: { 'X-Cache': 'HIT' },
      })
    }

    const [asalariados, rawVentas, comunicados] = await Promise.all([
      getActiveAsalariados(),
      getVentasFromRedshift(from, to),
      getAllComunicados(),
    ])

    // Aggregate ventas per email + pipeline
    const ventasMap = new Map<string, VentaRow>()
    for (const v of rawVentas) {
      const key = v.email.toLowerCase()
      if (!ventasMap.has(key)) {
        ventasMap.set(key, {
          email: v.email,
          name: '',
          month,
          solar: 0, roofing: 0, water: 0, pps: 0, cdbg: 0, asistidas: 0, total: 0,
        })
      }
      const row = ventasMap.get(key)!
      const field = pipelineToField(v.pipeline, v.financeCompany)
      row[field] += 1
      if (v.isAssisted) row.asistidas += 1
      row.total += 1
    }

    const comunicadoByEmail = new Map(
      comunicados.map(c => [(c.email || '').toLowerCase(), c])
    )
    const comunicadoByName = new Map(
      comunicados.map(c => [(c.nombre || '').toLowerCase(), c])
    )

    const records = (asalariados as Array<{
      name: string; email: string | null; salesrole: string; hiredate?: string
    }>).map(a => {
      const emailKey = (a.email || '').toLowerCase()
      const ventaRow = ventasMap.get(emailKey)
      const comunicado: ComunicadoRecord =
        comunicadoByEmail.get(emailKey) ||
        comunicadoByName.get(a.name.toLowerCase()) ||
        { nombre: a.name, email: a.email || '', status: 'none', month }

      return {
        email: a.email || '',
        name: a.name,
        role: a.salesrole,
        hireDate: a.hiredate,
        monthlyTarget: MONTHLY_TARGET,
        weightedScore: ventaRow?.total ?? 0,
        comunicado,
        monthlyBreakdown: ventaRow ? [{ ...ventaRow, name: a.name }] : [],
      }
    })

    const result = { month, records }
    await redis.setex(cacheKey, CACHE_TTL, JSON.stringify(result))
    return NextResponse.json(result, { headers: { 'X-Cache': 'MISS' } })
  } catch (err) {
    console.error('[asalariados]', err)
    return NextResponse.json({ error: 'Internal server error', code: 'INTERNAL' }, { status: 500 })
  }
}
