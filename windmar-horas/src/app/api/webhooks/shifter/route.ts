import { NextRequest, NextResponse } from 'next/server'
import { createHmac, timingSafeEqual } from 'crypto'
import { redis } from '@/lib/redis'

function verifySignature(body: string, signature: string): boolean {
  const secret = process.env.SHIFTER_WEBHOOK_SECRET
  if (!secret) return false
  const expected = createHmac('sha256', secret).update(body).digest('hex')
  try {
    return timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
  } catch {
    return false
  }
}

export async function POST(req: NextRequest) {
  const body = await req.text()
  const signature = req.headers.get('x-shifter-signature') || ''

  if (!verifySignature(body, signature)) {
    return NextResponse.json({ error: 'Invalid signature', code: 'UNAUTHORIZED' }, { status: 401 })
  }

  // Respond immediately — process in background
  const processAsync = async () => {
    try {
      const event = JSON.parse(body) as { weekKey?: string; shiftData?: unknown }
      const { weekKey } = event

      if (!weekKey) return

      // Invalidate related caches
      await Promise.all([
        redis.del('ventas:trends:6'),
        redis.del('ventas:trends:12'),
      ])
    } catch (err) {
      console.error('[webhooks/shifter]', err)
    }
  }

  // Fire and forget
  processAsync()

  return NextResponse.json({ ok: true })
}
