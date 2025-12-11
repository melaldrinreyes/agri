import { NextResponse } from 'next/server'
import { getPool } from '@/lib/db'

export async function GET() {
  const pool = getPool()
  if (!pool) {
    return NextResponse.json({ error: 'No database configured' }, { status: 503 })
  }

  try {
    // select latest reading per device using a derived table
    const [rows] = await pool.execute<any[]>(`
      SELECT r.device_id, r.ts, r.temperature, r.humidity, r.soil_moisture
      FROM device_readings r
      JOIN (
        SELECT device_id, MAX(ts) AS maxts
        FROM device_readings
        GROUP BY device_id
      ) m ON r.device_id = m.device_id AND r.ts = m.maxts
      ORDER BY r.device_id
    `)

    const out = (rows || []).map(r => ({ device_id: r.device_id, ts: r.ts instanceof Date ? r.ts.toISOString() : r.ts, temperature: r.temperature, humidity: r.humidity, soil_moisture: r.soil_moisture }))
    return NextResponse.json(out)
  } catch (err: any) {
    // eslint-disable-next-line no-console
    console.error('latest readings error', err)
    return NextResponse.json({ error: err?.message || 'Query failed' }, { status: 500 })
  }
}
