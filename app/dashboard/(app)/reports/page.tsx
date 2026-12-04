import type { Metadata } from 'next'
import Link from 'next/link'
import { requirePermission } from '@/lib/session'
import { can } from '@/lib/permissions'
import { REPORT_STATUSES, type ReportStatus } from '@/lib/db/schema'
import { listReports, reportTotals, reportYears } from '@/lib/report-queries'
import { REPORT_STATUS_LABELS, REPORT_STATUS_TONES, VISIT_KIND_LABELS } from '@/lib/reports'
import { buttonClass, EmptyState, PageHeader, Pill, StatTile, shortDate } from '@/components/dashboard/ui'

export const metadata: Metadata = { title: 'Visit reports' }

export default async function ReportsPage(props: PageProps<'/dashboard/reports'>) {
  const user = await requirePermission('reports:file')
  const params = await props.searchParams
  const status = REPORT_STATUSES.includes(params.status as ReportStatus) ? (params.status as ReportStatus) : undefined
  const thisYear = new Date().getFullYear()
  const year = params.year === 'all' ? undefined : Number(params.year) || thisYear

  const [reports, totals, years] = await Promise.all([
    listReports(user, { status, year }),
    reportTotals(user, { year }),
    reportYears(user),
  ])
  if (!years.includes(thisYear)) years.unshift(thisYear)

  const allTeam = can(user.role, 'reports:view-all')
  const query = (next: Record<string, string | undefined>) => {
    const merged = { year: params.year as string | undefined, status: params.status as string | undefined, ...next }
    const search = new URLSearchParams(Object.entries(merged).filter(([, v]) => v) as [string, string][])
    return `/dashboard/reports${search.size ? `?${search}` : ''}`
  }
  const period = year ? String(year) : 'all time'

  return (
    <>
      <PageHeader
        eyebrow="Reports"
        title={allTeam ? 'Visit reports' : 'My reports'}
        description={
          allTeam
            ? 'Every school and outreach visit the team has reported. Approved reports add to the impact figures on the website.'
            : 'Reports you have filed. An editor reviews each one; approved reports add to the figures on the website.'
        }
        actions={
          <>
            {allTeam && (
              <a href={`/dashboard/reports/export${year ? `?year=${year}` : ''}`} className={buttonClass.secondary}>
                Download CSV
              </a>
            )}
            <Link href="/dashboard/reports/new" className={buttonClass.primary}>
              + File a report
            </Link>
          </>
        }
      />

      <div className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-xs">
        <FilterGroup label="Year">
          {years.map((y) => (
            <Chip key={y} href={query({ year: String(y) })} active={year === y}>
              {y}
            </Chip>
          ))}
          <Chip href={query({ year: 'all' })} active={!year}>
            All
          </Chip>
        </FilterGroup>
        <FilterGroup label="Status">
          <Chip href={query({ status: undefined })} active={!status}>
            Any
          </Chip>
          {REPORT_STATUSES.map((s) => (
            <Chip key={s} href={query({ status: s })} active={status === s}>
              {REPORT_STATUS_LABELS[s]}
            </Chip>
          ))}
        </FilterGroup>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Visits" value={totals.visits.toLocaleString('en-US')} hint={`Approved, ${period}`} />
        <StatTile label="New schools" value={totals.newSchools.toLocaleString('en-US')} hint={`First visits, ${period}`} />
        <StatTile label="Students reached" value={totals.students.toLocaleString('en-US')} hint={`Approved, ${period}`} />
        <StatTile label="Decisions for Christ" value={totals.decisions.toLocaleString('en-US')} hint={`Approved, ${period}`} />
      </div>

      <div className="mt-8">
        {reports.length === 0 ? (
          <EmptyState
            action={
              <Link href="/dashboard/reports/new" className={buttonClass.primary}>
                + File a report
              </Link>
            }
          >
            No reports {status ? `marked “${REPORT_STATUS_LABELS[status].toLowerCase()}” ` : ''}for {period}.
          </EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-ink-600 text-[0.65rem] uppercase tracking-[0.14em] text-bone-dim">
                  <th className="py-2 pr-4 font-semibold">Date</th>
                  <th className="py-2 pr-4 font-semibold">School / place</th>
                  <th className="py-2 pr-4 text-right font-semibold">Students</th>
                  <th className="py-2 pr-4 text-right font-semibold">Decisions</th>
                  {allTeam && <th className="py-2 pr-4 font-semibold">Filed by</th>}
                  <th className="py-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-600">
                {reports.map(({ report, authorName }) => (
                  <tr key={report.id} className="hover:bg-ink-800">
                    <td className="whitespace-nowrap py-2.5 pr-4 tabular-nums text-bone-dim">{shortDate(report.visitDate)}</td>
                    <td className="py-2.5 pr-4">
                      <Link href={`/dashboard/reports/${report.id}`} className="font-semibold hover:text-gold-300">
                        {report.school}
                      </Link>
                      <span className="block text-xs text-bone-dim">
                        {VISIT_KIND_LABELS[report.kind]}
                        {report.location && ` · ${report.location}`}
                        {report.firstVisit && ' · first visit'}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 text-right tabular-nums">{report.studentsReached.toLocaleString('en-US')}</td>
                    <td className="py-2.5 pr-4 text-right tabular-nums">{report.decisions.toLocaleString('en-US')}</td>
                    {allTeam && <td className="py-2.5 pr-4 text-bone-dim">{authorName ?? '—'}</td>}
                    <td className="py-2.5">
                      <Pill tone={REPORT_STATUS_TONES[report.status]}>{REPORT_STATUS_LABELS[report.status]}</Pill>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="font-semibold uppercase tracking-[0.14em] text-bone-dim">{label}</span>
      {children}
    </div>
  )
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={`border px-2.5 py-1 font-semibold uppercase tracking-[0.1em] ${
        active ? 'border-gold-500 text-gold-300' : 'border-ink-600 text-bone-dim hover:text-gold-300'
      }`}
    >
      {children}
    </Link>
  )
}
