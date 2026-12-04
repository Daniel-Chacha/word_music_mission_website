'use client'

import { createContext, useContext, useEffect, useId, useRef, useState } from 'react'
import type { Field, FieldErrors } from '@/lib/cms/fields'
import { youtubeId } from '@/lib/cms/fields'
import type { Photo } from '@/content/types'
import type { UploadFolder } from '@/lib/uploads'
import { formatBytes } from '@/lib/uploads'
import { buttonClass, inputClass, labelClass } from '@/components/dashboard/ui'
import { readImageSize, uploadErrorMessage, uploadFile, uploadPhoto } from '@/components/dashboard/upload'

type Obj = Record<string, unknown>

export const UploadFolderContext = createContext<UploadFolder>('content')
export const ErrorsContext = createContext<FieldErrors>({})

function useFieldError(path: string): string | undefined {
  return useContext(ErrorsContext)[path]
}

function FieldShell({
  id,
  field,
  path,
  children,
  as = 'label',
}: {
  id?: string
  field: Field
  path: string
  children: React.ReactNode
  as?: 'label' | 'legend'
}) {
  const error = useFieldError(path)
  const heading = (
    <>
      {field.label}
      {field.required && <span className="text-blood-bright"> *</span>}
    </>
  )
  return (
    <div data-field-path={path}>
      {as === 'label' ? (
        <label htmlFor={id} className={labelClass}>
          {heading}
        </label>
      ) : (
        <p className={labelClass}>{heading}</p>
      )}
      {children}
      {field.help && <p className="mt-1.5 text-xs text-bone-dim">{field.help}</p>}
      {error && (
        <p role="alert" className="mt-1.5 text-xs font-semibold text-blood-bright">
          {error}
        </p>
      )}
    </div>
  )
}

/** Renders every field of one object (an entry, a group, a list item). */
export function ObjectFields({
  fields,
  value,
  onChange,
  path = '',
}: {
  fields: Field[]
  value: Obj
  onChange: (next: Obj) => void
  path?: string
}) {
  const set = (name: string, v: unknown) => onChange({ ...value, [name]: v })
  return (
    <div className="space-y-6">
      {fields.map((field) => (
        <FieldInput
          key={field.name}
          field={field}
          value={value[field.name]}
          path={path ? `${path}.${field.name}` : field.name}
          onChange={(v) => set(field.name, v)}
          setSibling={set}
        />
      ))}
    </div>
  )
}

