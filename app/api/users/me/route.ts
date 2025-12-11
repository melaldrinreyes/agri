import { NextResponse } from 'next/server'
import { getPool } from '@/lib/db'
import { verifyToken } from '@/lib/auth'
import { promises as fs } from 'fs'
import path from 'path'
import bcrypt from 'bcryptjs'

function parseSession(req: Request) {
  const cookie = req.headers.get('cookie') || ''
  const m = cookie.match(/(?:^|; )session=([^;]+)/)
  if (!m) return null
  try {
    const token = decodeURIComponent(m[1])
    return verifyToken(token) || null
  } catch {
    return null
  }
}

export async function GET(req: Request) {
  try {
    const session = parseSession(req)
    if (!session || !session.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const pool = getPool()
    if (pool) {
      const [rows] = await pool.execute<any[]>(`SELECT id, name, email, role, created_at FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1`, [session.email])
      const u = rows[0]
      if (!u) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      return NextResponse.json({ id: u.id, name: u.name, email: u.email, role: u.role, created_at: u.created_at })
    }

    // file fallback
    const usersPath = path.join(process.cwd(), 'data', 'users.json')
    try {
      const raw = await fs.readFile(usersPath, 'utf8')
      const users = JSON.parse(raw || '[]')
      const u = users.find((x: any) => (x.email || '').toLowerCase() === (session.email || '').toLowerCase())
      if (!u) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      return NextResponse.json({ name: u.name, email: u.email, role: u.role })
    } catch (e) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('/api/users/me GET error', err)
    return NextResponse.json({ error: 'Internal' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  try {
    const session = parseSession(req)
    if (!session || !session.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await req.json()
    const { name, password } = body || {}
    if (!name && !password) return NextResponse.json({ error: 'Nothing to update' }, { status: 400 })

    const pool = getPool()
    if (pool) {
      const updates: string[] = []
      const params: any[] = []
      if (name !== undefined) { updates.push('name = ?'); params.push(name) }
      if (password !== undefined) {
        const hashed = await bcrypt.hash(password, 10)
        updates.push('password = ?')
        params.push(hashed)
      }
      if (updates.length === 0) return NextResponse.json({ error: 'Nothing to update' }, { status: 400 })
      params.push(session.email)
      const sql = `UPDATE users SET ${updates.join(', ')} WHERE LOWER(email) = LOWER(?)`
      const [res]: any = await pool.execute(sql, params)
      const affected = res?.affectedRows || 0
      if (!affected) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      return NextResponse.json({ ok: true })
    }

    // file fallback
    const usersPath = path.join(process.cwd(), 'data', 'users.json')
    const raw = await fs.readFile(usersPath, 'utf8')
    const users = JSON.parse(raw || '[]')
    const idx = users.findIndex((x: any) => (x.email || '').toLowerCase() === (session.email || '').toLowerCase())
    if (idx === -1) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (name !== undefined) users[idx].name = name
    if (password !== undefined) {
      const hashed = await bcrypt.hash(password, 10)
      users[idx].password = hashed
    }
    await fs.writeFile(usersPath, JSON.stringify(users, null, 2), 'utf8')
    return NextResponse.json({ ok: true })
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('/api/users/me PATCH error', err)
    return NextResponse.json({ error: 'Internal' }, { status: 500 })
  }
}
