import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

function base64UrlDecode(str: string) {
  try {
    str = str.replace(/-/g, '+').replace(/_/g, '/')
    // pad
    const pad = 4 - (str.length % 4)
    if (pad !== 4) str += '='.repeat(pad)
    const decoded = atob(str)
    return decoded
  } catch (err) {
    return null
  }
}

function decodeJwtPayload(token?: string | null) {
  if (!token) return null
  try {
    const parts = token.split('.')
    if (parts.length < 2) return null
    const payload = parts[1]
    const json = base64UrlDecode(payload)
    if (!json) return null
    return JSON.parse(json)
  } catch (err) {
    return null
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  // Only validate for protected routes
  if (!pathname.startsWith('/admin') && !pathname.startsWith('/farmer')) {
    return NextResponse.next()
  }

  try {
    const validateUrl = new URL('/api/auth/validate', req.url).toString()
    const resp = await fetch(validateUrl, { headers: { cookie: req.headers.get('cookie') || '' } })
    if (!resp.ok) {
      const url = req.nextUrl.clone()
      url.pathname = '/login'
      return NextResponse.redirect(url)
    }
    const body = await resp.json()
    const role = body?.payload?.role

    if (pathname.startsWith('/admin')) {
      if (role !== 'admin') {
        const url = req.nextUrl.clone()
        url.pathname = '/login'
        return NextResponse.redirect(url)
      }
    }

    if (pathname.startsWith('/farmer')) {
      if (role !== 'farmer') {
        const url = req.nextUrl.clone()
        url.pathname = '/login'
        return NextResponse.redirect(url)
      }
    }

    return NextResponse.next()
  } catch (err) {
    const url = req.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }
}

export const config = {
  matcher: ['/admin/:path*', '/farmer/:path*', '/farmer'],
}
