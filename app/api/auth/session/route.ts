import { cookies } from 'next/headers'
import { isAuthConfigured, NotInvitedError, SESSION_COOKIE, SESSION_MAX_AGE_SECONDS, teamMemberFor } from '@/lib/auth'
import { adminAuth } from '@/lib/firebase/admin'

/** Firebase's advice: only mint a long session from a sign-in that just happened. */
const MAX_SIGN_IN_AGE_SECONDS = 5 * 60

function error(message: string, status: number) {
  return Response.json({ error: message }, { status })
}

/** The cookie is set from a JSON body, but refuse other sites outright anyway. */
function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin')
  return origin !== null && origin === new URL(request.url).origin
}

export async function POST(request: Request) {
  if (!isAuthConfigured()) return error('Sign-in is not set up on this site yet.', 503)
  if (!isSameOrigin(request)) return error('Forbidden', 403)

  const { idToken } = (await request.json().catch(() => ({}))) as { idToken?: unknown }
  if (typeof idToken !== 'string') return error('Missing sign-in token.', 400)

  const auth = adminAuth()
  let token
  try {
    token = await auth.verifyIdToken(idToken, true)
  } catch {
    return error('Sign-in failed. Please try again.', 401)
  }
  if (Date.now() / 1000 - token.auth_time > MAX_SIGN_IN_AGE_SECONDS) {
    return error('Sign-in took too long. Please try again.', 401)
  }

  try {
    await teamMemberFor(token)
  } catch (e) {
    if (!(e instanceof NotInvitedError)) throw e
    // Firebase created an account for an address that is not on the team: tidy it away.
    await auth.deleteUser(token.uid).catch(() => {})
    return error('This email address has not been invited to the dashboard.', 403)
  }

  const sessionCookie = await auth.createSessionCookie(idToken, { expiresIn: SESSION_MAX_AGE_SECONDS * 1000 })
  ;(await cookies()).set(SESSION_COOKIE, sessionCookie, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  })
  return Response.json({ ok: true })
}

export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) return error('Forbidden', 403)
  ;(await cookies()).delete(SESSION_COOKIE)
  return Response.json({ ok: true })
}
