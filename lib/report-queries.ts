import 'server-only'
import { and, desc, eq, gte, lte, sql, type SQL } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { getDb, schema } from '@/lib/db'
import type { ReportStatus } from '@/lib/db/schema'
import type { SessionUser } from '@/lib/auth'
import { can } from '@/lib/permissions'

export interface ReportFilter {
  status?: ReportStatus
  year?: number
}

const author = alias(schema.user, 'author')
const reviewer = alias(schema.user, 'reviewer')

/** Reporters only ever see their own reports. */
function scope(user: SessionUser, filter: ReportFilter): SQL | undefined {
  const r = schema.visitReport
  const conditions: (SQL | undefined)[] = [
    can(user.role, 'reports:view-all') ? undefined : eq(r.authorId, user.id),
    filter.status ? eq(r.status, filter.status) : undefined,
    filter.year ? gte(r.visitDate, `${filter.year}-01-01`) : undefined,
    filter.year ? lte(r.visitDate, `${filter.year}-12-31`) : undefined,
  ]
  return and(...conditions)
}

export async function listReports(user: SessionUser, filter: ReportFilter) {
  const r = schema.visitReport
  return getDb()
    .select({
      report: r,
      authorName: author.name,
      authorEmail: author.email,
      reviewerName: reviewer.name,
    })
    .from(r)
    .leftJoin(author, eq(r.authorId, author.id))
    .leftJoin(reviewer, eq(r.reviewedBy, reviewer.id))
    .where(scope(user, filter))
    .orderBy(desc(r.visitDate), desc(r.createdAt))
    .limit(1000)
}

export async function getReport(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return undefined
  const r = schema.visitReport
  const [row] = await getDb()
    .select({ report: r, authorName: author.name, authorEmail: author.email, reviewerName: reviewer.name })
    .from(r)
    .leftJoin(author, eq(r.authorId, author.id))
    .leftJoin(reviewer, eq(r.reviewedBy, reviewer.id))
    .where(eq(r.id, id))
  return row
}

/** Totals of approved reports in scope. */
export async function reportTotals(user: SessionUser, filter: ReportFilter) {
  const r = schema.visitReport
  const [row] = await getDb()
    .select({
      visits: sql<number>`count(*)`.mapWith(Number),
      newSchools: sql<number>`count(*) filter (where ${r.firstVisit})`.mapWith(Number),
      students: sql<number>`coalesce(sum(${r.studentsReached}), 0)`.mapWith(Number),
      decisions: sql<number>`coalesce(sum(${r.decisions}), 0)`.mapWith(Number),
    })
    .from(r)
    .where(and(scope(user, { year: filter.year }), eq(r.status, 'approved')))
  return row
}

export async function countAwaitingReview(): Promise<number> {
  const [row] = await getDb()
    .select({ n: sql<number>`count(*)`.mapWith(Number) })
    .from(schema.visitReport)
    .where(eq(schema.visitReport.status, 'submitted'))
  return row?.n ?? 0
}

/** Years that have reports, newest first, for the filter. */
export async function reportYears(user: SessionUser): Promise<number[]> {
  const r = schema.visitReport
  const rows = await getDb()
    .selectDistinct({ year: sql<number>`extract(year from ${r.visitDate})::int`.mapWith(Number) })
    .from(r)
    .where(scope(user, {}))
  return rows.map((row) => row.year).sort((a, b) => b - a)
}
