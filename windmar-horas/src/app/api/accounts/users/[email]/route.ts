import { NextRequest, NextResponse } from 'next/server'
import { redis } from '@/lib/redis'
import { requireRole, getSessionUser } from '@/lib/session'

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ email: string }> }) {
  const { email } = await params
  const caller = await getSessionUser()
  const authorized = await requireRole(['admin'])
  if (!authorized) {
    return NextResponse.json({ error: 'Forbidden', code: 'FORBIDDEN' }, { status: 403 })
  }

  // Cannot delete self
  if (caller?.email?.toLowerCase() === email.toLowerCase()) {
    return NextResponse.json({ error: 'Cannot delete own account', code: 'SELF_DELETE' }, { status: 400 })
  }

  await redis.del(`auth:user:${email.toLowerCase()}`)
  return NextResponse.json({ ok: true })
}
