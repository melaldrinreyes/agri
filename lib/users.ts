import { promises as fs } from 'fs'
import path from 'path'
import { getPool, ensureSchema } from './db'
import bcrypt from 'bcryptjs'

const USERS_FILE = path.join(process.cwd(), 'data', 'users.json')

export type User = {
  id?: number
  name: string
  email: string
  password: string
  role?: string
  created_at?: string
}

async function readUsersFile(): Promise<User[]> {
  try {
    const raw = await fs.readFile(USERS_FILE, 'utf-8')
    return JSON.parse(raw) as User[]
  } catch (err) {
    return []
  }
}

async function writeUsersFile(users: User[]) {
  await fs.mkdir(path.dirname(USERS_FILE), { recursive: true })
  await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2), 'utf-8')
}

// Try to use MySQL when DATABASE_URL is present, otherwise fall back to file store
const pool = getPool()
if (pool) {
  // ensure schema is present (best-effort)
  ensureSchema().catch(() => {})
}

export async function findUserByEmail(email: string) {
  if (pool) {
    const [rows] = await pool.execute<any[]>(`SELECT * FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1`, [email])
    return rows[0] ? ({
      id: rows[0].id,
      name: rows[0].name,
      email: rows[0].email,
      password: rows[0].password,
      role: rows[0].role,
      created_at: rows[0].created_at,
    } as User) : null
  }

  const users = await readUsersFile()
  return users.find(u => u.email.toLowerCase() === email.toLowerCase()) || null
}

export async function addUser(user: User) {
  // hash password before storing
  const hashed = await bcrypt.hash(user.password, 10)
  if (pool) {
    const p = pool
    const [res] = await p.execute(`INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)`, [user.name || null, user.email, hashed, user.role || 'farmer'])
    // @ts-ignore
    const insertId = (res as any).insertId
    return { ...user, id: insertId, password: hashed }
  }

  const users = await readUsersFile()
  users.push({ ...user, password: hashed })
  await writeUsersFile(users)
  return { ...user, password: hashed }
}

export async function verifyUser(email: string, password: string) {
  const u = await findUserByEmail(email)
  if (!u) return null
  const stored = u.password || ''

  const looksHashed = typeof stored === 'string' && stored.startsWith('$2')
  if (looksHashed) {
    const ok = await bcrypt.compare(password, stored)
    return ok ? u : null
  }

  // legacy plaintext password: check equality and migrate to hashed
  if (stored === password) {
    // migrate: hash and update storage
    const newHash = await bcrypt.hash(password, 10)
    if (pool) {
      try {
        await pool.execute(`UPDATE users SET password = ? WHERE id = ?`, [newHash, u.id])
      } catch (err) {
        // ignore migration errors
      }
    } else {
      try {
        const users = await readUsersFile()
        const idx = users.findIndex(x => x.email.toLowerCase() === email.toLowerCase())
        if (idx >= 0) {
          users[idx].password = newHash
          await writeUsersFile(users)
        }
      } catch (err) {
        // ignore
      }
    }

    return { ...u, password: newHash }
  }

  return null
}

export async function listUsers() {
  if (pool) {
    const [rows] = await pool.execute<any[]>(`SELECT * FROM users ORDER BY created_at DESC LIMIT 1000`)
    return rows.map(r => ({ id: r.id, name: r.name, email: r.email, role: r.role, created_at: r.created_at })) as User[]
  }
  return readUsersFile()
}
