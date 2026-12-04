import 'server-only'
import { cache } from 'react'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getAuth, isAuthConfigured, type SessionUser } from '@/lib/auth'
import { can, type Permission } from '@/lib/permissions'

/** The signed-in team member, or null. Deduplicated within a request. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  // Read the request first, so every page that checks the session is always
  // rendered per request, never prerendered, whether or not auth is set up.
  const requestHeaders = await headers()
  if (!isAuthConfigured()) return null
  const session = await getAuth().api.getSession({ headers: requestHeaders })
  if (!session) return null
  const { id, name, email, image, role } = session.user as typeof session.user & { role: SessionUser['role'] }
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
