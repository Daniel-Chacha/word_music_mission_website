import type { Role } from '@/lib/db/schema'

/**
 * What each role may do. Admins run the dashboard; editors publish content,
 * run the shop and review reports; reporters file visit reports.
 */
export type Permission =
  | 'content'
  | 'shop'
  | 'reports:file'
  | 'reports:review'
  | 'reports:view-all'
  | 'settings:site'
  | 'team'

const GRANTS: Record<Role, readonly Permission[]> = {
  admin: ['content', 'shop', 'reports:file', 'reports:review', 'reports:view-all', 'settings:site', 'team'],
  editor: ['content', 'shop', 'reports:file', 'reports:review', 'reports:view-all'],
  reporter: ['reports:file'],
}

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'Admin',
  editor: 'Editor',
  reporter: 'Reporter',
}

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  admin: 'Everything, including site details, giving numbers and the team list.',
  editor: 'Publishes content, runs the shop and reviews visit reports.',
  reporter: 'Files visit reports and sees their own.',
}

export function can(role: Role | null | undefined, permission: Permission): boolean {
  return role ? GRANTS[role]?.includes(permission) ?? false : false
}

/** A reporter may change their own report until it is approved; reviewers any. */
export function canEditReport(
  role: Role,
  userId: string,
  report: { authorId: string | null; status: string },
): boolean {
  if (can(role, 'reports:review')) return true
  return report.authorId === userId && report.status !== 'approved'
}

export function canViewReport(role: Role, userId: string, report: { authorId: string | null }): boolean {
  return can(role, 'reports:view-all') || report.authorId === userId
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

/**
 * Who may create an account: anyone with an invite, or the bootstrap admin
 * named in ADMIN_EMAIL (so the very first person can get in). Returns the
 * role the account starts with, or null to refuse.
 */
export function roleForNewAccount(
  email: string,
  invite: { role: Role } | undefined,
  bootstrapAdmins: string | undefined,
): Role | null {
  const normalized = normalizeEmail(email)
  const admins = (bootstrapAdmins ?? '')
    .split(',')
    .map(normalizeEmail)
    .filter(Boolean)
  if (admins.includes(normalized)) return 'admin'
  return invite?.role ?? null
}
