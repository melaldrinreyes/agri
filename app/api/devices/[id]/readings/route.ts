import { NextResponse } from 'next/server'
import { getPool } from '@/lib/db'

export async function GET(req: Request, ctx: any) {
  // In newer Next.js runtimes `params` may be a Promise; await defensively.
  const params = await (ctx?.params ?? ctx)
  const { id } = params || {}
  const url = new URL(req.url)
  let limit = Number(url.searchParams.get('limit') || '48')
  if (!Number.isFinite(limit) || limit <= 0) limit = 48
  limit = Math.min(1000, Math.max(1, Math.floor(limit)))

  const p = getPool()
  if (!p) {
    return NextResponse.json([], { status: 200 })
  }

  try {
    if (id == null) {
      return NextResponse.json([], { status: 200 })
    }
    // Use an interpolated, validated LIMIT (some MySQL servers reject LIMIT as a bound param)
    const [rows] = await p.execute(
      `SELECT ts as ts, temperature, humidity, soil_moisture FROM device_readings WHERE device_id = ? ORDER BY ts DESC LIMIT ${limit}`,
      [id]
    )
    // return in ascending order (oldest first) for charting
    const data: any[] = (rows as any[]).slice().reverse().map(r => ({
      ts: r.ts ? new Date(r.ts).toISOString() : null,
      temperature: r.temperature == null ? null : Number(r.temperature),
      humidity: r.humidity == null ? null : Number(r.humidity),
      soil_moisture: r.soil_moisture == null ? null : Number(r.soil_moisture),
    }))
    return NextResponse.json(data)
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('readings GET error', err)
    const detail = err && (err as any).message ? (err as any).message : String(err)
    return NextResponse.json({ error: 'Readings fetch failed', detail }, { status: 500 })
  }
}
