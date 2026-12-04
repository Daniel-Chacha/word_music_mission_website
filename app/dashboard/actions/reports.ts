'use server'

import { revalidatePath, updateTag } from 'next/cache'
import { eq } from 'drizzle-orm'
import { getDb, schema } from '@/lib/db'
import { requirePermission, requireUser } from '@/lib/session'
import { canEditReport } from '@/lib/permissions'
import { reportSchema, type ReportInput } from '@/lib/reports'
import { issuesToErrors } from '@/lib/cms/fields'
import { REPORTS_TAG } from '@/lib/cms/registry'
import type { SaveResult } from './content'

async function findReport(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return undefined
  const [row] = await getDb().select().from(schema.visitReport).where(eq(schema.visitReport.id, id))
  return row
}

export async function saveReport(input: { id: string | null; data: ReportInput }): Promise<SaveResult> {
  const user = await requirePermission('reports:file')
  const parsed = reportSchema.safeParse(input.data)
  if (!parsed.success) return { ok: false, errors: issuesToErrors(parsed.error.issues) }

  const db = getDb()
  if (!input.id) {
    const [row] = await db
      .insert(schema.visitReport)
      .values({ ...parsed.data, authorId: user.id, status: 'submitted' })
      .returning({ id: schema.visitReport.id })
    revalidatePath('/dashboard/reports')
    return { ok: true, id: row.id }
  }

  const existing = await findReport(input.id)
  if (!existing) return { ok: false, errors: { _form: 'This report no longer exists.' } }
  if (!canEditReport(user.role, user.id, existing)) {
    return { ok: false, errors: { _form: 'You cannot change this report.' } }
  }

  await db
    .update(schema.visitReport)
    .set({
      ...parsed.data,
      // A returned report goes back into the review queue once it is fixed.
      status: existing.status === 'returned' && existing.authorId === user.id ? 'submitted' : existing.status,
      updatedAt: new Date(),
    })
    .where(eq(schema.visitReport.id, input.id))

  // An approved report counts towards the public impact figures.
  if (existing.status === 'approved') updateTag(REPORTS_TAG)
  revalidatePath('/dashboard/reports')
  return { ok: true, id: input.id }
}

export async function reviewReport(formData: FormData): Promise<void> {
  const user = await requirePermission('reports:review')
  const id = String(formData.get('id') ?? '')
  const decision = String(formData.get('decision') ?? '')
  const note = String(formData.get('note') ?? '').trim().slice(0, 2000)
  if (decision !== 'approved' && decision !== 'returned' && decision !== 'submitted') return

  const existing = await findReport(id)
  if (!existing) return

  await getDb()
    .update(schema.visitReport)
    .set({ status: decision, reviewNote: note, reviewedBy: user.id, updatedAt: new Date() })
    .where(eq(schema.visitReport.id, id))

  if (decision === 'approved' || existing.status === 'approved') updateTag(REPORTS_TAG)
  revalidatePath('/dashboard/reports')
  revalidatePath(`/dashboard/reports/${id}`)
}

export async function deleteReport(id: string): Promise<{ ok: boolean }> {
  const user = await requireUser()
  const existing = await findReport(id)
  if (!existing || !canEditReport(user.role, user.id, existing)) return { ok: false }

  await getDb().delete(schema.visitReport).where(eq(schema.visitReport.id, id))
  if (existing.status === 'approved') updateTag(REPORTS_TAG)
  revalidatePath('/dashboard/reports')
  return { ok: true }
}
