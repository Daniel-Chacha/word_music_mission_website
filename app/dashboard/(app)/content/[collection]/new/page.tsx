import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getCollectionDef } from '@/lib/cms/collections'
import { requirePermission } from '@/lib/session'
import { EntryForm } from '@/components/dashboard/editor/EntryForm'
import { PageHeader, TextLink } from '@/components/dashboard/ui'

export async function generateMetadata(props: PageProps<'/dashboard/content/[collection]/new'>): Promise<Metadata> {
  const { collection } = await props.params
  const def = getCollectionDef(collection)
  return { title: def ? `New ${def.singular}` : 'New' }
}

export default async function NewEntryPage(props: PageProps<'/dashboard/content/[collection]/new'>) {
  const { collection } = await props.params
  const def = getCollectionDef(collection)
  if (!def) notFound()
  await requirePermission(def.key === 'products' ? 'shop' : 'content')

  const today = new Date().toISOString().slice(0, 10)
  const initial: Record<string, unknown> = { ...structuredClone(def.empty) }
  if (def.fields.some((f) => f.name === 'date')) initial.date = today

  return (
    <>
      <PageHeader
        eyebrow={<TextLink href={`/dashboard/content/${def.key}`}>← {def.label}</TextLink>}
        title={`New ${def.singular}`}
      />
      <div className="mt-8">
        <EntryForm
          target={{ type: 'entry', collection: def.key, id: null, published: false, singular: def.singular }}
          fields={def.fields}
          initial={initial}
          uploadFolder={def.group === 'shop' ? 'shop' : 'content'}
        />
      </div>
    </>
  )
}
