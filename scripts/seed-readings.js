#!/usr/bin/env node
const mysql = require('mysql2/promise')
const path = require('path')
try {
  // load .env.local when running from workspace
  try { require('dotenv').config({ path: path.join(__dirname, '..', '.env.local') }) } catch (e) {}
  const fs = require('fs')
  const envPath = path.join(__dirname, '..', '.env.local')
  if (!process.env.DATABASE_URL && fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf8')
    for (const line of envContent.split(/\r?\n/)) {
      const m = line.match(/^\s*DATABASE_URL\s*=\s*(.+)\s*$/)
      if (m) {
        process.env.DATABASE_URL = m[1].trim()
        break
      }
    }
  }
} catch (e) {}

async function main() {
  const databaseUrl = process.env.DATABASE_URL
  if (!databaseUrl) {
    console.error('DATABASE_URL not set in environment. Set it or run with env var.')
    process.exit(1)
  }

  const pool = mysql.createPool(databaseUrl)
  const conn = await pool.getConnection()
  try {
    const deviceIds = ['001','002']
    const perDevice = 48
    const intervalMinutes = 10
    const now = Date.now()

    for (const deviceId of deviceIds) {
      const rows = []
      for (let i = perDevice - 1; i >= 0; i--) {
        const ts = new Date(now - i * intervalMinutes * 60 * 1000)
        // generate plausible values
        const temperature = (20 + Math.random() * 12).toFixed(2) // 20-32
        const humidity = (40 + Math.random() * 40).toFixed(2) // 40-80
        const soil_moisture = (10 + Math.random() * 50).toFixed(2) // 10-60
        const raw = JSON.stringify({ simulated: true })
        rows.push([deviceId, ts.toISOString().slice(0, 19).replace('T', ' '), temperature, soil_moisture, humidity, raw])
      }

      console.log(`Inserting ${rows.length} readings for device ${deviceId}...`)
      const sql = `INSERT INTO device_readings (device_id, ts, temperature, soil_moisture, humidity, raw) VALUES ?`
      const [res] = await conn.query(sql, [rows])
      console.log(`Inserted rows for ${deviceId}:`, res.affectedRows || res.affected_rows || res.insertId || res)
    }

    console.log('Done seeding readings.')
  } catch (err) {
    console.error('seeder error', err)
    process.exitCode = 2
  } finally {
    try { await conn.release() } catch(e){}
    try { await pool.end() } catch(e){}
  }
}

if (require.main === module) void main()