function FieldInput({
  field,
  value,
  onChange,
  path,
  setSibling,
}: {
  field: Field
  value: unknown
  onChange: (value: unknown) => void
  path: string
  setSibling: (name: string, value: unknown) => void
}) {
  const id = `f-${useId()}`
  const str = typeof value === 'string' ? value : ''

  switch (field.kind) {
    case 'text':
    case 'email':
    case 'url':
    case 'slug':
      return (
        <FieldShell id={id} field={field} path={path}>
          <input
            id={id}
            type={field.kind === 'email' ? 'email' : field.kind === 'url' ? 'url' : 'text'}
            value={str}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.kind === 'slug' ? 'made from the title' : field.kind === 'url' ? 'https://…' : undefined}
            className={`${inputClass} ${field.kind === 'slug' ? 'font-mono text-sm' : ''}`}
          />
        </FieldShell>
      )

    case 'textarea':
      return (
        <FieldShell id={id} field={field} path={path}>
          <textarea id={id} rows={3} value={str} onChange={(e) => onChange(e.target.value)} className={inputClass} />
        </FieldShell>
      )

    case 'markdown':
      return <MarkdownInput id={id} field={field} path={path} value={str} onChange={onChange} />

    case 'paragraphs':
    case 'lines':
      return (
        <ListTextInput
          id={id}
          field={field}
          path={path}
          value={Array.isArray(value) ? (value as string[]) : []}
          separator={field.kind === 'paragraphs' ? '\n\n' : '\n'}
          onChange={onChange}
        />
      )

    case 'date':
    case 'week':
      return (
        <FieldShell id={id} field={field} path={path}>
          <input
            id={id}
            type={field.kind}
            value={str}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.kind === 'week' ? '2026-W49' : undefined}
            className={`${inputClass} max-w-xs`}
          />
        </FieldShell>
      )

    case 'number':
      return (
        <FieldShell id={id} field={field} path={path}>
          <input
            id={id}
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            value={typeof value === 'number' ? value : ''}
            onChange={(e) => onChange(e.target.value === '' ? undefined : Math.round(Number(e.target.value)))}
            className={`${inputClass} max-w-xs tabular-nums`}
          />
        </FieldShell>
      )

    case 'money':
      return <MoneyInput id={id} field={field} path={path} value={value} onChange={onChange} />

    case 'checkbox':
      return (
        <div data-field-path={path}>
          <label className="inline-flex cursor-pointer items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={value === true}
              onChange={(e) => onChange(e.target.checked)}
              className="size-4 accent-[var(--color-gold-500)]"
            />
            {field.label}
          </label>
          {field.help && <p className="mt-1.5 text-xs text-bone-dim">{field.help}</p>}
        </div>
      )

    case 'select':
      return (
        <FieldShell id={id} field={field} path={path}>
          <select id={id} value={str} onChange={(e) => onChange(e.target.value)} className={`${inputClass} max-w-sm`}>
            {field.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </FieldShell>
      )

    case 'youtube':
      return <YouTubeInput id={id} field={field} path={path} value={str} onChange={onChange} />

    case 'image':
      return (
        <FieldShell field={field} path={path} as="legend">
          <ImageInput value={value as Photo | undefined} onChange={onChange} decorative={field.decorative} />
        </FieldShell>
      )

    case 'images':
      return (
        <FieldShell field={field} path={path} as="legend">
          <ImagesInput value={Array.isArray(value) ? (value as Photo[]) : []} onChange={onChange} path={path} />
        </FieldShell>
      )

    case 'file':
      return (
        <FieldShell field={field} path={path} as="legend">
          <FileInput
            value={str}
            accept={field.accept}
            onChange={onChange}
            onSize={(bytes) => setSibling('fileSizeLabel', formatBytes(bytes))}
          />
        </FieldShell>
      )

    case 'group':
      return (
        <fieldset className="border border-ink-600 p-4" data-field-path={path}>
          <legend className={`${labelClass} px-2`}>{field.label}</legend>
          <ObjectFields
            fields={field.fields}
            value={(value as Obj) ?? {}}
            onChange={onChange}
            path={path}
          />
        </fieldset>
      )

    case 'list':
      return (
        <FieldShell field={field} path={path} as="legend">
          <ListInput field={field} value={Array.isArray(value) ? (value as Obj[]) : []} onChange={onChange} path={path} />
        </FieldShell>
      )
  }
}

// --- Text that is stored as a list ------------------------------------------

function ListTextInput({
  id,
  field,
  path,
  value,
  separator,
  onChange,
}: {
  id: string
  field: Field
  path: string
  value: string[]
  separator: string
  onChange: (value: string[]) => void
}) {
  // Keep exactly what was typed; the list is derived from it.
  const [text, setText] = useState(() => value.join(separator))
  const split = separator === '\n\n' ? /\n\s*\n/ : /\n/
  return (
    <FieldShell id={id} field={field} path={path}>
      <textarea
        id={id}
        rows={separator === '\n\n' ? 8 : 4}
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          onChange(e.target.value.split(split).map((s) => s.trim()).filter(Boolean))
        }}
        className={inputClass}
      />
      {separator === '\n\n' && !field.help && (
        <p className="mt-1.5 text-xs text-bone-dim">Leave a blank line between paragraphs.</p>
      )}
    </FieldShell>
  )
}

