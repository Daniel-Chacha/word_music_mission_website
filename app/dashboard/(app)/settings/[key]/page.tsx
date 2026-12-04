import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getSettingDef } from '@/lib/cms/settings'
import { requirePermission } from '@/lib/session'
import { getHome, getMinistry, getSite } from '@/lib/data'
import { EntryForm } from '@/components/dashboard/editor/EntryForm'
import { PageHeader } from '@/components/dashboard/ui'

export async function generateMetadata(props: PageProps<'/dashboard/settings/[key]'>): Promise<Metadata> {
  const { key } = await props.params
  return { title: getSettingDef(key)?.label ?? 'Settings' }
}

const loaders = { site: getSite, ministry: getMinistry, home: getHome }

export default async function SettingPage(props: PageProps<'/dashboard/settings/[key]'>) {
  const { key } = await props.params
  const def = getSettingDef(key)
  if (!def) notFound()
  await requirePermission(def.adminOnly ? 'settings:site' : 'content')

  const current = (await loaders[def.key]()) as unknown as Record<string, unknown>

  return (
    <>
      <PageHeader eyebrow="Pages & settings" title={def.label} description={def.description} />
      <div className="mt-8">
        <EntryForm target={{ type: 'setting', key: def.key }} fields={def.fields} initial={current} uploadFolder="content" />
      </div>
    </>
  )
}
