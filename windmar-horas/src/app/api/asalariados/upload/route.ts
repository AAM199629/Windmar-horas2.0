import { NextRequest, NextResponse } from 'next/server'
import { redis } from '@/lib/redis'
import { requireRole } from '@/lib/session'

export async function POST(req: NextRequest) {
  const user = await requireRole(['admin', 'supervisor'])
  if (!user) {
    return NextResponse.json({ error: 'Forbidden', code: 'FORBIDDEN' }, { status: 403 })
  }

  try {
    const formData = await req.formData()
    const file = formData.get('file') as File | null
    const month = formData.get('month') as string | null

    if (!file || !month) {
      return NextResponse.json({ error: 'file and month required', code: 'MISSING_PARAMS' }, { status: 400 })
    }

    const text = await file.text()
    const lines = text.split('\n').filter(l => l.trim())
    if (lines.length < 2) {
      return NextResponse.json({ error: 'Empty file', code: 'EMPTY_FILE' }, { status: 400 })
    }

    // Store raw CSV in Redis keyed by month
    await redis.set(`asalariados:ventas:${month}`, text)
    await redis.set('asalariados:ventas:uploadedAt', new Date().toISOString())

    return NextResponse.json({ ok: true, month, rowCount: lines.length - 1 })
  } catch (err) {
    console.error('[asalariados/upload]', err)
    return NextResponse.json({ error: 'Internal server error', code: 'INTERNAL' }, { status: 500 })
  }
}
