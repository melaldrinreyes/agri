import { NextResponse } from 'next/server'

export async function POST(req: Request) {
  try {
    const res = NextResponse.json({ ok: true })
    // clear the demo auth cookie
    res.cookies.set('session', '', { httpOnly: true, path: '/', maxAge: 0 })
    return res
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Error in /api/auth/logout', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
