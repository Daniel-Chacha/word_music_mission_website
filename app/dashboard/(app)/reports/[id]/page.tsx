import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requirePermission } from '@/lib/session'
import { can, canEditReport, canViewReport } from '@/lib/permissions'
import { getReport } from '@/lib/report-queries'
import { normalizePhotos, REPORT_STATUS_LABELS, REPORT_STATUS_TONES, reportToInput, VISIT_KIND_LABELS } from '@/lib/reports'
import { formatDate } from '@/lib/format'
import { reviewReport } from '@/app/dashboard/actions/reports'
import { ReportForm } from '@/components/dashboard/ReportForm'
import { DeleteReportButton } from '@/components/dashboard/DeleteReportButton'
import {
  buttonClass,
  inputClass,
  labelClass,
  Notice,
  PageHeader,
  Panel,
  Pill,
  shortDate,
  TextLink,
} from '@/components/dashboard/ui'

export const metadata: Metadata = { title: 'Visit report' }

export default async function ReportPage(props: PageProps<'/dashboard/reports/[id]'>) {
  const user = await requirePermission('reports:file')
  const { id } = await props.params
  const { edit, saved } = await props.searchParams

  const row = await getReport(id)
  if (!row || !canViewReport(user.role, user.id, row.report)) notFound()
  const { report, authorName, reviewerName } = row
  const editable = canEditReport(user.role, user.id, report)
  const reviewer = can(user.role, 'reports:review')
  const photos = normalizePhotos(report.photos)

  if (edit && editable) {
    return (
      <>
        <PageHeader
          eyebrow={<TextLink href={`/dashboard/reports/${report.id}`}>← Back to report</TextLink>}
          title={`Edit: ${report.school}`}
        />
        <div className="mt-8">
          <ReportForm id={report.id} initial={reportToInput(report)} />
        </div>
      </>
    )
  }

  return (
    <>
      <PageHeader
        eyebrow={<TextLink href="/dashboard/reports">← Reports</TextLink>}
        title={report.school}
        description={
          <>
            <Pill tone={REPORT_STATUS_TONES[report.status]}>{REPORT_STATUS_LABELS[report.status]}</Pill>
            <span className="ml-3">
              {VISIT_KIND_LABELS[report.kind]} · {formatDate(report.visitDate)}
              {report.location && ` · ${report.location}`}
            </span>
          </>
        }
        actions={
          editable && (
            <Link href={`/dashboard/reports/${report.id}?edit=1`} className={buttonClass.secondary}>
              Edit
            </Link>
          )
        }
      />

      <div className="mt-6 space-y-4">
        {saved && <Notice tone="success">Report saved. {report.status === 'submitted' && 'An editor will review it.'}</Notice>}
        {report.status === 'returned' && report.reviewNote && (
          <Notice tone="error">
            <strong>Returned for changes{reviewerName ? ` by ${reviewerName}` : ''}:</strong> {report.reviewNote}
          </Notice>
        )}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_18rem]">
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <Figure label="Students reached" value={report.studentsReached} />
            <Figure label="Decisions for Christ" value={report.decisions} />
          </div>

          <Block label="What happened" text={report.summary} />
          <Block label="Testimonies" text={report.testimonies} />
          <Block label="Challenges" text={report.challenges} />
          <Block label="Follow-up needed" text={report.followUp} />

          {photos.length > 0 && (
            <div>
              <p className={labelClass}>Photos for the website</p>
              <ul className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {photos.map((photo, i) => (
                  <li key={photo.src}>
                    <a href={photo.src} target="_blank" rel="noopener noreferrer">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photo.src}
                        alt={photo.alt || `Photo ${i + 1} from the visit`}
                        className="aspect-[4/3] w-full border border-ink-600 object-cover"
                      />
                    </a>
                    {photo.alt && <p className="mt-1 text-xs text-bone-dim">{photo.alt}</p>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <Panel title="Details">
            <dl className="space-y-3 text-sm">
              <Detail label="First visit to this school">{report.firstVisit ? 'Yes' : 'No'}</Detail>
              <Detail label="Team">{report.teamMembers || '—'}</Detail>
              <Detail label="School contact">{report.contactPerson || '—'}</Detail>
              <Detail label="Filed by">
                {authorName ?? 'Former team member'} · {shortDate(report.createdAt)}
              </Detail>
              {reviewerName && <Detail label="Reviewed by">{reviewerName}</Detail>}
            </dl>
          </Panel>

          {reviewer && (
            <Panel title="Review">
              <form action={reviewReport} className="space-y-3">
                <input type="hidden" name="id" value={report.id} />
                <div>
                  <label htmlFor="note" className={labelClass}>
                    Note to the reporter
                  </label>
                  <textarea
                    id="note"
                    name="note"
                    rows={3}
                    defaultValue={report.reviewNote}
                    placeholder="Needed when returning a report"
                    className={inputClass}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  {report.status !== 'approved' && (
                    <button type="submit" name="decision" value="approved" className={buttonClass.primary}>
                      Approve
                    </button>
                  )}
                  {report.status !== 'returned' && (
                    <button type="submit" name="decision" value="returned" className={buttonClass.secondary}>
                      Return for changes
                    </button>
                  )}
                  {report.status === 'approved' && (
                    <button type="submit" name="decision" value="submitted" className={buttonClass.secondary}>
                      Undo approval
                    </button>
                  )}
                </div>
                <p className="text-xs text-bone-dim">
                  Approving adds this visit’s numbers to the figures on the website
                  {photos.length > 0 && ' and shows its photos on the home page'}.
                </p>
              </form>
            </Panel>
          )}

          {editable && <DeleteReportButton id={report.id} />}
        </div>
      </div>
    </>
  )
}

function Figure({ label, value }: { label: string; value: number }) {
  return (
    <div className="surface-panel border border-ink-600 p-4">
      <p className={labelClass}>{label}</p>
      <p className="mt-1 text-3xl font-black tabular-nums">{value.toLocaleString('en-US')}</p>
    </div>
  )
}

function Block({ label, text }: { label: string; text: string }) {
  if (!text) return null
  return (
    <div>
      <p className={labelClass}>{label}</p>
      <p className="mt-2 whitespace-pre-line text-[0.95rem] leading-relaxed">{text}</p>
    </div>
  )
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-bone-dim">{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}
