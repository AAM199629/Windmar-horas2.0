import { describe, it, expect, vi } from 'vitest'
import { NextRequest } from 'next/server'

vi.mock('@/lib/kv', () => ({
  saveWeeklyReport: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('@/lib/redis', () => ({
  redis: { del: vi.fn().mockResolvedValue(1) },
}))

const CSV_HEADER = 'Name,Email,Shift ID,Shift Name,Location,Shift Type,Shift Status,Date,Start Time,End Time,Region,User ID,Clock In,Admin Clock In,Clock Out,Admin Clock Out,Auto Clocked-Out,Shift Hours,Reason For Leaving'
const CSV_ROW = 'Juan Pérez,juan@windmar.com,1,Morning,Caguas,cambaceo,Completed,2026-05-01,09:00,17:00,PR,u1,09:00,,17:00,,No,08:00,'
const CSV_CONTENT = `${CSV_HEADER}\n${CSV_ROW}`

/**
 * Helper: creates a NextRequest whose formData() is mocked to return specific values.
 * The undici-based FormData parser in jsdom can fail with Blob objects, so we mock
 * req.formData() directly to avoid the undici multipart parser entirely.
 */
function makeUploadRequest(fields: Record<string, string | null>): NextRequest {
  const req = new NextRequest('http://localhost/api/upload', { method: 'POST' })
  const mockFormData = new Map(Object.entries(fields))
  vi.spyOn(req, 'formData').mockResolvedValue({
    get: (key: string) => mockFormData.get(key) ?? null,
  } as unknown as FormData)
  return req
}

describe('POST /api/upload', () => {
  it('returns 400 if both file and weekKey are missing', async () => {
    const { POST } = await import('@/app/api/upload/route')
    const req = makeUploadRequest({ file: null, weekKey: null })
    const res = await POST(req)
    expect(res.status).toBe(400)
    const data = await res.json()
    expect(data.code).toBe('MISSING_PARAMS')
  })

  it('returns 400 if weekKey is missing but file is present', async () => {
    const { POST } = await import('@/app/api/upload/route')
    // file present but weekKey null
    const req = new NextRequest('http://localhost/api/upload', { method: 'POST' })
    const mockFile = { text: vi.fn().mockResolvedValue(CSV_CONTENT) } as unknown as File
    vi.spyOn(req, 'formData').mockResolvedValue({
      get: (key: string) => key === 'file' ? mockFile : null,
    } as unknown as FormData)
    const res = await POST(req)
    expect(res.status).toBe(400)
    const data = await res.json()
    expect(data.code).toBe('MISSING_PARAMS')
  })

  it('returns 400 if file is missing but weekKey is present', async () => {
    const { POST } = await import('@/app/api/upload/route')
    const req = makeUploadRequest({ file: null, weekKey: '2026-04-28_2026-05-04' })
    const res = await POST(req)
    expect(res.status).toBe(400)
    const data = await res.json()
    expect(data.code).toBe('MISSING_PARAMS')
  })

  it('parses valid CSV and saves report', async () => {
    const { POST } = await import('@/app/api/upload/route')
    const req = new NextRequest('http://localhost/api/upload', { method: 'POST' })
    const mockFile = { text: vi.fn().mockResolvedValue(CSV_CONTENT) } as unknown as File
    vi.spyOn(req, 'formData').mockResolvedValue({
      get: (key: string) => key === 'file' ? mockFile : (key === 'weekKey' ? '2026-04-28_2026-05-04' : null),
    } as unknown as FormData)
    const res = await POST(req)
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.ok).toBe(true)
    expect(data.employeeCount).toBe(1)
  })

  it('returns weekKey in the success response', async () => {
    const { POST } = await import('@/app/api/upload/route')
    const req = new NextRequest('http://localhost/api/upload', { method: 'POST' })
    const mockFile = { text: vi.fn().mockResolvedValue(CSV_CONTENT) } as unknown as File
    vi.spyOn(req, 'formData').mockResolvedValue({
      get: (key: string) => key === 'file' ? mockFile : (key === 'weekKey' ? '2026-04-28_2026-05-04' : null),
    } as unknown as FormData)
    const res = await POST(req)
    const data = await res.json()
    expect(data.weekKey).toBe('2026-04-28_2026-05-04')
  })

  it('calls saveWeeklyReport with the built report', async () => {
    const { saveWeeklyReport } = await import('@/lib/kv')
    vi.mocked(saveWeeklyReport).mockClear()
    const { POST } = await import('@/app/api/upload/route')
    const req = new NextRequest('http://localhost/api/upload', { method: 'POST' })
    const mockFile = { text: vi.fn().mockResolvedValue(CSV_CONTENT) } as unknown as File
    vi.spyOn(req, 'formData').mockResolvedValue({
      get: (key: string) => key === 'file' ? mockFile : (key === 'weekKey' ? '2026-04-28_2026-05-04' : null),
    } as unknown as FormData)
    await POST(req)
    expect(saveWeeklyReport).toHaveBeenCalledTimes(1)
  })

  it('invalidates redis cache keys after upload', async () => {
    const { redis } = await import('@/lib/redis')
    vi.mocked(redis.del).mockClear()
    const { POST } = await import('@/app/api/upload/route')
    const req = new NextRequest('http://localhost/api/upload', { method: 'POST' })
    const mockFile = { text: vi.fn().mockResolvedValue(CSV_CONTENT) } as unknown as File
    vi.spyOn(req, 'formData').mockResolvedValue({
      get: (key: string) => key === 'file' ? mockFile : (key === 'weekKey' ? '2026-04-28_2026-05-04' : null),
    } as unknown as FormData)
    await POST(req)
    expect(redis.del).toHaveBeenCalledWith('ventas:trends:6')
    expect(redis.del).toHaveBeenCalledWith('ventas:trends:12')
  })

  it('returns employeeCount=0 for showroom-only CSV', async () => {
    const showroomCsv = `${CSV_HEADER}\nJuan,juan@windmar.com,1,Morning,Caguas,showroom,Completed,2026-05-01,09:00,17:00,PR,u1,09:00,,17:00,,No,08:00,`
    const { POST } = await import('@/app/api/upload/route')
    const req = new NextRequest('http://localhost/api/upload', { method: 'POST' })
    const mockFile = { text: vi.fn().mockResolvedValue(showroomCsv) } as unknown as File
    vi.spyOn(req, 'formData').mockResolvedValue({
      get: (key: string) => key === 'file' ? mockFile : (key === 'weekKey' ? '2026-04-28_2026-05-04' : null),
    } as unknown as FormData)
    const res = await POST(req)
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.employeeCount).toBe(0)
  })
})
