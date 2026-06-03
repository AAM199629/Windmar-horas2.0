import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock the external dependencies before any imports
vi.mock('@/lib/redis', () => ({
  redis: {
    ping: vi.fn().mockResolvedValue('PONG'),
    get: vi.fn().mockResolvedValue(null),
    ttl: vi.fn().mockResolvedValue(-2),
  },
}))

vi.mock('@/lib/stip', () => ({
  testStipConnection: vi.fn().mockResolvedValue({ ok: true, latencyMs: 45 }),
}))

vi.mock('@/lib/zoho-crm', () => ({
  checkZohoTokenValid: vi.fn().mockResolvedValue({ valid: true, expiresIn: '55m' }),
}))

vi.mock('pg', () => ({
  Pool: vi.fn().mockImplementation(() => ({
    connect: vi.fn().mockRejectedValue(new Error('No connection in test')),
    end: vi.fn().mockResolvedValue(undefined),
  })),
}))

describe('GET /api/health', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns health status for all services', async () => {
    const { redis } = await import('@/lib/redis')
    vi.mocked(redis.ping).mockResolvedValue('PONG')
    vi.mocked(redis.ttl).mockResolvedValue(-2)

    const { GET } = await import('@/app/api/health/route')
    const response = await GET()
    const data = await response.json()

    expect(data).toHaveProperty('stip')
    expect(data).toHaveProperty('redshift')
    expect(data).toHaveProperty('redis')
    expect(data).toHaveProperty('smartsheet')
    expect(data).toHaveProperty('zoho')
  })

  it('shows stip as ok when testStipConnection resolves ok', async () => {
    const { testStipConnection } = await import('@/lib/stip')
    vi.mocked(testStipConnection).mockResolvedValue({ ok: true, latencyMs: 45 })

    const { GET } = await import('@/app/api/health/route')
    const response = await GET()
    const data = await response.json()

    expect(data.stip.status).toBe('ok')
  })

  it('shows redis as ok when ping succeeds', async () => {
    const { redis } = await import('@/lib/redis')
    vi.mocked(redis.ping).mockResolvedValue('PONG')

    const { GET } = await import('@/app/api/health/route')
    const response = await GET()
    const data = await response.json()

    expect(data.redis.status).toBe('ok')
  })

  it('shows zoho as ok with valid token', async () => {
    const { checkZohoTokenValid } = await import('@/lib/zoho-crm')
    vi.mocked(checkZohoTokenValid).mockResolvedValue({ valid: true, expiresIn: '55m' })

    const { GET } = await import('@/app/api/health/route')
    const response = await GET()
    const data = await response.json()

    expect(data.zoho.status).toBe('ok')
    expect(data.zoho.tokenExpiresIn).toBe('55m')
  })

  it('shows stip as error when testStipConnection fails', async () => {
    const { testStipConnection } = await import('@/lib/stip')
    vi.mocked(testStipConnection).mockResolvedValue({ ok: false, latencyMs: 0, error: 'Connection refused' })

    const { GET } = await import('@/app/api/health/route')
    const response = await GET()
    const data = await response.json()

    expect(data.stip.status).toBe('error')
  })

  it('shows redis as error when ping fails', async () => {
    const { redis } = await import('@/lib/redis')
    vi.mocked(redis.ping).mockRejectedValue(new Error('Redis connection refused'))

    const { GET } = await import('@/app/api/health/route')
    const response = await GET()
    const data = await response.json()

    expect(data.redis.status).toBe('error')
  })

  it('shows zoho as error when token is invalid', async () => {
    const { checkZohoTokenValid } = await import('@/lib/zoho-crm')
    vi.mocked(checkZohoTokenValid).mockResolvedValue({ valid: false, expiresIn: 'expired' })

    const { GET } = await import('@/app/api/health/route')
    const response = await GET()
    const data = await response.json()

    expect(data.zoho.status).toBe('error')
    expect(data.zoho.tokenExpiresIn).toBe('expired')
  })

  it('shows smartsheet as ok when redis ttl is positive', async () => {
    const { redis } = await import('@/lib/redis')
    // ttl > 0 means cache exists
    vi.mocked(redis.ttl).mockResolvedValue(20000)

    const { GET } = await import('@/app/api/health/route')
    const response = await GET()
    const data = await response.json()

    expect(data.smartsheet.status).toBe('ok')
  })

  it('shows smartsheet as error when no cache (ttl = -2)', async () => {
    const { redis } = await import('@/lib/redis')
    vi.mocked(redis.ttl).mockResolvedValue(-2)

    const { GET } = await import('@/app/api/health/route')
    const response = await GET()
    const data = await response.json()

    expect(data.smartsheet.status).toBe('error')
    expect(data.smartsheet.cacheAge).toBe('no cache')
  })

  it('returns 200 status code', async () => {
    const { GET } = await import('@/app/api/health/route')
    const response = await GET()
    expect(response.status).toBe(200)
  })
})
