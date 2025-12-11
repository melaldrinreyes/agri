import { NextResponse } from 'next/server'
import { getPool } from '@/lib/db'
import { devices as inMemoryDevices } from '@/lib/devices'
import { verifyToken } from '@/lib/auth'

function parseCookies(cookieHeader: string | null) {
  const raw = cookieHeader || ''
  return Object.fromEntries(raw.split('; ').filter(Boolean).map(s => {
    const i = s.indexOf('=')
    return [s.slice(0, i).trim(), decodeURIComponent(s.slice(i + 1))]
  })) as Record<string,string>
}

export async function GET(req: Request) {
  try {
    const cookies = parseCookies(req.headers.get('cookie'))
    const session = cookies['session'] || null
    const payload = verifyToken(session)
    if (!payload || payload.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const pool = getPool()
    if (pool) {
      const [rows] = await pool.execute(`SELECT * FROM devices ORDER BY created_at DESC`)
      return NextResponse.json(rows as any)
    }

    return NextResponse.json(inMemoryDevices as any)
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('/api/admin/devices GET', err)
    return NextResponse.json({ error: 'Internal' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const cookies = parseCookies(req.headers.get('cookie'))
    const session = cookies['session'] || null
    const payload = verifyToken(session)
    if (!payload || payload.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const body = await req.json()
    const { id, name, label, latitude, longitude, location, status, battery, owner_email } = body
    if (!id || latitude == null || longitude == null) return NextResponse.json({ error: 'Missing fields' }, { status: 400 })

    const pool = getPool()
    if (pool) {
      await pool.execute(`INSERT INTO devices (id, name, label, owner_email, latitude, longitude, location, status, battery) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, [id, name || null, label || null, owner_email || null, latitude, longitude, location || null, status || null, battery || null])
      return NextResponse.json({ ok: true })
    }

    // in-memory not persisted
    ;(inMemoryDevices as any).push({ id, name, label, latitude, longitude, location, status, battery, ownerEmail: owner_email })
    return NextResponse.json({ ok: true })
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('/api/admin/devices POST', err)
    return NextResponse.json({ error: 'Internal' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  try {
    const cookies = parseCookies(req.headers.get('cookie'))
    const session = cookies['session'] || null
    const payload = verifyToken(session)
    if (!payload || payload.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const body = await req.json()
    const { id, owner_email, name, label, status, battery, location } = body
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })

    const pool = getPool()
    if (pool) {
      const updates: string[] = []
      const params: any[] = []
      if (owner_email !== undefined) { updates.push('owner_email = ?'); params.push(owner_email || null) }
      if (name !== undefined) { updates.push('name = ?'); params.push(name) }
      if (label !== undefined) { updates.push('label = ?'); params.push(label) }
      if (status !== undefined) { updates.push('status = ?'); params.push(status) }
      if (battery !== undefined) { updates.push('battery = ?'); params.push(battery) }
      if (location !== undefined) { updates.push('location = ?'); params.push(location) }
      if (updates.length === 0) return new NextResponse(JSON.stringify({ error: 'No fields to update' }), { status: 400, headers: { 'Content-Type': 'application/json' } })
      params.push(id)
      await pool.execute(`UPDATE devices SET ${updates.join(', ')} WHERE id = ?`, params)
      return NextResponse.json({ ok: true })
    }

    // update in-memory
    const d: any = (inMemoryDevices as any).find((x: any) => x.id === id)
    if (!d) return new NextResponse(JSON.stringify({ error: 'Not found' }), { status: 404, headers: { 'Content-Type': 'application/json' } })
    if (owner_email !== undefined) d.ownerEmail = owner_email
    if (name !== undefined) d.name = name
    if (label !== undefined) d.label = label
    if (status !== undefined) d.status = status
    if (battery !== undefined) d.battery = battery
    if (location !== undefined) d.location = location
    return NextResponse.json({ ok: true })
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('/api/admin/devices PATCH', err)
    return NextResponse.json({ error: 'Internal' }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  try {
    const cookies = parseCookies(req.headers.get('cookie'))
    const session = cookies['session'] || null
    const payload = verifyToken(session)
    if (!payload || payload.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const body = await req.json()
    const { id } = body
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })

    const pool = getPool()
    if (pool) {
      await pool.execute(`DELETE FROM devices WHERE id = ?`, [id])
      return NextResponse.json({ ok: true })
    }

    const idx = (inMemoryDevices as any).findIndex((x: any) => x.id === id)
    if (idx === -1) return new NextResponse(JSON.stringify({ error: 'Not found' }), { status: 404, headers: { 'Content-Type': 'application/json' } })
    ;(inMemoryDevices as any).splice(idx, 1)
    return NextResponse.json({ ok: true })
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('/api/admin/devices DELETE', err)
    return NextResponse.json({ error: 'Internal' }, { status: 500 })
  }
}
