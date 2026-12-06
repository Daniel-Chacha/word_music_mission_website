import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Next 16 renamed Middleware to Proxy. This is only a fast, optimistic check
// that a session cookie exists; every dashboard page and action verifies the
// Firebase session and role itself (lib/session.ts). Must match SESSION_COOKIE
// in lib/auth.ts (not imported: that module is server-only and uses the database).
const SESSION_COOKIE = '__session'

export function proxy(request: NextRequest) {
  if (!request.cookies.has(SESSION_COOKIE)) {
    return NextResponse.redirect(new URL('/dashboard/login', request.url))
  }
  return NextResponse.next()
}

export const config = {
  matcher: ['/dashboard', '/dashboard/((?!login).*)'],
}
