import 'server-only'
import { cache } from 'react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { findUserByFirebaseUid, isAuthConfigured, SESSION_COOKIE, type SessionUser } from '@/lib/auth'
import { adminAuth } from '@/lib/firebase/admin'
import { can, type Permission } from '@/lib/permissions'

/** The signed-in team member, or null. Deduplicated within a request. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  // Read the request first, so every page that checks the session is always
  // rendered per request, never prerendered, whether or not auth is set up.
  const cookie = (await cookies()).get(SESSION_COOKIE)?.value
  if (!cookie || !isAuthConfigured()) return null

  let uid: string
  try {
    // checkRevoked: a removed member, or one signed out everywhere, is refused at once.
    ;({ uid } = await adminAuth().verifySessionCookie(cookie, true))
  } catch {
    return null
  }

  // Removed from the team: the Firebase account may still exist, the access does not.
  const member = await findUserByFirebaseUid(uid)
  if (!member) return null
  const { id, name, email, image, role } = member
  return { id, name, email, image, role }
})

/**
 * Every dashboard page and Server Action starts here. The proxy only checks
 * that a session cookie exists; this is the real check.
 */
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser()
  if (!user) redirect('/dashboard/login')
  return user
}

export async function requirePermission(permission: Permission): Promise<SessionUser> {
  const user = await requireUser()
  if (!can(user.role, permission)) redirect('/dashboard?denied=1')
  return user
}
