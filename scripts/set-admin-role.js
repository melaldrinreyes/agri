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
    const [res] = await pool.execute('UPDATE users SET role = ? WHERE LOWER(email) = LOWER(?)', ['admin', 'admin@agrisense.test'])
    // @ts-ignore
    const affected = (res && res.affectedRows) || 0
    console.log('Updated rows:', affected)
  } catch (err) {
    console.error('Update failed:', err && err.message)
    process.exitCode = 3
  } finally {
    try { await pool.end() } catch (e) {}
  }
}

main()
