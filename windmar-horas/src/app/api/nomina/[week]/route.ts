import { NextRequest, NextResponse } from 'next/server'
import { getNomina, saveNomina } from '@/lib/nomina-kv'
import { requireRole, getSessionUser } from '@/lib/session'

export async function GET(req: NextRequest, { params }: { params: Promise<{ week: string }> }) {
  const { week } = await params
  const user = await requireRole(['admin', 'supervisor'])
  if (!user) {
    return NextResponse.json({ error: 'Forbidden', code: 'FORBIDDEN' }, { status: 403 })
  }

  const data = await getNomina(week)
  return NextResponse.json(data || { weekKey: week, entries: [] })
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ week: string }> }) {
  const { week } = await params
  const user = await requireRole(['admin', 'supervisor'])
  if (!user) {
    return NextResponse.json({ error: 'Forbidden', code: 'FORBIDDEN' }, { status: 403 })
  }

  const caller = await getSessionUser()
  const body = await req.json()
  const data = {
    ...body,
    weekKey: week,
    savedAt: new Date().toISOString(),
    savedBy: caller?.email || 'unknown',
  }

  await saveNomina(week, data)
  return NextResponse.json({ ok: true })
}
