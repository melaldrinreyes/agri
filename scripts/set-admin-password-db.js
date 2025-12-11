const mysql = require('mysql2/promise')
const bcrypt = require('bcryptjs')

async function usageAndExit() {
  console.log('Usage: node scripts/set-admin-password-db.js <email> <password>')
  console.log('Example: node scripts/set-admin-password-db.js admin@agrisense.test MyNewP@ssw0rd')
  process.exit(2)
}

async function main() {
  const [, , email, password] = process.argv
  if (!email || !password) return usageAndExit()

  const databaseUrl = process.env.DATABASE_URL
  if (!databaseUrl) {
    console.error('Missing DATABASE_URL environment variable. Set it to your MySQL DSN and retry.')
    process.exit(3)
  }

  let pool
  try {
    pool = mysql.createPool(databaseUrl)
  } catch (err) {
    console.error('Failed to create MySQL pool:', err && err.message ? err.message : err)
    process.exit(4)
  }

  try {
    // ensure users table exists? assume schema created; we try to upsert
    const hashed = await bcrypt.hash(password, 10)

    // check existing user (case-insensitive)
    const [rows] = await pool.execute('SELECT id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1', [email])
    const has = Array.isArray(rows) && rows.length > 0

    if (has) {
      const id = rows[0].id
      await pool.execute('UPDATE users SET password = ?, role = ? WHERE id = ?', [hashed, 'admin', id])
      console.log(`Updated existing user ${email} (id=${id}) to admin with new password`)
    } else {
      await pool.execute('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)', ['Admin', email, hashed, 'admin'])
      console.log(`Inserted new admin user ${email}`)
    }

    await pool.end()
    process.exit(0)
  } catch (err) {
    console.error('DB operation failed:', err && err.message ? err.message : err)
    try { await pool.end() } catch (e) {}
    process.exit(5)
  }
}

main()
