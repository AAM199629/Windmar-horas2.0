import { NextRequest, NextResponse } from 'next/server'
import { redis } from '@/lib/redis'
import { getMonthDeals, getMonthLeadsByCoordinator } from '@/lib/redshift'
import { getShiftsFromSTIP } from '@/lib/stip'
import { getVendedores } from '@/lib/smartsheet'
import { resolveCanal } from '@/lib/shifter'
import type { CambaceoPerformanceData } from '@/lib/types'

const CACHE_TTL = 15 * 60

interface WeekBucket {
  key: string
  start: Date
  end: Date
  turnosCompleted: number
  turnosMissed: number
}

function buildWeekBuckets(from: Date, to: Date): WeekBucket[] {
  const buckets: WeekBucket[] = []
  // Align to Monday of the week containing `from`
  const cur = new Date(from)
  const dow = cur.getDay()
  cur.setDate(cur.getDate() - ((dow + 6) % 7))

  let i = 1
  while (cur <= to) {
    const start = new Date(cur)
    const end = new Date(cur)
    end.setDate(end.getDate() + 6)
    buckets.push({
      key: `S${i} (${String(start.getDate()).padStart(2, '0')}/${String(start.getMonth() + 1).padStart(2, '0')})`,
      start,
      end: end < to ? end : new Date(to),
      turnosCompleted: 0,
      turnosMissed: 0,
    })
    cur.setDate(cur.getDate() + 7)
    i++
  }
  return buckets
}

export async function GET(req: NextRequest) {
  const month = req.nextUrl.searchParams.get('month') || new Date().toISOString().slice(0, 7)
  const [year, mon] = month.split('-').map(Number)
  const from = `${month}-01`
  const lastDay = new Date(year, mon, 0).getDate()
  const to = `${month}-${String(lastDay).padStart(2, '0')}`

  const cacheKey = `cambaceo:performance:${month}`

  try {
    const cached = await redis.get<string>(cacheKey)
    if (cached) {
      return NextResponse.json(typeof cached === 'string' ? JSON.parse(cached) : cached, {
        headers: { 'X-Cache': 'HIT' },
      })
    }

    const [stipRows, deals, leadsByCoord, vendedores] = await Promise.all([
      getShiftsFromSTIP(from, to).catch(() => []),
      getMonthDeals(from, to),
      getMonthLeadsByCoordinator(from, to),
      getVendedores(),
    ])

    const vendedorMap = new Map(vendedores.map(v => [v.email.toLowerCase(), v]))
    const fromDate = new Date(from)
    const toDate = new Date(to)
    const weekBuckets = buildWeekBuckets(fromDate, toDate)

    // Per-vendedor shift accumulation
    const byEmail = new Map<string, {
      name: string
      turnosCompleted: number
      turnosMissed: number
    }>()

    for (const row of stipRows) {
      if (!row.user_email) continue
      const shiftType = row.shift_type || ''
      if (resolveCanal(shiftType) !== 'cambaceo') continue

      const key = row.user_email.toLowerCase()
      if (!byEmail.has(key)) {
        byEmail.set(key, { name: row.shift_name || key, turnosCompleted: 0, turnosMissed: 0 })
      }
      const emp = byEmail.get(key)!
      const status = (row.user_status || '').toLowerCase()
      const isCompleted = status === 'completed'
      const isMissed = status === 'missed'

      if (isCompleted) emp.turnosCompleted++
      if (isMissed) emp.turnosMissed++

      // Assign to week bucket
      const shiftDate = new Date(row.shift_date)
      const bucket = weekBuckets.find(b => shiftDate >= b.start && shiftDate <= b.end)
      if (bucket) {
        if (isCompleted) bucket.turnosCompleted++
        if (isMissed) bucket.turnosMissed++
      }
    }

    // Deal aggregation
    const typedDeals = deals as Array<{ email: string; name: string; channel: string; ventas: number }>
    const cambaceoByEmail = new Map<string, number>()
    const totalByEmail = new Map<string, number>()

    for (const d of typedDeals) {
      const key = (d.email || '').toLowerCase()
      totalByEmail.set(key, (totalByEmail.get(key) || 0) + Number(d.ventas))
      if ((d.channel || '').toLowerCase() === 'canvassing') {
        cambaceoByEmail.set(key, (cambaceoByEmail.get(key) || 0) + Number(d.ventas))
      }
    }

    const vendedoresList = Array.from(byEmail.entries()).map(([email, emp]) => {
      const meta = vendedorMap.get(email)
      return {
        email,
        name: meta?.name || emp.name,
        supervisor: meta?.supervisorRegional || '',
        turnosCompleted: emp.turnosCompleted,
        turnosMissed: emp.turnosMissed,
        ventasCambaceo: cambaceoByEmail.get(email) || 0,
        ventasTotales: totalByEmail.get(email) || 0,
      }
    })

    const coordinadores = (leadsByCoord as Array<{ coordinator: string; leads: number }>)
      .filter(c => c.coordinator)
      .map(c => ({
        name: c.coordinator,
        leads: Number(c.leads),
        ventas: cambaceoByEmail.get(c.coordinator.toLowerCase()) || 0,
      }))

    const totalCompleted = weekBuckets.reduce((s, b) => s + b.turnosCompleted, 0)
    const totalMissed = weekBuckets.reduce((s, b) => s + b.turnosMissed, 0)
    const totalTurnos = totalCompleted + totalMissed

    const result: CambaceoPerformanceData = {
      month,
      coordinadores,
      vendedores: vendedoresList,
      weeklyBreakdown: weekBuckets.map(b => ({
        weekKey: b.key,
        turnosCompleted: b.turnosCompleted,
        turnosMissed: b.turnosMissed,
        ventasCambaceo: 0,
      })),
      totals: {
        turnosCompleted: totalCompleted,
        turnosMissed: totalMissed,
        ventasCambaceo: vendedoresList.reduce((s, v) => s + v.ventasCambaceo, 0),
        completionRate: totalTurnos > 0 ? (totalCompleted / totalTurnos) * 100 : 0,
      },
    }

    await redis.setex(cacheKey, CACHE_TTL, JSON.stringify(result))
    return NextResponse.json(result, { headers: { 'X-Cache': 'MISS' } })
  } catch (err) {
    console.error('[cambaceo/performance]', err)
    return NextResponse.json({ error: 'Internal server error', code: 'INTERNAL' }, { status: 500 })
  }
}