function MarkdownInput({
  id,
  field,
  path,
  value,
  onChange,
}: {
  id: string
  field: Field
  path: string
  value: string
  onChange: (value: string) => void
}) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const folder = useContext(UploadFolderContext)
  const [status, setStatus] = useState<string | null>(null)

  // Puts a photo into the post at the cursor.
  async function insertImage(file: File) {
    setStatus('Uploading photo…')
    try {
      const { url } = await uploadFile(folder, file)
      const el = ref.current
      const at = el ? el.selectionStart : value.length
      const snippet = `\n\n![Describe the photo](${url})\n\n`
      onChange(value.slice(0, at) + snippet + value.slice(at))
      setStatus('Photo added. Replace “Describe the photo” with what it shows.')
    } catch (error) {
      setStatus(uploadErrorMessage(error))
    }
  }

  return (
    <FieldShell id={id} field={field} path={path}>
      <textarea
        ref={ref}
        id={id}
        rows={18}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputClass} font-mono text-sm leading-relaxed`}
      />
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <label className={`${buttonClass.secondary} cursor-pointer`}>
          Add a photo to the post
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) insertImage(file)
              e.target.value = ''
            }}
          />
        </label>
        {status && <p className="text-xs text-bone-dim">{status}</p>}
      </div>
    </FieldShell>
  )
}

function MoneyInput({
  id,
  field,
  path,
  value,
  onChange,
}: {
  id: string
  field: Field
  path: string
  value: unknown
  onChange: (cents: number) => void
}) {
  const cents = typeof value === 'number' ? value : 0
  const [text, setText] = useState(() => (cents / 100).toString())
  return (
    <FieldShell id={id} field={field} path={path}>
      <div className="flex max-w-xs items-center gap-2">
        <span className="mt-1.5 text-sm text-bone-dim">KES</span>
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={0}
          step="0.01"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            const kes = Number(e.target.value)
            if (Number.isFinite(kes)) onChange(Math.round(kes * 100))
          }}
          className={`${inputClass} tabular-nums`}
        />
      </div>
    </FieldShell>
  )
}

function YouTubeInput({
  id,
  field,
  path,
  value,
  onChange,
}: {
  id: string
  field: Field
  path: string
  value: string
  onChange: (value: string) => void
}) {
  const [text, setText] = useState(() => (value ? `https://youtu.be/${value}` : ''))
  const parsed = text ? youtubeId(text) : null
  return (
    <FieldShell id={id} field={field} path={path}>
      <input
        id={id}
        type="url"
        value={text}
        placeholder="https://youtu.be/…"
        onChange={(e) => {
          setText(e.target.value)
          // Store the ID when the link is readable; otherwise what was typed,
          // so saving explains the problem instead of silently dropping it.
          onChange(youtubeId(e.target.value) ?? e.target.value.trim())
        }}
        className={inputClass}
      />
      {text && !parsed && (
        <p className="mt-1.5 text-xs text-blood-bright">That does not look like a YouTube video link.</p>
      )}
      {parsed && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`https://i.ytimg.com/vi/${parsed}/mqdefault.jpg`}
          alt=""
          className="mt-3 aspect-video w-60 border border-ink-600 object-cover"
        />
      )}
    </FieldShell>
  )
}

// --- Photos and files ---------------------------------------------------------

function UploadButton({
  label,
  accept,
  multiple,
  onFiles,
  busy,
}: {
  label: string
  accept: string
  multiple?: boolean
  onFiles: (files: File[]) => void
  busy?: boolean
}) {
  return (
    <label className={`${buttonClass.secondary} cursor-pointer ${busy ? 'pointer-events-none opacity-60' : ''}`}>
      {busy ? 'Uploading…' : label}
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        disabled={busy}
        onChange={(e) => {
          const files = Array.from(e.target.files ?? [])
          if (files.length) onFiles(files)
          e.target.value = ''
        }}
      />
    </label>
  )
}

function PasteLink({ onPhoto }: { onPhoto: (photo: Photo) => void }) {
  const [open, setOpen] = useState(false)
  const [url, setUrl] = useState('')
  const [error, setError] = useState<string | null>(null)

  if (!open) {
    return (
      <button type="button" className={buttonClass.quiet} onClick={() => setOpen(true)}>
        or use a link
      </button>
    )
  }

  return (
    <div className="flex w-full flex-wrap items-center gap-2">
      <input
        type="text"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="/images/photo.jpg or https://…"
        className={`${inputClass} mt-0 max-w-md`}
      />
      <button
        type="button"
        className={buttonClass.secondary}
        onClick={async () => {
          try {
            const size = await readImageSize(url.trim())
            onPhoto({ src: url.trim(), alt: '', ...size })
            setOpen(false)
            setUrl('')
            setError(null)
          } catch (e) {
            setError((e as Error).message)
          }
        }}
      >
        Use link
      </button>
      {error && <p className="w-full text-xs text-blood-bright">{error}</p>}
    </div>
  )
}

