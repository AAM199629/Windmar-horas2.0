import { redis } from './redis'
import type { NominaData } from './types'

const PREFIX = 'horas:nomina:'

export async function saveNomina(weekKey: string, data: NominaData): Promise<void> {
  await redis.set(`${PREFIX}${weekKey}`, JSON.stringify(data))
}

export async function getNomina(weekKey: string): Promise<NominaData | null> {
  const raw = await redis.get<string>(`${PREFIX}${weekKey}`)
  if (!raw) return null
  return typeof raw === 'string' ? JSON.parse(raw) : raw
}
