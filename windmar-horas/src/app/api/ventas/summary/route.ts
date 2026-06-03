import { NextRequest, NextResponse } from 'next/server'
import { redis } from '@/lib/redis'
import {
  getSalesGroupedByPeriod,
  getMallBoothSalesByPeriod,
  getCambaceoDealsByPeriod,
  getIndependienteSalesByPeriod,
  getSellersSummary,
} from '@/lib/redshift'

const CACHE_TTL = 15 * 60 // 15 minutes

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl
  const from_a = searchParams.get('from_a')
  const to_a = searchParams.get('to_a')
  const from_b = searchParams.get('from_b')
  const to_b = searchParams.get('to_b')

  if (!from_a || !to_a || !from_b || !to_b) {
    return NextResponse.json({ error: 'All period params required', code: 'MISSING_PARAMS' }, { status: 400 })
  }

  const cacheKey = `ventas:summary:${from_a}:${to_a}:${from_b}:${to_b}`

  try {
    const cached = await redis.get<string>(cacheKey)
    if (cached) {
      const data = typeof cached === 'string' ? JSON.parse(cached) : cached
      return NextResponse.json(data, { headers: { 'X-Cache': 'HIT' } })
    }

    const [salesA, salesB, mallA, mallB, cambaceoA, cambaceoB, indA, indB, sellers] = await Promise.all([
      getSalesGroupedByPeriod(from_a, to_a),
      getSalesGroupedByPeriod(from_b, to_b),
      getMallBoothSalesByPeriod(from_a, to_a),
      getMallBoothSalesByPeriod(from_b, to_b),
      getCambaceoDealsByPeriod(from_a, to_a),
      getCambaceoDealsByPeriod(from_b, to_b),
      getIndependienteSalesByPeriod(from_a, to_a),
      getIndependienteSalesByPeriod(from_b, to_b),
      getSellersSummary(),
    ])

    const result = {
      periodA: { from: from_a, to: to_a, sales: salesA, mall: mallA, cambaceo: cambaceoA, independiente: indA },
      periodB: { from: from_b, to: to_b, sales: salesB, mall: mallB, cambaceo: cambaceoB, independiente: indB },
      sellers: sellers[0] || {},
    }

    await redis.setex(cacheKey, CACHE_TTL, JSON.stringify(result))

    return NextResponse.json(result, { headers: { 'X-Cache': 'MISS' } })
  } catch (err) {
    console.error('[ventas/summary]', err)
    return NextResponse.json({ error: 'Internal server error', code: 'INTERNAL' }, { status: 500 })
  }
}
