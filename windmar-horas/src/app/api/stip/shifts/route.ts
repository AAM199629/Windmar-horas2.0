import { NextRequest, NextResponse } from 'next/server'
import { getShiftsFromSTIP } from '@/lib/stip'
import { getVendedores } from '@/lib/smartsheet'
import { buildWeeklyReport } from '@/lib/shifter'
import type { ShiftRow } from '@/lib/types'

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl
  const from = searchParams.get('from')
  const to = searchParams.get('to')
  const role = searchParams.get('role')
  const region = searchParams.get('region')
  const search = searchParams.get('search')?.toLowerCase()
  const supervisor = searchParams.get('supervisor')
  const page = Number(searchParams.get('page') || 1)
  const limit = Number(searchParams.get('limit') || 50)

  if (!from || !to) return NextResponse.json({ error: 'from and to required', code: 'MISSING_PARAMS' }, { status: 400 })

  try {
    const [stipRows, vendedores] = await Promise.all([
      getShiftsFromSTIP(from, to),
      getVendedores(),
    ])

    const vendedorMap = new Map(vendedores.map(v => [v.email.toLowerCase(), v]))

    // Convert STIP rows to ShiftRow format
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

    const weekKey = `${from}_${to}`
    const report = buildWeeklyReport(rows, weekKey)

    // Apply filters using Smartsheet data
    let employees = report.employees.map(emp => ({
      ...emp,
      vendedor: vendedorMap.get(emp.email.toLowerCase()),
    }))

    if (role) employees = employees.filter(e => e.vendedor?.salesRole === role)
    if (region) employees = employees.filter(e => e.vendedor?.ciudad === region)
    if (search) employees = employees.filter(e =>
      e.name.toLowerCase().includes(search) ||
      e.email.toLowerCase().includes(search)
    )
    if (supervisor) employees = employees.filter(e =>
      e.vendedor?.supervisorRegional === supervisor
    )

    const total = employees.length
    const paginated = employees.slice((page - 1) * limit, page * limit)

    return NextResponse.json({
      weekKey,
      from,
      to,
      employees: paginated,
      channels: report.channels,
      pagination: { total, page, limit, hasMore: page * limit < total },
    })
  } catch (err) {
    console.error('[stip/shifts]', err)
    return NextResponse.json({ error: 'Internal server error', code: 'INTERNAL' }, { status: 500 })
  }
}
