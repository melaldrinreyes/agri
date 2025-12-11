const mysql = require('mysql2/promise')

async function main() {
  const url = process.env.DATABASE_URL
  if (!url) {
    console.error('No DATABASE_URL in environment. Set DATABASE_URL and retry.')
    process.exit(2)
  }

  let pool
  try {
    pool = mysql.createPool(url)
  } catch (err) {
    console.error('Failed to create pool:', err && err.message ? err.message : err)
    process.exit(3)
  }

  try {
    const [rows] = await pool.execute('SELECT 1 as ok')
    console.log('DB reachable — sample query result:', rows)
    await pool.end()
    process.exit(0)
  } catch (err) {
    console.error('DB query failed:', err && err.message ? err.message : err)
    try { await pool.end() } catch (e) {}
    process.exit(4)
  }
}

main()
