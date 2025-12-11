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

  // Seeded device IDs from lib/devices.ts
  const seededIds = ['F-001', 'F-002', 'F-003']

  try {
    const conn = await pool.getConnection()
    try {
      await conn.beginTransaction()
      // delete readings
      const [r1] = await conn.execute('DELETE FROM device_readings WHERE device_id IN (?)', [seededIds])
      // delete alerts if present
      await conn.execute('DELETE FROM alerts WHERE device_id IN (?)', [seededIds]).catch(() => {})
      // delete devices
      const [r2] = await conn.execute('DELETE FROM devices WHERE id IN (?)', [seededIds])
      await conn.commit()

      console.log('Deleted readings rows:', (r1 && r1.affectedRows) || 'unknown')
      console.log('Deleted devices rows:', (r2 && r2.affectedRows) || 'unknown')
      console.log('Seeded devices removed (ids):', seededIds.join(', '))
    } finally {
      try { conn.release() } catch (e) {}
    }
  } catch (err) {
    console.error('Cleanup failed:', err && err.message)
    process.exitCode = 3
  } finally {
    try { await pool.end() } catch (e) {}
  }
}

main()
