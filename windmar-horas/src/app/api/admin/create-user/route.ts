import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'crypto'
import bcrypt from 'bcryptjs'
import { redis } from '@/lib/redis'

function verifyAdminToken(token: string): boolean {
  const expected = process.env.ADMIN_TOKEN
  if (!expected) return false
  try {
    return timingSafeEqual(
      Buffer.from(token.padEnd(64)),
      Buffer.from(expected.padEnd(64))
    )
  } catch {
    return false
  }
}

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization') || ''
  const token = authHeader.replace('Bearer ', '')

  if (!verifyAdminToken(token)) {
    return NextResponse.json({ error: 'Unauthorized', code: 'UNAUTHORIZED' }, { status: 401 })
  }

  const { name, email, role, password } = await req.json()

  if (!name || !email || !role || !password) {
    return NextResponse.json({ error: 'All fields required', code: 'MISSING_PARAMS' }, { status: 400 })
  }

  if (!['admin', 'supervisor', 'viewer'].includes(role)) {
    return NextResponse.json({ error: 'Invalid role', code: 'INVALID_ROLE' }, { status: 400 })
  }

  const hashed = await bcrypt.hash(password, 12)
  const user = { name, email: email.toLowerCase(), role, passwordHash: hashed, createdAt: new Date().toISOString() }

  await redis.set(`auth:user:${email.toLowerCase()}`, JSON.stringify(user))

  return NextResponse.json({ ok: true, email: user.email, role: user.role })
}
