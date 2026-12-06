'use server'

import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { getDb, schema } from '@/lib/db'
import { ROLES, type Role } from '@/lib/db/schema'
import { requirePermission } from '@/lib/session'
import { normalizeEmail, ROLE_LABELS } from '@/lib/permissions'
import { isMailConfigured, sendMail } from '@/lib/mail'
import { inviteEmail } from '@/lib/emails'
import { getSite } from '@/lib/data'
import { revokeSessions, siteOrigin } from '@/lib/auth'

export type TeamActionState = { error?: string; success?: string } | null

function parseRole(value: FormDataEntryValue | null): Role | null {
  return ROLES.includes(value as Role) ? (value as Role) : null
}

export async function inviteMember(_prev: TeamActionState, formData: FormData): Promise<TeamActionState> {
  const admin = await requirePermission('team')
  const email = normalizeEmail(String(formData.get('email') ?? ''))
  const role = parseRole(formData.get('role'))
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Enter a valid email address.' }
  if (!role) return { error: 'Choose a role.' }

  const db = getDb()
  const [existing] = await db.select({ id: schema.user.id }).from(schema.user).where(eq(schema.user.email, email))
  if (existing) return { error: `${email} already has access. Change their role in the list below.` }

  await db
    .insert(schema.invite)
    .values({ email, role, invitedBy: admin.id })
    .onConflictDoUpdate({ target: schema.invite.email, set: { role, invitedBy: admin.id, createdAt: new Date() } })

  let emailed = false
  if (isMailConfigured()) {
    try {
      const site = await getSite()
      await sendMail(email, inviteEmail(`${await siteOrigin()}/dashboard/login`, site.name, ROLE_LABELS[role]))
      emailed = true
    } catch (error) {
      console.error('Invite email failed', error)
    }
  }

  revalidatePath('/dashboard/team')
  return {
    success: emailed
      ? `Invited ${email}. They have been emailed a link to sign in.`
      : `Invited ${email}. Tell them to sign in at /dashboard/login with this address.`,
  }
}

export async function revokeInvite(formData: FormData): Promise<void> {
  await requirePermission('team')
  const email = normalizeEmail(String(formData.get('email') ?? ''))
  await getDb().delete(schema.invite).where(eq(schema.invite.email, email))
  revalidatePath('/dashboard/team')
}

export async function changeRole(formData: FormData): Promise<void> {
  const admin = await requirePermission('team')
  const userId = String(formData.get('userId') ?? '')
  const role = parseRole(formData.get('role'))
  // No one can demote themselves, so there is always at least one admin.
  if (!role || userId === admin.id) return
  await getDb().update(schema.user).set({ role, updatedAt: new Date() }).where(eq(schema.user.id, userId))
  revalidatePath('/dashboard/team')
}

export async function removeMember(formData: FormData): Promise<void> {
  const admin = await requirePermission('team')
  const userId = String(formData.get('userId') ?? '')
  if (!userId || userId === admin.id) return
  // Without a team row their session no longer passes requireUser(); revoking
  // also stops it verifying at all. Their reports and edits stay, attributed
  // to "former team member".
  const [removed] = await getDb()
    .delete(schema.user)
    .where(eq(schema.user.id, userId))
    .returning({ firebaseUid: schema.user.firebaseUid })
  await revokeSessions(removed?.firebaseUid ?? null)
  revalidatePath('/dashboard/team')
}
