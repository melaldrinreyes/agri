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
    const [uRows] = await pool.execute('SELECT COUNT(*) AS c FROM users')
    const [dRows] = await pool.execute('SELECT COUNT(*) AS c FROM devices')
    console.log('users:', uRows[0].c, 'devices:', dRows[0].c)
  } catch (err) {
    console.error('Query failed:', err && err.message)
    process.exitCode = 3
  } finally {
    try { await pool.end() } catch (e) {}
  }
}

main()