function PhotoDetails({
  photo,
  onChange,
  decorative,
}: {
  photo: Photo
  onChange: (photo: Photo) => void
  decorative?: boolean
}) {
  const altId = useId()
  const capId = useId()
  return (
    <div className="flex-1 space-y-3">
      {!decorative && (
        <div>
          <label htmlFor={altId} className={labelClass}>
            Description (alt text)
          </label>
          <input
            id={altId}
            value={photo.alt}
            onChange={(e) => onChange({ ...photo, alt: e.target.value })}
            placeholder="e.g. Students raising their hands during an assembly at Kabete High"
            className={inputClass}
          />
        </div>
      )}
      <div>
        <label htmlFor={capId} className={labelClass}>
          Caption
        </label>
        <input
          id={capId}
          value={photo.caption ?? ''}
          onChange={(e) => onChange({ ...photo, caption: e.target.value })}
          className={inputClass}
        />
      </div>
      <p className="text-xs text-bone-dim">
        {photo.width} × {photo.height}px
        {photo.width < 1280 && ' · small: may look soft on large screens'}
      </p>
    </div>
  )
}

function Thumb({ src }: { src: string }) {
  return (
    // Plain <img>: dashboard previews should not go through image optimisation.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" className="size-28 shrink-0 border border-ink-600 bg-ink-800 object-cover" />
  )
}

