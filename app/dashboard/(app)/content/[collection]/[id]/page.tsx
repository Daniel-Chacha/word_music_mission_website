import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getCollectionDef } from '@/lib/cms/collections'
import { requirePermission } from '@/lib/session'
import { findEntry } from '@/lib/dashboard-data'
import { EntryForm } from '@/components/dashboard/editor/EntryForm'
import { Notice, PageHeader, Pill, shortDate, TextLink } from '@/components/dashboard/ui'

export async function generateMetadata(props: PageProps<'/dashboard/content/[collection]/[id]'>): Promise<Metadata> {
  const { collection } = await props.params
  const def = getCollectionDef(collection)
  return { title: def ? `Edit ${def.singular}` : 'Edit' }
}

export default async function EditEntryPage(props: PageProps<'/dashboard/content/[collection]/[id]'>) {
  const { collection, id } = await props.params
  const { saved } = await props.searchParams
  const def = getCollectionDef(collection)
  if (!def) notFound()
  await requirePermission(def.key === 'products' ? 'shop' : 'content')

  const entry = await findEntry(def, id)
  if (!entry) notFound()

  const title = String(entry.data[def.titleField] ?? entry.slug)
  const publicUrl = def.publicPath?.replace(':slug', entry.slug)

  return (
    <>
      <PageHeader
        eyebrow={<TextLink href={`/dashboard/content/${def.key}`}>← {def.label}</TextLink>}
        title={title}
        description={
          <>
            {entry.published ? <Pill tone="good">Live</Pill> : <Pill tone="warn">Draft</Pill>}{' '}
            <span className="ml-2">
              Last updated {shortDate(entry.updatedAt)}
              {entry.updatedByName && ` by ${entry.updatedByName}`}
            </span>
          </>
        }
      />
      {saved && (
        <div className="mt-6">
          <Notice tone="success">
            {entry.published ? 'Published. It is live on the site.' : 'Saved as a draft. It is not on the site yet.'}
          </Notice>
        </div>
      )}
      <div className="mt-8">
        <EntryForm
          target={{ type: 'entry', collection: def.key, id: entry.id, published: entry.published, singular: def.singular }}
          fields={def.fields}
          initial={entry.data}
          uploadFolder={def.group === 'shop' ? 'shop' : 'content'}
          publicUrl={publicUrl}
        />
      </div>
    </>
  )
}
