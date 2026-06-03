import { redis } from './redis'

const TOKEN_CACHE_KEY = 'zoho:access_token'

async function getAccessToken(): Promise<string> {
  const cached = await redis.get<string>(TOKEN_CACHE_KEY)
  if (cached) return cached

  const dc = process.env.ZOHO_DATA_CENTER || 'zohoapis.com'
  const res = await fetch(`https://accounts.${dc}/oauth/v2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      refresh_token: process.env.ZOHO_REFRESH_TOKEN!,
      client_id: process.env.ZOHO_CLIENT_ID!,
      client_secret: process.env.ZOHO_CLIENT_SECRET!,
      grant_type: 'refresh_token',
    }),
  })

  const data = await res.json()
  const token = data.access_token
  if (!token) throw new Error('Failed to get Zoho token')

  const ttl = (data.expires_in || 3600) - 60
  await redis.setex(TOKEN_CACHE_KEY, ttl, token)
  return token
}

export async function zohoQuery(endpoint: string) {
  const token = await getAccessToken()
  const dc = process.env.ZOHO_DATA_CENTER || 'zohoapis.com'
  const res = await fetch(`https://www.${dc}/crm/v3/${endpoint}`, {
    headers: { Authorization: `Zoho-oauthtoken ${token}` },
  })
  if (!res.ok) throw new Error(`Zoho CRM error: ${res.status}`)
  return res.json()
}

export async function getPromoterLeadStats(month: string) {
  // Returns leads grouped by owner email for the given month
  const [year, m] = month.split('-')
  const lastDay = new Date(Number(year), Number(m), 0).getDate()
  const from = `${year}-${m}-01`
  const to = `${year}-${m}-${lastDay}`

  const data = await zohoQuery(
    `Leads?fields=Owner,Created_Time,Lead_Status&criteria=(Created_Time:between:${from},${to})`
  )
  return data
}

export async function checkZohoTokenValid(): Promise<{ valid: boolean; expiresIn: string }> {
  try {
    const cached = await redis.ttl(TOKEN_CACHE_KEY)
    if (cached > 0) return { valid: true, expiresIn: `${Math.round(cached / 60)}m` }
    // Try refreshing
    await getAccessToken()
    return { valid: true, expiresIn: '~60m' }
  } catch {
    return { valid: false, expiresIn: 'expired' }
  }
}