function ImageInput({
  value,
  onChange,
  decorative,
}: {
  value: Photo | undefined
  onChange: (photo: Photo | undefined) => void
  decorative?: boolean
}) {
  const folder = useContext(UploadFolderContext)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onFiles([file]: File[]) {
    setBusy(true)
    setError(null)
    try {
      const photo = await uploadPhoto(folder, file)
      onChange({ ...photo, alt: value?.alt ?? '', caption: value?.caption })
    } catch (e) {
      setError(uploadErrorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mt-2">
      {value ? (
        <div className="flex flex-wrap gap-4 border border-ink-600 p-3">
          <Thumb src={value.src} />
          <PhotoDetails photo={value} onChange={onChange} decorative={decorative} />
          <div className="flex w-full flex-wrap gap-3">
            <UploadButton label="Replace" accept="image/*" onFiles={onFiles} busy={busy} />
            <button type="button" className={buttonClass.quiet} onClick={() => onChange(undefined)}>
              Remove
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-4">
          <UploadButton label="Upload photo" accept="image/*" onFiles={onFiles} busy={busy} />
          <PasteLink onPhoto={onChange} />
        </div>
      )}
      {error && <p className="mt-2 text-xs text-blood-bright">{error}</p>}
    </div>
  )
}

function ImagesInput({
  value,
  onChange,
  path,
}: {
  value: Photo[]
  onChange: (photos: Photo[]) => void
  path: string
}) {
  const folder = useContext(UploadFolderContext)
  const errors = useContext(ErrorsContext)
  const [progress, setProgress] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Uploads finish one after another; read the latest list, not a stale closure.
  const latest = useRef(value)
  useEffect(() => {
    latest.current = value
  }, [value])

  async function onFiles(files: File[]) {
    setError(null)
    for (const [i, file] of files.entries()) {
      setProgress(`Uploading ${i + 1} of ${files.length}…`)
      try {
        const photo = await uploadPhoto(folder, file)
        latest.current = [...latest.current, photo]
        onChange(latest.current)
      } catch (e) {
        setError(uploadErrorMessage(e))
        break
      }
    }
    setProgress(null)
  }

  const move = (from: number, to: number) => {
    const next = [...value]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    onChange(next)
  }

  return (
    <div className="mt-2 space-y-3">
      {value.map((photo, i) => (
        <div key={`${photo.src}-${i}`} className="flex flex-wrap gap-4 border border-ink-600 p-3">
          <Thumb src={photo.src} />
          <PhotoDetails
            photo={photo}
            onChange={(next) => onChange(value.map((p, j) => (j === i ? next : p)))}
          />
          <div className="flex w-full flex-wrap gap-4">
            <span className="text-xs text-bone-dim">#{i + 1}</span>
            <button type="button" className={buttonClass.quiet} disabled={i === 0} onClick={() => move(i, i - 1)}>
              ↑ Earlier
            </button>
            <button
              type="button"
              className={buttonClass.quiet}
              disabled={i === value.length - 1}
              onClick={() => move(i, i + 1)}
            >
              ↓ Later
            </button>
            <button type="button" className={buttonClass.quiet} onClick={() => onChange(value.filter((_, j) => j !== i))}>
              Remove
            </button>
          </div>
          {errors[`${path}.${i}.alt`] && (
            <p className="w-full text-xs text-blood-bright">{errors[`${path}.${i}.alt`]}</p>
          )}
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-4">
        <UploadButton label="Upload photos" accept="image/*" multiple onFiles={onFiles} busy={progress !== null} />
        <PasteLink onPhoto={(photo) => onChange([...value, photo])} />
        {progress && <p className="text-xs text-bone-dim">{progress}</p>}
      </div>
      {error && <p className="text-xs text-blood-bright">{error}</p>}
    </div>
  )
}

function FileInput({
  value,
  accept,
  onChange,
  onSize,
}: {
  value: string
  accept: string
  onChange: (url: string) => void
  onSize: (bytes: number) => void
}) {
  const folder = useContext(UploadFolderContext)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  return (
    <div className="mt-2 space-y-2">
      {value && (
        <p className="text-sm">
          <a href={value} target="_blank" rel="noopener noreferrer" className="text-gold-500 underline">
            {decodeURIComponent(value.split('/').pop() ?? value)}
          </a>
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <UploadButton
          label={value ? 'Replace file' : 'Upload file'}
          accept={accept}
          busy={busy}
          onFiles={async ([file]) => {
            setBusy(true)
            setError(null)
            try {
              const { url, size } = await uploadFile(folder, file)
              onChange(url)
              onSize(size)
            } catch (e) {
              setError(uploadErrorMessage(e))
            } finally {
              setBusy(false)
            }
          }}
        />
      </div>
      {error && <p className="text-xs text-blood-bright">{error}</p>}
    </div>
  )
}

// --- Repeating groups ---------------------------------------------------------

function ListInput({
  field,
  value,
  onChange,
  path,
}: {
  field: Extract<Field, { kind: 'list' }>
  value: Obj[]
  onChange: (items: Obj[]) => void
  path: string
}) {
  const [open, setOpen] = useState<number | null>(null)

  const update = (i: number, item: Obj) => onChange(value.map((v, j) => (j === i ? item : v)))
  const move = (from: number, to: number) => {
    const next = [...value]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    onChange(next)
    setOpen(to)
  }
  const errors = useContext(ErrorsContext)
  const hasError = (i: number) => Object.keys(errors).some((k) => k.startsWith(`${path}.${i}.`))

  return (
    <div className="mt-2 space-y-2">
      {value.map((item, i) => {
        const title = field.titleField ? String(item[field.titleField] ?? '') : ''
        const expanded = open === i || hasError(i)
        return (
          <div key={i} className="border border-ink-600">
            <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-2">
              <button
                type="button"
                onClick={() => setOpen(expanded ? null : i)}
                aria-expanded={expanded}
                className="flex-1 text-left text-sm font-semibold"
              >
                <span className="mr-2 text-bone-dim">{expanded ? '▾' : '▸'}</span>
                {title || <span className="text-bone-dim">New {field.itemLabel}</span>}
                {hasError(i) && <span className="ml-2 text-xs text-blood-bright">needs attention</span>}
              </button>
              <div className="flex gap-3">
                <button type="button" className={buttonClass.quiet} disabled={i === 0} onClick={() => move(i, i - 1)} aria-label="Move up">
                  ↑
                </button>
                <button
                  type="button"
                  className={buttonClass.quiet}
                  disabled={i === value.length - 1}
                  onClick={() => move(i, i + 1)}
                  aria-label="Move down"
                >
                  ↓
                </button>
                <button
                  type="button"
                  className={buttonClass.quiet}
                  onClick={() => {
                    onChange(value.filter((_, j) => j !== i))
                    setOpen(null)
                  }}
                >
                  Remove
                </button>
              </div>
            </div>
            {expanded && (
              <div className="border-t border-ink-600 p-4">
                <ObjectFields fields={field.fields} value={item} onChange={(next) => update(i, next)} path={`${path}.${i}`} />
              </div>
            )}
          </div>
        )
      })}
      <button
        type="button"
        className={buttonClass.secondary}
        onClick={() => {
          onChange([...value, structuredClone(field.empty)])
          setOpen(value.length)
        }}
      >
        + Add {field.itemLabel}
      </button>
    </div>
  )
}
