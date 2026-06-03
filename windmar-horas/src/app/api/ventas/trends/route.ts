import { NextRequest, NextResponse } from 'next/server'
import { redis } from '@/lib/redis'
import { getSalesTrendsByMonth } from '@/lib/redshift'

const CACHE_TTL = 30 * 60

export async function GET(req: NextRequest) {
  const months = Number(req.nextUrl.searchParams.get('months') || 6)
  const cacheKey = `ventas:trends:${months}`

  try {
    const cached = await redis.get<string>(cacheKey)
    if (cached) {
      return NextResponse.json(typeof cached === 'string' ? JSON.parse(cached) : cached, {
        headers: { 'X-Cache': 'HIT' },
      })
    }

    const rows = await getSalesTrendsByMonth(months) as Array<{
      month: string; channel: string; pipeline: string; ventas: number
    }>

    // Build sorted month list
    const monthSet = new Set<string>()
    for (const r of rows) monthSet.add(r.month)
    const monthList = Array.from(monthSet).sort()

    const byCanal = { cambaceo: [] as number[], mall: [] as number[], independiente: [] as number[] }
    const byPipeline = { solar: [] as number[], roofing: [] as number[], water: [] as number[], pps: [] as number[] }
    const totals: number[] = []

    for (const month of monthList) {
      const monthRows = rows.filter(r => r.month === month)
      byCanal.cambaceo.push(monthRows.filter(r => r.channel?.includes('cambaceo')).reduce((s, r) => s + Number(r.ventas), 0))
      byCanal.mall.push(monthRows.filter(r => r.channel?.includes('mall') || r.channel?.includes('home depot')).reduce((s, r) => s + Number(r.ventas), 0))
      byCanal.independiente.push(monthRows.filter(r => !r.channel?.includes('cambaceo') && !r.channel?.includes('mall')).reduce((s, r) => s + Number(r.ventas), 0))
      byPipeline.solar.push(monthRows.filter(r => r.pipeline?.toLowerCase().includes('solar')).reduce((s, r) => s + Number(r.ventas), 0))
      byPipeline.roofing.push(monthRows.filter(r => r.pipeline?.toLowerCase().includes('roofing')).reduce((s, r) => s + Number(r.ventas), 0))
      byPipeline.water.push(monthRows.filter(r => r.pipeline?.toLowerCase().includes('water')).reduce((s, r) => s + Number(r.ventas), 0))
      byPipeline.pps.push(monthRows.filter(r => r.pipeline?.toLowerCase().includes('pps')).reduce((s, r) => s + Number(r.ventas), 0))
      totals.push(monthRows.reduce((s, r) => s + Number(r.ventas), 0))
    }

    const result = { months: monthList, byCanal, byPipeline, totals }
    await redis.setex(cacheKey, CACHE_TTL, JSON.stringify(result))
    return NextResponse.json(result, { headers: { 'X-Cache': 'MISS' } })
  } catch (err) {
    console.error('[ventas/trends]', err)
    return NextResponse.json({ error: 'Internal server error', code: 'INTERNAL' }, { status: 500 })
  }
}
