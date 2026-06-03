import type { VentaRow } from './types'

export type MonthMetrics = {
  solar: number
  roofing: number
  water: number
  pps: number
  cdbg: number
  asistidas: number
  total: number
  weighted: number
}

export function calcMonthMetrics(rows: VentaRow[]): MonthMetrics {
  const m: MonthMetrics = { solar: 0, roofing: 0, water: 0, pps: 0, cdbg: 0, asistidas: 0, total: 0, weighted: 0 }
  for (const r of rows) {
    m.solar += r.solar
    m.roofing += r.roofing
    m.water += r.water
    m.pps += r.pps
    m.cdbg += r.cdbg
    m.asistidas += r.asistidas
    m.total += r.total
  }
  m.weighted = m.solar * 1 + m.roofing * 1 + m.cdbg * 1 + m.water * 0.5 + m.pps * 0.5 + m.asistidas * 0.5
  return m
}

export function getMonthlyTarget(month: string): number {
  const m = Number(month.split('-')[1])
  // April-September = 5, October-March = 3
  return m >= 4 && m <= 9 ? 5 : 3
}

export function isGracePeriod(hireDate: string, month: string): boolean {
  const hire = new Date(hireDate)
  const check = new Date(`${month}-01`)
  const hireMonth = new Date(hire.getFullYear(), hire.getMonth(), 1)
  const nextMonth = new Date(hireMonth.getFullYear(), hireMonth.getMonth() + 1, 1)
  return check <= nextMonth
}

export type ComunicadoStatus = 'none' | 'comunicado1' | 'comunicado2' | 'terminacion'

export function pendingComunicado(consecutive: number): ComunicadoStatus {
  if (consecutive >= 3) return 'terminacion'
  if (consecutive === 2) return 'comunicado2'
  if (consecutive === 1) return 'comunicado1'
  return 'none'
}
