import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { findUserByEmail, listUsers, addUser } from '@/lib/users'
import { getPool } from '@/lib/db'
import { promises as fs } from 'fs'
import path from 'path'
import { verifyToken } from '@/lib/auth'

function parseSessionPayload(req: Request) {
  const cookie = req.headers.get('cookie') || ''
  const m = cookie.match(/(?:^|; )session=([^;]+)/)
  if (!m) return null
  try {
    const token = decodeURIComponent(m[1])
    const payload = verifyToken(token)
    return payload || null
  } catch {
    return null
  }
}

export async function GET(req: Request) {
  try {
    const session = parseSessionPayload(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const authEmail = session.email
    const requester = await findUserByEmail(authEmail)
    // If user not present in DB/file but token asserts admin role, allow based on signed token
    if (!(requester && requester.role === 'admin') && session.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const users = await listUsers()
    return NextResponse.json(users)
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('GET /api/admin/users error', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const session = parseSessionPayload(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const authEmail = session.email
    const requester = await findUserByEmail(authEmail)
    if (!(requester && requester.role === 'admin') && session.role !== 'admin')
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const body = await req.json()
    const name = body.name || ''
    const email = body.email || ''
    const password = body.password || ''
    const role = body.role || 'user'

    if (!email || !password) return NextResponse.json({ error: 'Missing fields' }, { status: 400 })

    // prevent creating admin unless requester is admin (already ensured)
    const pool = getPool()
    const exists = await findUserByEmail(email)
    if (exists) return NextResponse.json({ error: 'Email already in use' }, { status: 409 })

    if (pool) {
      const created = await addUser({ name, email, password, role })
      return NextResponse.json(created, { status: 201 })
    }

    // file fallback
    const usersPath = path.join(process.cwd(), 'data', 'users.json')
    await fs.mkdir(path.dirname(usersPath), { recursive: true })
    const users = await listUsers()
    users.push({ name, email, password, role })
    await fs.writeFile(usersPath, JSON.stringify(users, null, 2), 'utf-8')
    return NextResponse.json({ name, email, role }, { status: 201 })
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('POST /api/admin/users error', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  try {
    const session = parseSessionPayload(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const authEmail = session.email
    const requester = await findUserByEmail(authEmail)
    if (!(requester && requester.role === 'admin') && session.role !== 'admin')
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const body = await req.json()
    const email = body.email
    const role = body.role
    if (!email || !role) return NextResponse.json({ error: 'Missing fields' }, { status: 400 })

    const pool = getPool()
    if (pool) {
      const [res] = await pool.execute(`UPDATE users SET role = ? WHERE LOWER(email) = LOWER(?)`, [role, email])
      // @ts-ignore
      const affected = (res as any).affectedRows || 0
      if (!affected) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      const updated = await findUserByEmail(email)
      return NextResponse.json(updated)
    }

    // file fallback
    const usersPath = path.join(process.cwd(), 'data', 'users.json')
    await fs.mkdir(path.dirname(usersPath), { recursive: true })
    const users = await listUsers()
    const idx = users.findIndex((u) => u.email.toLowerCase() === email.toLowerCase())
    if (idx === -1) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    users[idx].role = role
    await fs.writeFile(usersPath, JSON.stringify(users, null, 2), 'utf-8')
    return NextResponse.json(users[idx])
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('PATCH /api/admin/users error', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  try {
    const session = parseSessionPayload(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const authEmail = session.email
    const requester = await findUserByEmail(authEmail)
    if (!(requester && requester.role === 'admin') && session.role !== 'admin')
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const body = await req.json()
    const email = body.email
    if (!email) return NextResponse.json({ error: 'Missing fields' }, { status: 400 })

    const pool = getPool()
    if (pool) {
      // ensure not deleting last admin
      const [rows] = await pool.execute<any[]>(`SELECT email, role FROM users`)
      const users = rows || []
      const idx = users.findIndex((u: any) => (u.email || '').toLowerCase() === email.toLowerCase())
      if (idx === -1) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      if (users[idx].role === 'admin') {
        const admins = users.filter((u: any) => u.role === 'admin')
        if (admins.length <= 1) return NextResponse.json({ error: 'Cannot delete last admin' }, { status: 400 })
      }

      await pool.execute(`DELETE FROM users WHERE LOWER(email) = LOWER(?)`, [email])
      return NextResponse.json({ ok: true })
    }

    // file fallback
    let users = await listUsers()
    const idx = users.findIndex((u) => u.email.toLowerCase() === email.toLowerCase())
    if (idx === -1) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (users[idx].role === 'admin') {
      const admins = users.filter((u) => u.role === 'admin')
      if (admins.length <= 1) return NextResponse.json({ error: 'Cannot delete last admin' }, { status: 400 })
    }

    users.splice(idx, 1)
    const usersPath = path.join(process.cwd(), 'data', 'users.json')
    await fs.mkdir(path.dirname(usersPath), { recursive: true })
    await fs.writeFile(usersPath, JSON.stringify(users, null, 2), 'utf-8')

    return NextResponse.json({ ok: true })
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('DELETE /api/admin/users error', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
