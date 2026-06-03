import { NextResponse } from 'next/server'
import { redis } from '@/lib/redis'
import { testStipConnection } from '@/lib/stip'
import { checkZohoTokenValid } from '@/lib/zoho-crm'
import { Pool } from 'pg'

async function testRedshift(): Promise<{ ok: boolean; latencyMs: number; error?: string }> {
  const start = Date.now()
  const pool = new Pool({
    host: process.env.REDSHIFT_HOST,
    port: Number(process.env.REDSHIFT_PORT || 5439),
    database: process.env.REDSHIFT_DB,
    user: process.env.REDSHIFT_USER,
    password: process.env.REDSHIFT_PASSWORD,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 5000,
  })
  try {
    const client = await pool.connect()
    await client.query('SELECT 1')
    client.release()
    return { ok: true, latencyMs: Date.now() - start }
  } catch (err) {
    return { ok: false, latencyMs: Date.now() - start, error: String(err) }
  } finally {
    await pool.end()
  }
}

async function testRedis(): Promise<{ ok: boolean; latencyMs: number }> {
  const start = Date.now()
  try {
    await redis.ping()
    return { ok: true, latencyMs: Date.now() - start }
  } catch {
    return { ok: false, latencyMs: Date.now() - start }
  }
}

async function testSmartsheet(): Promise<{ ok: boolean; cacheAge: string; configured: boolean }> {
  if (!process.env.SMARTSHEET_TOKEN) {
    return { ok: true, cacheAge: 'not configured', configured: false }
  }
  try {
    const ttl = await redis.ttl('smartsheet:vendedores')
    if (ttl > 0) {
      const ageMinutes = Math.round((6 * 3600 - ttl) / 60)
      return { ok: true, cacheAge: `${ageMinutes}m ago`, configured: true }
    }
    return { ok: false, cacheAge: 'no cache', configured: true }
  } catch {
    return { ok: false, cacheAge: 'error', configured: true }
  }
}

export async function GET() {
  const [stip, redshift, redisResult, smartsheet, zoho] = await Promise.allSettled([
    testStipConnection(),
    testRedshift(),
    testRedis(),
    testSmartsheet(),
    checkZohoTokenValid(),
  ])

  const result = {
    stip: stip.status === 'fulfilled'
      ? { status: stip.value.ok ? 'ok' : 'error', latencyMs: stip.value.latencyMs, lastError: stip.value.error }
      : { status: 'error', latencyMs: 0, lastError: 'Promise rejected' },
    redshift: redshift.status === 'fulfilled'
      ? { status: redshift.value.ok ? 'ok' : 'error', latencyMs: redshift.value.latencyMs }
      : { status: 'error', latencyMs: 0 },
    redis: redisResult.status === 'fulfilled'
      ? { status: redisResult.value.ok ? 'ok' : 'error', latencyMs: redisResult.value.latencyMs }
      : { status: 'error', latencyMs: 0 },
    smartsheet: smartsheet.status === 'fulfilled'
      ? {
          status: smartsheet.value.configured ? (smartsheet.value.ok ? 'ok' : 'error') : 'not_configured',
          cacheAge: smartsheet.value.cacheAge,
          configured: smartsheet.value.configured,
        }
      : { status: 'error', cacheAge: 'error', configured: false },
    zoho: zoho.status === 'fulfilled'
      ? { status: zoho.value.valid ? 'ok' : 'error', tokenExpiresIn: zoho.value.expiresIn }
      : { status: 'error', tokenExpiresIn: 'error' },
  }

  return NextResponse.json(result)
}
