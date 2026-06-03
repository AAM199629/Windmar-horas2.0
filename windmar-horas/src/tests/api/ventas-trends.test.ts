import { describe, it, expect, vi } from 'vitest'
import { NextRequest } from 'next/server'

vi.mock('@/lib/redis', () => ({
  redis: {
    get: vi.fn().mockResolvedValue(null),
    setex: vi.fn().mockResolvedValue('OK'),
  },
}))

vi.mock('@/lib/redshift', () => ({
  getSalesTrendsByMonth: vi.fn().mockResolvedValue([
    { month: '2026-04', channel: 'cambaceo', pipeline: 'Residential Solar', ventas: 10 },
    { month: '2026-05', channel: 'home depot', pipeline: 'Roofing', ventas: 5 },
    { month: '2026-05', channel: 'independiente', pipeline: 'Water Products', ventas: 3 },
  ]),
}))

describe('GET /api/ventas/trends', () => {
  it('returns structured trend data', async () => {
    const { GET } = await import('@/app/api/ventas/trends/route')
    const req = new NextRequest('http://localhost/api/ventas/trends?months=6')
    const res = await GET(req)
    const data = await res.json()

    expect(data).toHaveProperty('months')
    expect(data).toHaveProperty('byCanal')
    expect(data).toHaveProperty('byPipeline')
    expect(data).toHaveProperty('totals')
  })

  it('months array is sorted chronologically', async () => {
    const { GET } = await import('@/app/api/ventas/trends/route')
    const req = new NextRequest('http://localhost/api/ventas/trends?months=6')
    const res = await GET(req)
    const data = await res.json()
    expect(data.months).toEqual(['2026-04', '2026-05'])
  })

  it('cambaceo byCanal array has correct values', async () => {
    const { GET } = await import('@/app/api/ventas/trends/route')
    const req = new NextRequest('http://localhost/api/ventas/trends?months=6')
    const res = await GET(req)
    const data = await res.json()
    expect(data.byCanal.cambaceo[0]).toBe(10) // April: cambaceo=10
    expect(data.byCanal.cambaceo[1]).toBe(0)  // May: no cambaceo
  })

  it('mall byCanal correctly maps home depot channel', async () => {
    const { GET } = await import('@/app/api/ventas/trends/route')
    const req = new NextRequest('http://localhost/api/ventas/trends?months=6')
    const res = await GET(req)
    const data = await res.json()
    expect(data.byCanal.mall[1]).toBe(5) // May: home depot=5
  })

  it('totals array sums all channels per month', async () => {
    const { GET } = await import('@/app/api/ventas/trends/route')
    const req = new NextRequest('http://localhost/api/ventas/trends?months=6')
    const res = await GET(req)
    const data = await res.json()
    expect(data.totals[0]).toBe(10) // April: 10
    expect(data.totals[1]).toBe(8)  // May: 5 + 3 = 8
  })

  it('adds X-Cache: MISS header on cache miss', async () => {
    const { GET } = await import('@/app/api/ventas/trends/route')
    const req = new NextRequest('http://localhost/api/ventas/trends?months=6')
    const res = await GET(req)
    expect(res.headers.get('X-Cache')).toBe('MISS')
  })

  it('returns X-Cache: HIT when cache is populated', async () => {
    const { redis } = await import('@/lib/redis')
    const cachedResult = JSON.stringify({
      months: ['2026-04'],
      byCanal: { cambaceo: [10], mall: [0], independiente: [0] },
      byPipeline: { solar: [10], roofing: [0], water: [0], pps: [0] },
      totals: [10],
    })
    vi.mocked(redis.get).mockResolvedValueOnce(cachedResult)

    const { GET } = await import('@/app/api/ventas/trends/route')
    const req = new NextRequest('http://localhost/api/ventas/trends?months=6')
    const res = await GET(req)
    expect(res.headers.get('X-Cache')).toBe('HIT')
  })

  it('caches the result using redis.setex', async () => {
    const { redis } = await import('@/lib/redis')
    vi.mocked(redis.get).mockResolvedValue(null)

    const { GET } = await import('@/app/api/ventas/trends/route')
    const req = new NextRequest('http://localhost/api/ventas/trends?months=6')
    await GET(req)

    expect(redis.setex).toHaveBeenCalledWith(
      'ventas:trends:6',
      expect.any(Number),
      expect.any(String)
    )
  })

  it('byPipeline has solar, roofing, water, pps keys', async () => {
    const { GET } = await import('@/app/api/ventas/trends/route')
    const req = new NextRequest('http://localhost/api/ventas/trends?months=6')
    const res = await GET(req)
    const data = await res.json()
    expect(data.byPipeline).toHaveProperty('solar')
    expect(data.byPipeline).toHaveProperty('roofing')
    expect(data.byPipeline).toHaveProperty('water')
    expect(data.byPipeline).toHaveProperty('pps')
  })

  it('uses months param from query string', async () => {
    const { getSalesTrendsByMonth } = await import('@/lib/redshift')
    vi.mocked(getSalesTrendsByMonth).mockResolvedValueOnce([])

    const { GET } = await import('@/app/api/ventas/trends/route')
    const req = new NextRequest('http://localhost/api/ventas/trends?months=12')
    await GET(req)

    expect(getSalesTrendsByMonth).toHaveBeenCalledWith(12)
  })

  it('returns 200 status code', async () => {
    const { GET } = await import('@/app/api/ventas/trends/route')
    const req = new NextRequest('http://localhost/api/ventas/trends?months=6')
    const res = await GET(req)
    expect(res.status).toBe(200)
  })
})
