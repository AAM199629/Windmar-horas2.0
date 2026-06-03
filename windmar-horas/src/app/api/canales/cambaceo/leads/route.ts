import { NextRequest, NextResponse } from 'next/server'
import { redis } from '@/lib/redis'
import { getMonthLeadsByCoordinator } from '@/lib/redshift'

const CACHE_TTL = 20 * 60

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl
  const from = searchParams.get('from')
  const to = searchParams.get('to')

  if (!from || !to) {
    return NextResponse.json({ error: 'from and to required', code: 'MISSING_PARAMS' }, { status: 400 })
  }

  const cacheKey = `cambaceo:leads:${from}:${to}`

  try {
    const cached = await redis.get<string>(cacheKey)
    if (cached) {
      return NextResponse.json(typeof cached === 'string' ? JSON.parse(cached) : cached, {
        headers: { 'X-Cache': 'HIT' },
      })
    }

    const leads = await getMonthLeadsByCoordinator(from, to)
    await redis.setex(cacheKey, CACHE_TTL, JSON.stringify(leads))
    return NextResponse.json(leads, { headers: { 'X-Cache': 'MISS' } })
  } catch (err) {
    console.error('[cambaceo/leads]', err)
    return NextResponse.json({ error: 'Internal server error', code: 'INTERNAL' }, { status: 500 })
  }
}
