import { NextResponse } from 'next/server'
import { redis } from '@/lib/redis'
import { requireRole } from '@/lib/session'

export async function GET() {
  const user = await requireRole(['admin'])
  if (!user) {
    return NextResponse.json({ error: 'Forbidden', code: 'FORBIDDEN' }, { status: 403 })
  }

  const keys = await redis.keys('auth:user:*')
  const users = await Promise.all(
    keys.map(async k => {
      const u = await redis.get<string>(k)
      if (!u) return null
      const parsed = typeof u === 'string' ? JSON.parse(u) : u
      const { passwordHash: _passwordHash, ...safe } = parsed
      return safe
    })
  )

  return NextResponse.json(users.filter(Boolean))
}
