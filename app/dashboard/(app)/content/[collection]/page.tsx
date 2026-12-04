import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getCollectionDef } from '@/lib/cms/collections'
import { requirePermission } from '@/lib/session'
import { listEntries } from '@/lib/dashboard-data'
import { buttonClass, EmptyState, PageHeader, Pill, shortDate } from '@/components/dashboard/ui'

export async function generateMetadata(props: PageProps<'/dashboard/content/[collection]'>): Promise<Metadata> {
  const { collection } = await props.params
  return { title: getCollectionDef(collection)?.label ?? 'Content' }
}

export default async function CollectionPage(props: PageProps<'/dashboard/content/[collection]'>) {
  const { collection } = await props.params
  const def = getCollectionDef(collection)
  if (!def) notFound()
  await requirePermission(def.key === 'products' ? 'shop' : 'content')

  const entries = await listEntries(def)
  const newHref = `/dashboard/content/${def.key}/new`

  return (
    <>
      <PageHeader
        eyebrow={`${entries.length} ${entries.length === 1 ? def.singular : def.label.toLowerCase()}`}
        title={def.label}
        description={def.description}
        actions={
          <Link href={newHref} className={buttonClass.primary}>
            + New {def.singular}
          </Link>
        }
      />

      <div className="mt-8">
        {entries.length === 0 ? (
          <EmptyState
            action={
              <Link href={newHref} className={buttonClass.primary}>
                + New {def.singular}
              </Link>
            }
          >
            Nothing here yet.
          </EmptyState>
        ) : (
          <ul className="divide-y divide-ink-600 border-y border-ink-600">
            {entries.map((entry) => {
              const title = String(entry.data[def.titleField] ?? entry.slug)
              const date = def.dateField ? String(entry.data[def.dateField] ?? '') : ''
              return (
                <li key={entry.id}>
                  <Link
                    href={`/dashboard/content/${def.key}/${entry.id}`}
                    className="group flex flex-wrap items-center gap-x-6 gap-y-1 px-2 py-3 transition-colors hover:bg-ink-800"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold group-hover:text-gold-300">{title}</span>
                      <span className="block truncate font-mono text-xs text-bone-dim">{entry.slug}</span>
                    </span>
                    {date && <span className="text-sm tabular-nums text-bone-dim">{date}</span>}
                    {JSON.stringify(entry.data).includes('TODO') && <Pill tone="bad">Placeholder</Pill>}
                    {entry.published ? <Pill tone="good">Live</Pill> : <Pill tone="warn">Draft</Pill>}
                    <span className="w-40 text-right text-xs text-bone-dim">
                      Updated {shortDate(entry.updatedAt)}
                      {entry.updatedByName && <span className="block truncate">by {entry.updatedByName}</span>}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </>
  )
}
