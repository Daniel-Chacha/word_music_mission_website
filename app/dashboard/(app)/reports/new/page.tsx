import type { Metadata } from 'next'
import { requirePermission } from '@/lib/session'
import { EMPTY_REPORT } from '@/lib/reports'
import { ReportForm } from '@/components/dashboard/ReportForm'
import { PageHeader, TextLink } from '@/components/dashboard/ui'

export const metadata: Metadata = { title: 'File a report' }

export default async function NewReportPage() {
  const user = await requirePermission('reports:file')
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' })

  return (
    <>
      <PageHeader
        eyebrow={<TextLink href="/dashboard/reports">← Reports</TextLink>}
        title="File a visit report"
        description="Fill this in after each school mission or outreach, while it is fresh. An editor reviews it before the numbers count on the website."
      />
      <div className="mt-8">
        <ReportForm id={null} initial={{ ...EMPTY_REPORT, visitDate: today, teamMembers: user.name }} />
      </div>
    </>
  )
}
