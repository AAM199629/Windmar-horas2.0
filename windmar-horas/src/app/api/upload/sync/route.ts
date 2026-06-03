import { NextRequest, NextResponse } from 'next/server'
import { getShiftsFromSTIP } from '@/lib/stip'
import { buildWeeklyReport } from '@/lib/shifter'
import { saveWeeklyReport } from '@/lib/kv'
import { redis } from '@/lib/redis'
import type { ShiftRow } from '@/lib/types'

export async function POST(req: NextRequest) {
  try {
    const { from, to, weekKey } = await req.json()

    if (!from || !to || !weekKey) {
      return NextResponse.json({ error: 'from, to, and weekKey required', code: 'MISSING_PARAMS' }, { status: 400 })
    }

    const stipRows = await getShiftsFromSTIP(from, to)

    const rows: ShiftRow[] = stipRows.map(r => ({
      name: r.shift_name || '',
      email: r.user_email || '',
      shiftId: r.shift_id || '',
      shiftName: r.shift_name || '',
      location: r.shift_location || '',
      shiftType: r.shift_type || '',
      shiftStatus: (r.user_status || '') as ShiftRow['shiftStatus'],
      date: r.shift_date || '',
      startTime: r.shift_datetime?.split(' ')[1]?.slice(0, 5) || '',
      endTime: '',
      region: '',
      userId: r.user_id || '',
      clockIn: r.user_clock_in_datetime || '',
      adminClockIn: '',
      clockOut: r.user_clock_out_datetime || '',
      adminClockOut: '',
      autoClockedOut: 'No',
      shiftHours: '0:00',
      reasonForLeaving: '',
    }))

    const report = buildWeeklyReport(rows, weekKey)
    await saveWeeklyReport(report)

    await Promise.all([
      redis.del('ventas:trends:6'),
      redis.del('ventas:trends:12'),
    ])

    return NextResponse.json({ ok: true, weekKey, employeeCount: report.employees.length })
  } catch (err) {
    console.error('[upload/sync]', err)
    return NextResponse.json({ error: 'Internal server error', code: 'INTERNAL' }, { status: 500 })
  }
}
