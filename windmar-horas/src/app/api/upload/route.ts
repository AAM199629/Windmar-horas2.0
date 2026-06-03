import { NextRequest, NextResponse } from 'next/server'
import { parseShifterCSV, buildWeeklyReport } from '@/lib/shifter'
import { saveWeeklyReport } from '@/lib/kv'
import { redis } from '@/lib/redis'

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()
    const file = formData.get('file') as File | null
    const weekKey = formData.get('weekKey') as string | null

    if (!file || !weekKey) {
      return NextResponse.json({ error: 'file and weekKey required', code: 'MISSING_PARAMS' }, { status: 400 })
    }

    const text = await file.text()
    const rows = parseShifterCSV(text)
    const report = buildWeeklyReport(rows, weekKey)
    await saveWeeklyReport(report)

    // Invalidate caches
    await Promise.all([
      redis.del('ventas:trends:6'),
      redis.del('ventas:trends:12'),
    ])

    return NextResponse.json({ ok: true, weekKey, employeeCount: report.employees.length })
  } catch (err) {
    console.error('[upload]', err)
    return NextResponse.json({ error: 'Internal server error', code: 'INTERNAL' }, { status: 500 })
  }
}
