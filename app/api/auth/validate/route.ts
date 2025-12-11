import { NextResponse } from 'next/server'
import { verifyToken } from '@/lib/auth'

export async function GET(req: Request) {
  try {
    const cookieHeader = req.headers.get('cookie') || ''
    const cookies = Object.fromEntries(cookieHeader.split('; ').filter(Boolean).map(s => {
      const i = s.indexOf('=')
      return [s.slice(0, i).trim(), decodeURIComponent(s.slice(i + 1))]
    })) as Record<string, string>

    const session = cookies['session'] || null
    const payload = verifyToken(session)
    if (!payload) return NextResponse.json({ error: 'Invalid or expired token' }, { status: 401 })
    return NextResponse.json({ ok: true, payload })
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Error in /api/auth/validate', err)
    return NextResponse.json({ error: 'Internal' }, { status: 500 })
  }
}
