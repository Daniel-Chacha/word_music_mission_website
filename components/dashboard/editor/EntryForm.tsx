'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import type { Field, FieldErrors } from '@/lib/cms/fields'
import type { CollectionKey } from '@/lib/cms/collections'
import type { SettingKey } from '@/lib/cms/settings'
import type { UploadFolder } from '@/lib/uploads'
import { deleteEntry, saveEntry, saveSetting } from '@/app/dashboard/actions/content'
import { buttonClass, Notice } from '@/components/dashboard/ui'
import { ErrorsContext, ObjectFields, UploadFolderContext } from './FormFields'

type Obj = Record<string, unknown>

type Target =
  | { type: 'entry'; collection: CollectionKey; id: string | null; published: boolean; singular: string }
  | { type: 'setting'; key: SettingKey }

export function EntryForm({
  target,
  fields,
  initial,
  uploadFolder,
  publicUrl,
}: {
  target: Target
  fields: Field[]
  initial: Obj
  uploadFolder: UploadFolder
  /** Public page for this entry, once it has been saved. */
  publicUrl?: string
}) {
  const router = useRouter()
  const [value, setValue] = useState<Obj>(initial)
  const [published, setPublishedState] = useState(target.type === 'entry' ? target.published : true)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)
  const [dirty, setDirty] = useState(false)
  const [pending, startTransition] = useTransition()
  const formRef = useRef<HTMLFormElement>(null)

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  function onChange(next: Obj) {
    setValue(next)
    setDirty(true)
    setMessage(null)
  }

  function save(publish: boolean) {
    startTransition(async () => {
      const result =
        target.type === 'entry'
          ? await saveEntry({ collection: target.collection, id: target.id, data: value, published: publish })
          : await saveSetting({ key: target.key, data: value })

      if (!result.ok) {
        setErrors(result.errors)
        setMessage({ tone: 'error', text: result.errors._form ?? 'Some fields need attention.' })
        // Bring the first problem into view.
        requestAnimationFrame(() => {
          const first = Object.keys(result.errors)[0]
          formRef.current
            ?.querySelector(`[data-field-path="${CSS.escape(first)}"]`)
            ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        })
        return
      }

      setErrors({})
      setDirty(false)
      setPublishedState(publish)
      setMessage({
        tone: 'success',
        text: publish ? 'Saved. It is live on the site.' : 'Saved as a draft. It is not on the site yet.',
      })
      if (target.type === 'entry' && !target.id && result.id) {
        router.replace(`/dashboard/content/${target.collection}/${result.id}?saved=1`)
      } else {
        router.refresh()
      }
    })
  }

  function remove() {
    if (target.type !== 'entry' || !target.id) return
    if (!window.confirm(`Delete this ${target.singular}? This cannot be undone.`)) return
    startTransition(async () => {
      await deleteEntry(target.collection, target.id!)
      setDirty(false)
      router.replace(`/dashboard/content/${target.collection}`)
    })
  }

  return (
    <form
      ref={formRef}
      onSubmit={(e) => {
        e.preventDefault()
        save(published)
      }}
      className="space-y-8"
    >
      <UploadFolderContext value={uploadFolder}>
        <ErrorsContext value={errors}>
          <ObjectFields fields={fields} value={value} onChange={onChange} />
        </ErrorsContext>
      </UploadFolderContext>

      <div className="sticky bottom-0 z-10 -mx-5 border-t border-ink-600 bg-ink-900 px-5 py-4">
        {message && (
          <div className="mb-3">
            <Notice tone={message.tone}>{message.text}</Notice>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3">
          {target.type === 'entry' ? (
            <>
              <button type="button" className={buttonClass.primary} disabled={pending} onClick={() => save(true)}>
                {pending ? 'Saving…' : published && target.id ? 'Save changes' : 'Publish'}
              </button>
              <button type="button" className={buttonClass.secondary} disabled={pending} onClick={() => save(false)}>
                {published && target.id ? 'Unpublish (save as draft)' : 'Save draft'}
              </button>
            </>
          ) : (
            <button type="submit" className={buttonClass.primary} disabled={pending}>
              {pending ? 'Saving…' : 'Save changes'}
            </button>
          )}
          {publicUrl && published && (
            <a href={publicUrl} target="_blank" rel="noopener noreferrer" className={buttonClass.quiet}>
              View on site ↗
            </a>
          )}
          {dirty && <span className="text-xs text-bone-dim">Unsaved changes</span>}
          {target.type === 'entry' && target.id && (
            <button type="button" className={`${buttonClass.danger} ml-auto`} disabled={pending} onClick={remove}>
              Delete
            </button>
          )}
        </div>
      </div>
    </form>
  )
}
