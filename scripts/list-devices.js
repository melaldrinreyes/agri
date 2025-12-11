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

  try {
    const [rows] = await pool.execute('SELECT id, label, owner_email, latitude, longitude FROM devices')
    console.log('devices:', (rows || []).length)
    for (const r of rows) {
      console.log(r.id, r.label || '', r.owner_email || '', r.latitude, r.longitude)
    }
  } catch (err) {
    console.error('Query failed:', err && err.message)
    process.exitCode = 3
  } finally {
    try { await pool.end() } catch (e) {}
  }
}

main()
