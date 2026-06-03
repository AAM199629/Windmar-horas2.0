import { NextRequest, NextResponse } from 'next/server'
import { getAllComunicados, saveComunicado } from '@/lib/asalariados-kv'
import { requireRole, getSessionUser } from '@/lib/session'

export async function GET() {
  const user = await requireRole(['admin', 'supervisor'])
  if (!user) {
    return NextResponse.json({ error: 'Forbidden', code: 'FORBIDDEN' }, { status: 403 })
  }

  const comunicados = await getAllComunicados()
  return NextResponse.json(comunicados)
}

export async function POST(req: NextRequest) {
  const user = await requireRole(['admin', 'supervisor'])
  if (!user) {
    return NextResponse.json({ error: 'Forbidden', code: 'FORBIDDEN' }, { status: 403 })
  }

  const caller = await getSessionUser()
  const body = await req.json()
  const record = {
    ...body,
    approvedBy: caller?.email,
    approvedAt: new Date().toISOString(),
  }
  await saveComunicado(record)
  return NextResponse.json({ ok: true })
}
