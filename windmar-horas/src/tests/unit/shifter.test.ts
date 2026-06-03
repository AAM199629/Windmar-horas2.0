import { describe, it, expect } from 'vitest'
import { resolveCanal, parseHoursDecimal, parseShifterCSV, buildWeeklyReport } from '@/lib/shifter'
import type { ShiftRow } from '@/lib/types'

describe('resolveCanal', () => {
  // Excluded types
  it('returns excluded for showroom', () => expect(resolveCanal('showroom')).toBe('excluded'))
  it('returns excluded for meeting room', () => expect(resolveCanal('meeting room')).toBe('excluded'))
  it('returns excluded for reuniones', () => expect(resolveCanal('reuniones')).toBe('excluded'))
  it('returns excluded for media tour', () => expect(resolveCanal('media tour')).toBe('excluded'))
  it('returns excluded for asalariados', () => expect(resolveCanal('asalariados')).toBe('excluded'))
  it('returns excluded case-insensitive (SHOWROOM)', () => expect(resolveCanal('SHOWROOM')).toBe('excluded'))

  // Cambaceo variants
  it('returns cambaceo for canvaseo', () => expect(resolveCanal('canvaseo')).toBe('cambaceo'))
  it('returns cambaceo for cambaceo', () => expect(resolveCanal('cambaceo')).toBe('cambaceo'))
  it('returns cambaceo for canvaceo (typo)', () => expect(resolveCanal('canvaceo')).toBe('cambaceo'))
  it('returns cambaceo case-insensitive (CAMBACEO)', () => expect(resolveCanal('CAMBACEO')).toBe('cambaceo'))

  // Mall variants
  it('returns mall for booth malls', () => expect(resolveCanal('booth malls')).toBe('mall'))
  it('returns mall for booth mall', () => expect(resolveCanal('booth mall')).toBe('mall'))
  it('returns mall for home depot', () => expect(resolveCanal('home depot')).toBe('mall'))
  it('returns mall case-insensitive (HOME DEPOT)', () => expect(resolveCanal('HOME DEPOT')).toBe('mall'))

  // Independiente (default)
  it('returns independiente for unknown type', () => expect(resolveCanal('some other type')).toBe('independiente'))
  it('returns independiente for empty string', () => expect(resolveCanal('')).toBe('independiente'))
  it('returns independiente for booth (not "booth mall")', () => expect(resolveCanal('booth')).toBe('independiente'))
})

describe('parseHoursDecimal', () => {
  it('converts 08:30 to 8.5', () => expect(parseHoursDecimal('08:30')).toBe(8.5))
  it('converts 00:00 to 0', () => expect(parseHoursDecimal('00:00')).toBe(0))
  it('converts 10:00 to 10', () => expect(parseHoursDecimal('10:00')).toBe(10))
  it('converts 07:45 to 7.75', () => expect(parseHoursDecimal('07:45')).toBeCloseTo(7.75))
  it('converts 01:15 to 1.25', () => expect(parseHoursDecimal('01:15')).toBeCloseTo(1.25))
  it('returns 0 for empty string', () => expect(parseHoursDecimal('')).toBe(0))
  it('returns 0 for invalid format', () => expect(parseHoursDecimal('abc')).toBe(0))
})

