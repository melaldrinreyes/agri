import { NextResponse } from 'next/server'
import { getPool } from '@/lib/db'

// Development helper: seed device_readings with synthetic recent values
export async function GET() {
  const pool = getPool()
  if (!pool) return NextResponse.json({ error: 'No database configured' }, { status: 501 })

  try {
    // get device ids
    const [devs] = await pool.execute<any[]>('SELECT id FROM devices LIMIT 1000')
    const deviceIds = (devs || []).map(d => d.id).filter(Boolean)
    if (!deviceIds || deviceIds.length === 0) return NextResponse.json({ error: 'No devices found' }, { status: 400 })

    const points = 24 // number of points per device
    const intervalMs = 15 * 60 * 1000 // 15 minutes
    const now = Date.now()
    const values: Array<Array<any>> = []

    for (const id of deviceIds) {
      // create some per-device base offsets for variety
      const baseTemp = 18 + (id.length % 10)
      const baseHum = 40 + (id.length % 20)
      const baseSoil = 30 + (id.length % 15)

      for (let i = 0; i < points; i++) {
        const ts = new Date(now - (points - i - 1) * intervalMs)
        const temp = +(baseTemp + (Math.sin(i / 3 + id.length) * 3) + (Math.random() * 2 - 1)).toFixed(2)
        const hum = +(baseHum + (Math.cos(i / 4 + id.length) * 4) + (Math.random() * 3 - 1)).toFixed(2)
        const soil = +(baseSoil + (Math.sin(i / 5 + id.length) * 2) + (Math.random() * 2 - 1)).toFixed(2)
        // push as [device_id, ts, temperature, soil_moisture, humidity]
        values.push([id, ts, temp, soil, hum])
      }
    }

    if (values.length === 0) return NextResponse.json({ inserted: 0 })

    // Bulk insert
    await pool.query('INSERT INTO device_readings (device_id, ts, temperature, soil_moisture, humidity) VALUES ?', [values])

    return NextResponse.json({ inserted: values.length })
  } catch (err: any) {
    // eslint-disable-next-line no-console
    console.error('seed readings error', err)
    return NextResponse.json({ error: err?.message || String(err) }, { status: 500 })
  }
}
