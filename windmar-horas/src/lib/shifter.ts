import type { ShiftRow, WeeklyReport, EmployeeSummary, DayShiftSummary, ChannelMetrics } from './types'
import { EXCLUDED_SHIFT_TYPES } from './constants'

export function resolveCanal(shiftType: string): 'cambaceo' | 'mall' | 'independiente' | 'excluded' {
  const t = shiftType.toLowerCase().trim()
  if (EXCLUDED_SHIFT_TYPES.some(e => t.includes(e))) return 'excluded'
  if (['canvaseo', 'cambaceo', 'canvaceo'].some(c => t.includes(c))) return 'cambaceo'
  if (['booth malls', 'booth mall', 'home depot'].some(m => t.includes(m))) return 'mall'
  return 'independiente'
}

export function parseHoursDecimal(hhMM: string): number {
  if (!hhMM || !hhMM.includes(':')) return 0
  const [h, m] = hhMM.split(':').map(Number)
  return h + (m || 0) / 60
}

export function parseShifterCSV(csvText: string): ShiftRow[] {
  const lines = csvText.split('\n').filter(l => l.trim())
  if (lines.length < 2) return []
  // Map CSV columns to ShiftRow fields
  return lines.slice(1).map(line => {
    const cols = line.split(',').map(c => c.replace(/^"|"$/g, '').trim())
    return {
      name: cols[0] || '',
      email: cols[1] || '',
      shiftId: cols[2] || '',
      shiftName: cols[3] || '',
      location: cols[4] || '',
      shiftType: cols[5] || '',
      shiftStatus: (cols[6] || '') as ShiftRow['shiftStatus'],
      date: cols[7] || '',
      startTime: cols[8] || '',
      endTime: cols[9] || '',
      region: cols[10] || '',
      userId: cols[11] || '',
      clockIn: cols[12] || '',
      adminClockIn: cols[13] || '',
      clockOut: cols[14] || '',
      adminClockOut: cols[15] || '',
      autoClockedOut: cols[16] || 'No',
      shiftHours: cols[17] || '0:00',
      reasonForLeaving: cols[18] || '',
    }
  }).filter(r => r.date && r.shiftType)
}

export function buildWeeklyReport(rows: ShiftRow[], weekKey: string): WeeklyReport {
  const [from, to] = weekKey.split('_')
  const byEmail = new Map<string, { name: string; days: DayShiftSummary[] }>()

  for (const row of rows) {
    const canal = resolveCanal(row.shiftType)
    if (canal === 'excluded') continue
    if (!byEmail.has(row.email)) {
      byEmail.set(row.email, { name: row.name, days: [] })
    }
    const emp = byEmail.get(row.email)!
    emp.days.push({
      date: row.date,
      shiftType: row.shiftType,
      shiftStatus: row.shiftStatus,
      canal,
      hours: parseHoursDecimal(row.shiftHours),
      autoClockedOut: row.autoClockedOut === 'Yes',
      location: row.location,
    })
  }

  const employees: EmployeeSummary[] = Array.from(byEmail.entries()).map(([email, data]) => {
    const completed = data.days.filter(d => d.shiftStatus === 'Completed')
    return {
      email,
      name: data.name,
      horasSinACO: completed.filter(d => !d.autoClockedOut).reduce((s, d) => s + d.hours, 0),
      horasConACO: completed.reduce((s, d) => s + d.hours, 0),
      days: data.days,
    }
  })

  // Channel metrics
  const canales = ['cambaceo', 'mall', 'independiente'] as const
  const channels: ChannelMetrics[] = canales.map(canal => {
    const cRows = rows.filter(r => resolveCanal(r.shiftType) === canal)
    const completed = cRows.filter(r => r.shiftStatus === 'Completed')
    return {
      canal,
      turnosCreados: cRows.length,
      turnosAsignados: cRows.filter(r => r.email).length,
      turnosPonchados: completed.length,
      turnosMissed: cRows.filter(r => r.shiftStatus === 'Missed').length,
      turnosAM: cRows.filter(r => r.startTime < '12:00').length,
      turnosPM: cRows.filter(r => r.startTime >= '12:00').length,
      individuosUnicos: new Set(completed.map(r => r.email)).size,
      sinAsignar: cRows.filter(r => !r.email).length,
    }
  })

  return {
    weekKey,
    from: from || '',
    to: to || '',
    employees,
    channels,
    uploadedAt: new Date().toISOString(),
  }
}