describe('parseShifterCSV', () => {
  const CSV_HEADER = 'Name,Email,Shift ID,Shift Name,Location,Shift Type,Shift Status,Date,Start Time,End Time,Region,User ID,Clock In,Admin Clock In,Clock Out,Admin Clock Out,Auto Clocked-Out,Shift Hours,Reason For Leaving'

  it('returns empty array for header-only CSV', () => {
    expect(parseShifterCSV(CSV_HEADER)).toHaveLength(0)
  })

  it('returns empty array for empty string', () => {
    expect(parseShifterCSV('')).toHaveLength(0)
  })

  it('parses a valid row correctly', () => {
    const csv = `${CSV_HEADER}\nJuan Pérez,juan@windmar.com,1,Morning,Caguas,cambaceo,Completed,2026-05-01,09:00,17:00,PR,u1,09:00,,17:00,,No,08:00,`
    const rows = parseShifterCSV(csv)
    expect(rows).toHaveLength(1)
    expect(rows[0].name).toBe('Juan Pérez')
    expect(rows[0].email).toBe('juan@windmar.com')
    expect(rows[0].shiftType).toBe('cambaceo')
    expect(rows[0].shiftStatus).toBe('Completed')
    expect(rows[0].shiftHours).toBe('08:00')
    expect(rows[0].autoClockedOut).toBe('No')
  })

  it('filters out rows with missing date or shiftType', () => {
    const csv = `${CSV_HEADER}\n,juan@windmar.com,1,Morning,,,,2026-05-01,09:00,17:00,PR,u1,09:00,,17:00,,No,08:00,`
    const rows = parseShifterCSV(csv)
    // date exists but shiftType is empty → filtered out
    expect(rows).toHaveLength(0)
  })

  it('handles quoted fields', () => {
    const csv = `${CSV_HEADER}\n"Juan Pérez","juan@windmar.com","1","Morning","Caguas","cambaceo","Completed","2026-05-01","09:00","17:00","PR","u1","09:00","","17:00","","No","08:00",""`
    const rows = parseShifterCSV(csv)
    expect(rows).toHaveLength(1)
    expect(rows[0].name).toBe('Juan Pérez')
  })

  it('parses multiple rows', () => {
    const csv = [
      CSV_HEADER,
      'Juan,juan@windmar.com,1,Morning,Caguas,cambaceo,Completed,2026-05-01,09:00,17:00,PR,u1,09:00,,17:00,,No,08:00,',
      'Maria,maria@windmar.com,2,Evening,Ponce,home depot,Missed,2026-05-02,13:00,21:00,PR,u2,,,,,No,00:00,',
    ].join('\n')
    const rows = parseShifterCSV(csv)
    expect(rows).toHaveLength(2)
    expect(rows[1].email).toBe('maria@windmar.com')
    expect(rows[1].shiftStatus).toBe('Missed')
  })
})

