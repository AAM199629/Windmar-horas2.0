import { listWeekKeys, getWeeklyReport } from './kv'
import { getMonthDeals, getMonthLeadsByCoordinator } from './redshift'
import { resolveCanal } from './shifter'
import type { CambaceoPerformanceData, VendedorPerformanceRow, CoordinadorRow, WeekBreakdown } from './types'

export async function computeCambaceoPerformance(month: string): Promise<CambaceoPerformanceData> {
  const [year, m] = month.split('-')
  const from = `${year}-${m}-01`
  const lastDay = new Date(Number(year), Number(m), 0).getDate()
  const to = `${year}-${m}-${String(lastDay).padStart(2, '0')}`

  const [weekKeys, monthDeals, monthLeads] = await Promise.all([
    listWeekKeys(),
    getMonthDeals(from, to),
    getMonthLeadsByCoordinator(from, to),
  ])

  const vendedorMap = new Map<string, {
    name: string
    supervisor: string
    turnosCompleted: number
    turnosMissed: number
    ventasCambaceo: number
    ventasTotales: number
    weeklyBreakdown: Map<string, WeekBreakdown>
  }>()

  // Populate deals data
  for (const deal of monthDeals as Array<{ email: string; name: string; channel: string; ventas: number }>) {
    if (!vendedorMap.has(deal.email)) {
      vendedorMap.set(deal.email, {
        name: deal.name,
        supervisor: '',
        turnosCompleted: 0,
        turnosMissed: 0,
        ventasCambaceo: 0,
        ventasTotales: 0,
        weeklyBreakdown: new Map(),
      })
    }
    const v = vendedorMap.get(deal.email)!
    v.ventasTotales += Number(deal.ventas)
    if (deal.channel?.toLowerCase().includes('cambaceo')) {
      v.ventasCambaceo += Number(deal.ventas)
    }
  }

  // Populate shift data from weekly reports
  for (const weekKey of weekKeys) {
    const report = await getWeeklyReport(weekKey)
    if (!report) continue

    for (const emp of report.employees) {
      const cambaceoShifts = emp.days.filter(d => {
        const inMonth = d.date >= from && d.date <= to
        return inMonth && resolveCanal(d.shiftType) === 'cambaceo'
      })

      if (!cambaceoShifts.length) continue

      if (!vendedorMap.has(emp.email)) {
        vendedorMap.set(emp.email, {
          name: emp.name,
          supervisor: '',
          turnosCompleted: 0,
          turnosMissed: 0,
          ventasCambaceo: 0,
          ventasTotales: 0,
          weeklyBreakdown: new Map(),
        })
      }

      const v = vendedorMap.get(emp.email)!
      const completed = cambaceoShifts.filter(d => d.shiftStatus === 'Completed').length
      const missed = cambaceoShifts.filter(d => d.shiftStatus === 'Missed').length
      v.turnosCompleted += completed
      v.turnosMissed += missed

      // Weekly breakdown
      if (!v.weeklyBreakdown.has(weekKey)) {
        v.weeklyBreakdown.set(weekKey, { weekKey, turnosCompleted: 0, turnosMissed: 0, ventasCambaceo: 0 })
      }
      const wb = v.weeklyBreakdown.get(weekKey)!
      wb.turnosCompleted += completed
      wb.turnosMissed += missed
    }
  }

  const vendedores: VendedorPerformanceRow[] = Array.from(vendedorMap.entries()).map(([email, data]) => ({
    email,
    name: data.name,
    supervisor: data.supervisor,
    turnosCompleted: data.turnosCompleted,
    turnosMissed: data.turnosMissed,
    ventasCambaceo: data.ventasCambaceo,
    ventasTotales: data.ventasTotales,
    weeklyBreakdown: Array.from(data.weeklyBreakdown.values()),
  }))

  const coordinadores: CoordinadorRow[] = (monthLeads as Array<{ coordinator: string; leads: number }>).map(l => ({
    name: l.coordinator,
    leads: Number(l.leads),
    ventas: vendedores.filter(v => v.supervisor === l.coordinator).reduce((s, v) => s + v.ventasCambaceo, 0),
  }))

  // Aggregate weekly breakdown across all vendedores
  const weeklyMap = new Map<string, { turnosCompleted: number; turnosMissed: number; ventasCambaceo: number }>()
  for (const v of vendedores) {
    for (const wb of v.weeklyBreakdown || []) {
      if (!weeklyMap.has(wb.weekKey)) weeklyMap.set(wb.weekKey, { turnosCompleted: 0, turnosMissed: 0, ventasCambaceo: 0 })
      const entry = weeklyMap.get(wb.weekKey)!
      entry.turnosCompleted += wb.turnosCompleted
      entry.turnosMissed += wb.turnosMissed
      entry.ventasCambaceo += wb.ventasCambaceo
    }
  }

  const totalCompleted = vendedores.reduce((s, v) => s + v.turnosCompleted, 0)
  const totalMissed = vendedores.reduce((s, v) => s + v.turnosMissed, 0)

  return {
    month,
    coordinadores,
    vendedores,
    weeklyBreakdown: Array.from(weeklyMap.entries()).map(([weekKey, data]) => ({ weekKey, ...data })),
    totals: {
      turnosCompleted: totalCompleted,
      turnosMissed: totalMissed,
      ventasCambaceo: vendedores.reduce((s, v) => s + v.ventasCambaceo, 0),
      completionRate: totalCompleted + totalMissed > 0
        ? totalCompleted / (totalCompleted + totalMissed)
        : 0,
    },
  }
}
