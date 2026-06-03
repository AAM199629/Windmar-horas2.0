import { redis } from './redis'
import type { ComunicadoRecord } from './types'

const PREFIX = 'asalariados:comunicado:'

export async function saveComunicado(record: ComunicadoRecord): Promise<void> {
  await redis.set(`${PREFIX}${record.nombre}`, JSON.stringify(record))
}

export async function getComunicado(nombre: string): Promise<ComunicadoRecord | null> {
  const raw = await redis.get<string>(`${PREFIX}${nombre}`)
  if (!raw) return null
  return typeof raw === 'string' ? JSON.parse(raw) : raw
}

export async function getAllComunicados(): Promise<ComunicadoRecord[]> {
  const keys = await redis.keys(`${PREFIX}*`)
  if (!keys.length) return []
  const values = await Promise.all(keys.map(k => redis.get<string>(k)))
  return values
    .filter(Boolean)
    .map(v => (typeof v === 'string' ? JSON.parse(v) : v)) as ComunicadoRecord[]
}
