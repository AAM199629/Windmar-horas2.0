import { NextResponse } from 'next/server'
import { redis } from '@/lib/redis'
import { listWeekKeys } from '@/lib/kv'

export async function GET() {
  const [weekKeys, ventasUploadedAt] = await Promise.all([
    listWeekKeys(),
    redis.get<string>('asalariados:ventas:uploadedAt'),
  ])

  return NextResponse.json({
    weekCount: weekKeys.length,
    weeks: weekKeys.sort(),
    ventasUploadedAt: ventasUploadedAt || null,
  })
}