describe('buildWeeklyReport', () => {
  const makeRow = (overrides: Partial<ShiftRow> = {}): ShiftRow => ({
    name: 'Juan Pérez',
    email: 'juan@windmar.com',
    shiftId: '1',
    shiftName: 'Morning',
    location: 'Caguas',
    shiftType: 'cambaceo',
    shiftStatus: 'Completed',
    date: '2026-05-01',
    startTime: '09:00',
    endTime: '17:00',
    region: 'San Juan',
    userId: 'u1',
    clockIn: '09:00',
    adminClockIn: '',
    clockOut: '17:00',
    adminClockOut: '',
    autoClockedOut: 'No',
    shiftHours: '08:00',
    reasonForLeaving: '',
    ...overrides,
  })

  it('excludes showroom shifts from employee list', () => {
    const rows = [makeRow({ shiftType: 'showroom' })]
    const report = buildWeeklyReport(rows, '2026-05-01_2026-05-07')
    expect(report.employees).toHaveLength(0)
  })

  it('excludes meeting room shifts from employee list', () => {
    const rows = [makeRow({ shiftType: 'meeting room' })]
    const report = buildWeeklyReport(rows, '2026-05-01_2026-05-07')
    expect(report.employees).toHaveLength(0)
  })

  it('calculates horasSinACO excluding auto-clocked-out shifts', () => {
    const rows = [
      makeRow({ shiftHours: '08:00', autoClockedOut: 'No' }),
      makeRow({ shiftHours: '02:00', autoClockedOut: 'Yes' }),
    ]
    const report = buildWeeklyReport(rows, '2026-05-01_2026-05-07')
    const emp = report.employees.find(e => e.email === 'juan@windmar.com')
    expect(emp?.horasSinACO).toBe(8)
    expect(emp?.horasConACO).toBe(10)
  })

  it('only counts Completed shifts for hours', () => {
    const rows = [
      makeRow({ shiftHours: '08:00', shiftStatus: 'Completed' }),
      makeRow({ shiftHours: '08:00', shiftStatus: 'Missed' }),
    ]
    const report = buildWeeklyReport(rows, '2026-05-01_2026-05-07')
    const emp = report.employees.find(e => e.email === 'juan@windmar.com')
    expect(emp?.horasConACO).toBe(8)
  })

  it('counts channel metrics correctly', () => {
    const rows = [
      makeRow({ shiftType: 'cambaceo', shiftStatus: 'Completed', email: 'a@test.com' }),
      makeRow({ shiftType: 'cambaceo', shiftStatus: 'Missed', email: 'b@test.com' }),
      makeRow({ shiftType: 'home depot', shiftStatus: 'Completed', email: 'c@test.com' }),
    ]
    const report = buildWeeklyReport(rows, '2026-05-01_2026-05-07')
    const cambaceo = report.channels.find(c => c.canal === 'cambaceo')
    const mall = report.channels.find(c => c.canal === 'mall')
    expect(cambaceo?.turnosCreados).toBe(2)
    expect(cambaceo?.turnosPonchados).toBe(1)
    expect(cambaceo?.turnosMissed).toBe(1)
    expect(mall?.turnosPonchados).toBe(1)
  })

  it('counts individuosUnicos only for Completed shifts', () => {
    const rows = [
      makeRow({ email: 'a@test.com', shiftStatus: 'Completed' }),
      makeRow({ email: 'a@test.com', shiftStatus: 'Completed' }),
      makeRow({ email: 'b@test.com', shiftStatus: 'Missed' }),
    ]
    const report = buildWeeklyReport(rows, '2026-05-01_2026-05-07')
    const cambaceo = report.channels.find(c => c.canal === 'cambaceo')
    expect(cambaceo?.individuosUnicos).toBe(1) // only 'a' completed
  })

  it('correctly identifies AM vs PM shifts', () => {
    const rows = [
      makeRow({ startTime: '09:00' }), // AM
      makeRow({ startTime: '13:00' }), // PM
      makeRow({ startTime: '12:00' }), // PM (>=12:00)
    ]
    const report = buildWeeklyReport(rows, '2026-05-01_2026-05-07')
    const cambaceo = report.channels.find(c => c.canal === 'cambaceo')
    expect(cambaceo?.turnosAM).toBe(1)
    expect(cambaceo?.turnosPM).toBe(2)
  })

  it('sets weekKey, from, and to from the weekKey parameter', () => {
    const rows = [makeRow()]
    const report = buildWeeklyReport(rows, '2026-05-01_2026-05-07')
    expect(report.weekKey).toBe('2026-05-01_2026-05-07')
    expect(report.from).toBe('2026-05-01')
    expect(report.to).toBe('2026-05-07')
  })

  it('returns three channel entries (cambaceo, mall, independiente)', () => {
    const rows = [makeRow()]
    const report = buildWeeklyReport(rows, '2026-05-01_2026-05-07')
    expect(report.channels).toHaveLength(3)
    const canales = report.channels.map(c => c.canal)
    expect(canales).toContain('cambaceo')
    expect(canales).toContain('mall')
    expect(canales).toContain('independiente')
  })

  it('groups multiple shifts for the same employee', () => {
    const rows = [
      makeRow({ shiftHours: '08:00', shiftStatus: 'Completed' }),
      makeRow({ shiftHours: '06:00', shiftStatus: 'Completed' }),
    ]
    const report = buildWeeklyReport(rows, '2026-05-01_2026-05-07')
    expect(report.employees).toHaveLength(1)
    const emp = report.employees[0]
    expect(emp.horasConACO).toBe(14)
  })

  it('handles empty rows array', () => {
    const report = buildWeeklyReport([], '2026-05-01_2026-05-07')
    expect(report.employees).toHaveLength(0)
    expect(report.channels).toHaveLength(3)
    report.channels.forEach(ch => {
      expect(ch.turnosCreados).toBe(0)
      expect(ch.turnosPonchados).toBe(0)
    })
  })

  it('counts sinAsignar for rows with no email', () => {
    const rows = [
      makeRow({ email: '' }),
      makeRow({ email: 'juan@windmar.com' }),
    ]
    const report = buildWeeklyReport(rows, '2026-05-01_2026-05-07')
    const cambaceo = report.channels.find(c => c.canal === 'cambaceo')
    expect(cambaceo?.sinAsignar).toBe(1)
  })
})
