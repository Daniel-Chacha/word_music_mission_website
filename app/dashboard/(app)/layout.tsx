import type { Metadata } from 'next'
import { requireUser } from '@/lib/session'
import { can, ROLE_LABELS } from '@/lib/permissions'
import { collections, GROUP_LABELS, type CollectionGroup } from '@/lib/cms/collections'
import { settings } from '@/lib/cms/settings'
import { Sidebar, type NavSection } from '@/components/dashboard/Sidebar'

export const metadata: Metadata = {
  title: { default: 'Dashboard', template: '%s · Dashboard' },
  robots: { index: false, follow: false },
}

export default async function DashboardLayout({ children }: LayoutProps<'/dashboard'>) {
  const user = await requireUser()

  const byGroup = (group: CollectionGroup) =>
    collections
      .filter((c) => c.group === group)
      .map((c) => ({ href: `/dashboard/content/${c.key}`, label: c.label }))

  const sections: NavSection[] = [
    {
      label: 'Overview',
      items: [{ href: '/dashboard', label: 'Home' }],
    },
    {
      label: 'Reports',
      items: [
        { href: '/dashboard/reports', label: can(user.role, 'reports:view-all') ? 'Visit reports' : 'My reports' },
        { href: '/dashboard/reports/new', label: 'File a report' },
      ],
    },
  ]

  if (can(user.role, 'content')) {
    sections.push(
      { label: GROUP_LABELS.content, items: byGroup('content') },
      { label: GROUP_LABELS.word, items: byGroup('word') },
    )
  }
  if (can(user.role, 'shop')) {
    sections.push({
      label: GROUP_LABELS.shop,
      items: [{ href: '/dashboard/orders', label: 'Orders' }, ...byGroup('shop')],
    })
  }
  if (can(user.role, 'content')) {
    sections.push({
      label: 'Pages & settings',
      items: [
        ...settings
          .filter((s) => !s.adminOnly || can(user.role, 'settings:site'))
          .map((s) => ({ href: `/dashboard/settings/${s.key}`, label: s.label })),
        ...(can(user.role, 'team') ? [{ href: '/dashboard/team', label: 'Team & access' }] : []),
      ],
    })
  }

  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <Sidebar
        sections={sections}
        user={{ name: user.name, email: user.email, roleLabel: ROLE_LABELS[user.role] }}
      />
      <main id="main" className="min-w-0 flex-1 px-5 py-8 lg:px-10">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
    </div>
  )
}
