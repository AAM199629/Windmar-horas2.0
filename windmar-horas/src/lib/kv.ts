import { redis } from './redis'
import type { WeeklyReport } from './types'

const PREFIX = 'horas:week:'
const INDEX_KEY = 'horas:weeks'

export async function saveWeeklyReport(report: WeeklyReport): Promise<void> {
  await redis.set(`${PREFIX}${report.weekKey}`, JSON.stringify(report))
  await redis.sadd(INDEX_KEY, report.weekKey)
}

export async function getWeeklyReport(weekKey: string): Promise<WeeklyReport | null> {
  const raw = await redis.get<string>(`${PREFIX}${weekKey}`)
  if (!raw) return null
  return typeof raw === 'string' ? JSON.parse(raw) : raw
}

export async function listWeekKeys(): Promise<string[]> {
  return redis.smembers(INDEX_KEY)
}

export async function deleteWeeklyReport(weekKey: string): Promise<void> {
  await redis.del(`${PREFIX}${weekKey}`)
  await redis.srem(INDEX_KEY, weekKey)
}
