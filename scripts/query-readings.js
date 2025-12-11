#!/usr/bin/env node
const mysql = require('mysql2/promise')

async function main() {
  const url = process.env.DATABASE_URL || 'mysql://root@127.0.0.1:3306/agrisense'
  let pool
  try {
    pool = await mysql.createPool(url)
  } catch (err) {
    console.error('DB connect failed:', err && err.message)
    process.exitCode = 2
    return
  }

  const device = process.argv[2] || '001'
  try {
    const [rows] = await pool.execute('SELECT ts, temperature, humidity, soil_moisture FROM device_readings WHERE device_id = ? ORDER BY ts DESC LIMIT 10', [device])
    console.log('readings for', device, (rows || []).length)
    for (const r of rows) {
      console.log(r.ts, r.temperature, r.humidity, r.soil_moisture)
    }
  } catch (err) {
    console.error('Query failed:', err && err.message)
    process.exitCode = 3
  } finally {
    try { await pool.end() } catch (e) {}
  }
}

main()
