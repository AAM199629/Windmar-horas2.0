import { NextRequest, NextResponse } from 'next/server'
import { redis } from '@/lib/redis'
import { getMallBoothLeads } from '@/lib/redshift'

const CACHE_TTL = 20 * 60

export async function GET(req: NextRequest) {
  const year = Number(req.nextUrl.searchParams.get('year') || new Date().getFullYear())
  const cacheKey = `mall:leads:${year}`

  try {
    const cached = await redis.get<string>(cacheKey)
    if (cached) {
      return NextResponse.json(typeof cached === 'string' ? JSON.parse(cached) : cached, {
        headers: { 'X-Cache': 'HIT' },
      })
    }

    const leads = await getMallBoothLeads(year)
    await redis.setex(cacheKey, CACHE_TTL, JSON.stringify(leads))
    return NextResponse.json(leads, { headers: { 'X-Cache': 'MISS' } })
  } catch (err) {
    console.error('[mall/leads]', err)
    return NextResponse.json({ error: 'Internal server error', code: 'INTERNAL' }, { status: 500 })
  }
}
