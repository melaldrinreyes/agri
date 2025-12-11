import { NextResponse } from 'next/server'
import { getPool } from '@/lib/db'

export async function GET(req: Request) {
  const pool = getPool()
  if (!pool) return NextResponse.json([], { status: 200 })

  const url = new URL(req.url)
  let limit = Number(url.searchParams.get('limit') || '48')
  if (!Number.isFinite(limit) || limit <= 0) limit = 48
  limit = Math.min(1000, Math.max(1, Math.floor(limit)))

  try {
    // average readings across all devices per timestamp
    const [rows] = await pool.execute<any[]>(`
      SELECT ts as ts,
             AVG(temperature) as avgTemp,
             AVG(humidity) as avgHumidity,
             AVG(soil_moisture) as avgSoil
      FROM device_readings
      GROUP BY ts
      ORDER BY ts DESC
      LIMIT ${limit}
    `)

    const out = (rows || []).map(r => ({ ts: r.ts instanceof Date ? r.ts.toISOString() : r.ts, avgTemp: r.avgTemp == null ? null : Number(r.avgTemp), avgHumidity: r.avgHumidity == null ? null : Number(r.avgHumidity), avgSoil: r.avgSoil == null ? null : Number(r.avgSoil) }))
    // return ascending (oldest first)
    return NextResponse.json(out.reverse())
  } catch (err: any) {
    // eslint-disable-next-line no-console
    console.error('aggregate readings error', err)
    return NextResponse.json({ error: err?.message || 'Query failed' }, { status: 500 })
  }
}
