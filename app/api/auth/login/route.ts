import { NextResponse } from 'next/server'
import { verifyUser } from '@/lib/users'
import { signToken } from '@/lib/auth'

export async function POST(req: Request) {
  try {
    const form = await req.formData()
    const email = form.get('email')?.toString() ?? ''
    const password = form.get('password')?.toString() ?? ''

    // verify against users store
    const user = await verifyUser(email, password)
    if (!user) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })
    }

    // eslint-disable-next-line no-console
    console.log('API /auth/login success', { email })

    // choose redirect based on role
    const redirectTo = user.role === 'admin' ? '/admin' : user.role === 'farmer' ? '/farmer' : '/'

    // If the client expects JSON (AJAX), return JSON with redirect path
    const accept = req.headers.get('accept') || ''
    if (accept.includes('application/json')) {
      const token = signToken({ email, role: user.role || 'farmer' })
      const res = NextResponse.json({ ok: true, redirect: redirectTo })
      res.cookies.set('session', token, {
        httpOnly: true,
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
      })
      return res
    }

    const token = signToken({ email, role: user.role || 'farmer' })
    const res = NextResponse.redirect(new URL(redirectTo, req.url), { status: 303 })
    res.cookies.set('session', token, {
      httpOnly: true,
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    })
    return res
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Error in /api/auth/login', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
