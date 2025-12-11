import { NextResponse } from 'next/server'
import { addUser, findUserByEmail } from '@/lib/users'
import { validatePassword } from '@/lib/password'
import { signToken } from '@/lib/auth'

export async function POST(req: Request) {
  try {
    const form = await req.formData()
    const name = form.get('name')?.toString() ?? ''
    const email = form.get('email')?.toString() ?? ''
    const password = form.get('password')?.toString() ?? ''
    const confirm = form.get('confirm')?.toString() ?? ''

    // simple validation
    if (!email || !password) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
    }

    if (password !== confirm) {
      return NextResponse.json({ error: 'Passwords do not match' }, { status: 400 })
    }

    // password strength checks
    const { valid, errors } = validatePassword(password, email)
    if (!valid) {
      return NextResponse.json({ error: 'Weak password', details: errors }, { status: 400 })
    }

    const exists = await findUserByEmail(email)
    if (exists) {
      return NextResponse.json({ error: 'Email already in use' }, { status: 409 })
    }

    // force new accounts to the 'farmer' role regardless of form input
    const role = 'farmer'
    const created = await addUser({ name, email, password, role })

    const token = signToken({ email, role })
    const res = NextResponse.redirect(new URL('/farmer', req.url), { status: 303 })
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
    console.error('Error in /api/auth/signup', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
