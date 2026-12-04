import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getSessionCookie } from 'better-auth/cookies'

// Next 16 renamed Middleware to Proxy. This is only a fast, optimistic check
// that a session cookie exists; every dashboard page and action verifies the
// session and role itself (lib/session.ts).
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL('/dashboard/login', request.url))
  }
  return NextResponse.next()
}

export const config = {
  matcher: ['/dashboard', '/dashboard/((?!login).*)'],
}
