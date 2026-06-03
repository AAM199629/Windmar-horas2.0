import { NextRequest, NextResponse } from 'next/server'
import { deleteWeeklyReport } from '@/lib/kv'
import { requireRole } from '@/lib/session'

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ week: string }> }) {
  const { week } = await params
  const user = await requireRole(['admin'])
  if (!user) {
    return NextResponse.json({ error: 'Forbidden', code: 'FORBIDDEN' }, { status: 403 })
  }

  try {
    await deleteWeeklyReport(week)
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[upload/week DELETE]', err)
    return NextResponse.json({ error: 'Internal server error', code: 'INTERNAL' }, { status: 500 })
  }
}
