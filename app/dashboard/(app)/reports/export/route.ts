import { getCurrentUser } from '@/lib/session'
import { can } from '@/lib/permissions'
import { listReports } from '@/lib/report-queries'
import { normalizePhotos, REPORT_STATUS_LABELS, toCsv, VISIT_KIND_LABELS } from '@/lib/reports'

/** All visit reports (optionally one year) as a spreadsheet, for reviewers. */
export async function GET(request: Request) {
  const user = await getCurrentUser()
  if (!user || !can(user.role, 'reports:view-all')) {
    return new Response('Not allowed', { status: 403 })
  }

  const yearParam = new URL(request.url).searchParams.get('year')
  const year = yearParam && /^\d{4}$/.test(yearParam) ? Number(yearParam) : undefined
  const rows = await listReports(user, { year })

  const csv = toCsv([
    [
      'Date', 'Type', 'School / place', 'Location', 'First visit', 'Students reached',
      'Decisions', 'Team', 'School contact', 'What happened', 'Testimonies', 'Challenges',
      'Follow-up', 'Status', 'Filed by', 'Website photos',
    ],
    ...rows.map(({ report, authorName }) => [
      report.visitDate,
      VISIT_KIND_LABELS[report.kind],
      report.school,
      report.location,
      report.firstVisit ? 'Yes' : 'No',
      report.studentsReached,
      report.decisions,
      report.teamMembers,
      report.contactPerson,
      report.summary,
      report.testimonies,
      report.challenges,
      report.followUp,
      REPORT_STATUS_LABELS[report.status],
      authorName ?? '',
      normalizePhotos(report.photos).map((p) => p.src).join(' '),
    ]),
  ])

  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="visit-reports-${year ?? 'all'}.csv"`,
      'Cache-Control': 'no-store',
    },
  })
}
