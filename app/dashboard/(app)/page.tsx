import Link from 'next/link'
import { eq, sql } from 'drizzle-orm'
import { getDb, schema } from '@/lib/db'
import { requireUser } from '@/lib/session'
import { can } from '@/lib/permissions'
import { getImpactStats } from '@/lib/data'
import { countAwaitingReview, listReports } from '@/lib/report-queries'
import { REPORT_STATUS_LABELS, REPORT_STATUS_TONES } from '@/lib/reports'
import { buttonClass, Notice, PageHeader, Panel, Pill, StatTile, shortDate } from '@/components/dashboard/ui'

export default async function DashboardHome(props: PageProps<'/dashboard'>) {
  const user = await requireUser()
  const { denied } = await props.searchParams
  const reviewer = can(user.role, 'reports:review')
  const shop = can(user.role, 'shop')
  const content = can(user.role, 'content')

  const [stats, awaiting, recent, newOrders] = await Promise.all([
    getImpactStats(),
    reviewer ? countAwaitingReview() : Promise.resolve(0),
    listReports(user, {}).then((rows) => rows.slice(0, 6)),
    shop
      ? getDb()
          .select({ n: sql<number>`count(*)`.mapWith(Number) })
          .from(schema.shopOrder)
          .where(eq(schema.shopOrder.status, 'new'))
          .then(([row]) => row?.n ?? 0)
      : Promise.resolve(0),
  ])

  const firstName = (user.name || user.email).split(/[\s@]/)[0]

  return (
    <>
      <PageHeader eyebrow="Dashboard" title={`Welcome, ${firstName}`} />

      {denied && (
        <div className="mt-6">
          <Notice tone="error">Your role does not include that page. Ask an admin if you need it.</Notice>
        </div>
      )}

      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/dashboard/reports/new" className={buttonClass.primary}>
          + File a visit report
        </Link>
        {content && (
          <>
            <Link href="/dashboard/content/posts/new" className={buttonClass.secondary}>
              + Blog post
            </Link>
            <Link href="/dashboard/content/outreach/new" className={buttonClass.secondary}>
              + Outreach post
            </Link>
            <Link href="/dashboard/content/videos/new" className={buttonClass.secondary}>
              + Video
            </Link>
            <Link href="/dashboard/content/devotionals/new" className={buttonClass.secondary}>
              + Devotional
            </Link>
          </>
        )}
      </div>

      {(reviewer || shop) && (
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {reviewer && (
            <Link href="/dashboard/reports?status=submitted&year=all" className="block hover:opacity-90">
              <StatTile label="Reports awaiting review" value={awaiting} hint={awaiting ? 'Review them →' : 'All caught up'} />
            </Link>
          )}
          {shop && (
            <Link href="/dashboard/orders?status=new" className="block hover:opacity-90">
              <StatTile label="New shop orders" value={newOrders} hint={newOrders ? 'Follow them up →' : 'None waiting'} />
            </Link>
          )}
        </div>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Panel
          title={reviewer ? 'Latest reports' : 'Your latest reports'}
          actions={
            <Link href="/dashboard/reports" className={buttonClass.quiet}>
              All →
            </Link>
          }
        >
          {recent.length === 0 ? (
            <p className="text-sm text-bone-dim">No reports yet.</p>
          ) : (
            <ul className="divide-y divide-ink-600">
              {recent.map(({ report, authorName }) => (
                <li key={report.id}>
                  <Link href={`/dashboard/reports/${report.id}`} className="flex items-center gap-3 py-2 hover:text-gold-300">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{report.school}</span>
                      <span className="block text-xs text-bone-dim">
                        {shortDate(report.visitDate)}
                        {reviewer && authorName && ` · ${authorName}`}
                      </span>
                    </span>
                    <Pill tone={REPORT_STATUS_TONES[report.status]}>{REPORT_STATUS_LABELS[report.status]}</Pill>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title="On the website now"
          actions={
            content && (
              <Link href="/dashboard/settings/ministry" className={buttonClass.quiet}>
                Edit →
              </Link>
            )
          }
        >
          <dl className="space-y-3">
            {stats.map((stat) => (
              <div key={stat.label} className="flex items-baseline justify-between gap-4 border-b border-ink-600 pb-2 last:border-0">
                <dt className="text-sm text-bone-dim">{stat.label}</dt>
                <dd className="text-2xl font-black tabular-nums">
                  {stat.value.toLocaleString('en-US')}
                  {stat.suffix}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-bone-dim">Approved visit reports add to these automatically.</p>
        </Panel>
      </div>
    </>
  )
}
