const fs = require('fs')
const path = require('path')

const USERS_FILE = path.join(process.cwd(), 'data', 'users.json')

function usage() {
  console.log('Usage: node scripts/set-admin-password.js <email> <password>')
  console.log('Example: node scripts/set-admin-password.js admin@agrisense.test MyNewP@ssw0rd')
}

async function main() {
  const [,, email, password] = process.argv
  if (!email || !password) {
    usage()
    process.exit(2)
  }

  let users = []
  try {
    const raw = fs.readFileSync(USERS_FILE, 'utf8')
    users = JSON.parse(raw)
  } catch (err) {
    // if file missing, start with empty
    users = []
  }

  const idx = users.findIndex(u => (u.email || '').toLowerCase() === email.toLowerCase())
  if (idx === -1) {
    // add new admin
    users.push({ name: 'Admin', email, password, role: 'admin' })
    console.log(`Created admin user ${email}`)
  } else {
    users[idx].password = password
    users[idx].role = 'admin'
    console.log(`Updated password for ${email}`)
  }

  fs.mkdirSync(path.dirname(USERS_FILE), { recursive: true })
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf8')
  console.log('Wrote', USERS_FILE)
  console.log('Now open the app and sign in with the new password; it will be migrated to a hash on first login.')
}

main()
