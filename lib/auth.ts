import 'server-only'
import { headers } from 'next/headers'
import { eq } from 'drizzle-orm'
import type { DecodedIdToken } from 'firebase-admin/auth'
import { getDb, isDatabaseConfigured, schema } from '@/lib/db'
import { adminAuth, isFirebaseAdminConfigured } from '@/lib/firebase/admin'
import { normalizeEmail, roleForNewAccount } from '@/lib/permissions'
import type { Role } from '@/lib/db/schema'
import { site } from '@/content/site'

/** `__session` is the one cookie name Firebase Hosting passes through, should the site move there. */
export const SESSION_COOKIE = '__session'
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 14 // Firebase's maximum

export function isFirebaseClientConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
      process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN &&
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  )
}

export function isAuthConfigured(): boolean {
  return isDatabaseConfigured() && isFirebaseAdminConfigured() && isFirebaseClientConfigured()
}

export type SessionUser = {
  id: string
  name: string
  email: string
  image?: string | null
  role: Role
}

async function findInvite(email: string) {
  const [row] = await getDb()
    .select()
    .from(schema.invite)
    .where(eq(schema.invite.email, normalizeEmail(email)))
  return row
}

async function findUserByEmail(email: string) {
  const [row] = await getDb()
    .select()
    .from(schema.user)
    .where(eq(schema.user.email, normalizeEmail(email)))
  return row
}

export async function findUserByFirebaseUid(uid: string) {
  const [row] = await getDb().select().from(schema.user).where(eq(schema.user.firebaseUid, uid))
  return row
}

/** May this address sign in, or create an account on first sign-in? */
export async function isAllowedToSignIn(email: string): Promise<boolean> {
  if (await findUserByEmail(email)) return true
  return roleForNewAccount(email, await findInvite(email), process.env.ADMIN_EMAIL) !== null
}

export class NotInvitedError extends Error {}

/**
 * The gate. A verified Firebase identity becomes a team member only if the
 * address is already on the team, has an invite, or is in ADMIN_EMAIL.
 * Firebase will happily create accounts for anyone; this is what keeps the
 * dashboard invite-only.
 */
export async function teamMemberFor(token: DecodedIdToken): Promise<typeof schema.user.$inferSelect> {
  const linked = await findUserByFirebaseUid(token.uid)
  if (linked) return linked

  // Only trust the address if Firebase has verified it (email link and Google both do).
  if (!token.email || !token.email_verified) throw new NotInvitedError()
  const email = normalizeEmail(token.email)
  const db = getDb()

  const existing = await findUserByEmail(email)
  if (existing) {
    const [row] = await db
      .update(schema.user)
      .set({ firebaseUid: token.uid, updatedAt: new Date() })
      .where(eq(schema.user.id, existing.id))
      .returning()
    return row
  }

  const role = roleForNewAccount(email, await findInvite(email), process.env.ADMIN_EMAIL)
  if (!role) throw new NotInvitedError()
  const [row] = await db
    .insert(schema.user)
    .values({
      firebaseUid: token.uid,
      email,
      name: (token.name as string | undefined) ?? email.split('@')[0],
      image: (token.picture as string | undefined) ?? null,
      role,
    })
    .returning()
  await db.delete(schema.invite).where(eq(schema.invite.email, email))
  return row
}

/** Signs the member out on every device: their session cookies stop verifying. */
export async function revokeSessions(firebaseUid: string | null): Promise<void> {
  if (!firebaseUid) return
  await adminAuth()
    .revokeRefreshTokens(firebaseUid)
    .catch((error: unknown) => console.error('Could not revoke Firebase sessions', error))
}

/** Where links in emails point: SITE_URL if set, otherwise the address this request came to. */
export async function siteOrigin(): Promise<string> {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, '')
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host')
  const proto = h.get('x-forwarded-proto') ?? (host?.startsWith('localhost') ? 'http' : 'https')
  return host ? `${proto}://${host}` : site.url
}
