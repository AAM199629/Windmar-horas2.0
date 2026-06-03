import { NextRequest, NextResponse } from 'next/server'

export async function GET(req: NextRequest) {
  const month = req.nextUrl.searchParams.get('month') || new Date().toISOString().slice(0, 7)

  const appUrl = process.env.BINGO_APP_URL
  const token  = process.env.BINGO_API_TOKEN

  if (!appUrl || !token) {
    return NextResponse.json({ players: [], month })
  }

  try {
    const res = await fetch(`${appUrl}/api/players?month=${month}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!res.ok) throw new Error(`Bingo API error: ${res.status}`)
    const data = await res.json()
    return NextResponse.json({ players: data.players ?? data ?? [], month })
  } catch (err) {
    console.error('[bingo]', err)
    return NextResponse.json({ players: [], month })
  }
}
