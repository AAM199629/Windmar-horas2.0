import mysql from 'mysql2/promise'

let pool: mysql.Pool | null = null

function getPool(): mysql.Pool {
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.STIP_HOST,
      port: Number(process.env.STIP_PORT || 3306),
      database: process.env.STIP_DB,
      user: process.env.STIP_USER,
      password: process.env.STIP_PASSWORD,
      connectionLimit: 3,
      waitForConnections: true,
      queueLimit: 0,
    })
  }
  return pool
}

export type StipShiftRow = {
  shift_id: string
  shift_name: string
  shift_date: string
  shift_type: string
  shift_location: string
  user_status: string
  shift_datetime: string
  user_clock_in_datetime: string | null
  user_clock_out_datetime: string | null
  user_id: string
  user_email: string
}

export async function getShiftsFromSTIP(from: string, to: string): Promise<StipShiftRow[]> {
  const conn = await getPool().getConnection()
  try {
    const [rows] = await conn.query<mysql.RowDataPacket[]>(
      `SELECT * FROM shift_instances_view
       WHERE shift_date BETWEEN ? AND ?
       ORDER BY shift_date ASC, shift_datetime ASC`,
      [from, to]
    )
    return rows as StipShiftRow[]
  } finally {
    conn.release()
  }
}

export async function testStipConnection(): Promise<{ ok: boolean; latencyMs: number; error?: string }> {
  const start = Date.now()
  try {
    const conn = await getPool().getConnection()
    await conn.query('SELECT 1')
    conn.release()
    return { ok: true, latencyMs: Date.now() - start }
  } catch (err) {
    return { ok: false, latencyMs: Date.now() - start, error: String(err) }
  }
}
