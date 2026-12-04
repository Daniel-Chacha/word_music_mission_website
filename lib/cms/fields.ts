/**
 * Form field descriptors for the dashboard editor. They are plain data (no
 * functions) so a Server Component can hand them to the client editor.
 */

interface Base {
  name: string
  label: string
  help?: string
  required?: boolean
}

export type Field = Base &
  (
    | {
        kind:
          | 'text'
          | 'textarea'
          | 'markdown'
          | 'paragraphs'
          | 'lines'
          | 'date'
          | 'week'
          | 'number'
          | 'money'
          | 'checkbox'
          | 'youtube'
          | 'slug'
          | 'email'
          | 'url'
      }
    | { kind: 'select'; options: { value: string; label: string }[] }
    | { kind: 'image'; decorative?: boolean }
    | { kind: 'images' }
    | { kind: 'file'; accept: string }
    | {
        kind: 'list'
        fields: Field[]
        itemLabel: string
        /** Field shown as each item's heading when collapsed. */
        titleField?: string
        empty: Record<string, unknown>
      }
    | { kind: 'group'; fields: Field[] }
  )

export function options(labels: Record<string, string>): { value: string; label: string }[] {
  return Object.entries(labels).map(([value, label]) => ({ value, label }))
}

/** Turns a title into a URL slug: "Kabete High Mission!" → "kabete-high-mission". */
export function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '')
}

/**
 * Accepts any YouTube link people paste — watch, youtu.be, shorts, embed,
 * live — or a bare video ID, and returns the 11-character ID.
 */
export function youtubeId(input: string): string | null {
  const value = input.trim()
  if (/^[\w-]{11}$/.test(value)) return value

  let parsed: URL
  try {
    parsed = new URL(value.startsWith('http') ? value : `https://${value}`)
  } catch {
    return null
  }

  const host = parsed.hostname.replace(/^(www\.|m\.|music\.)/, '')
  let id: string | null = null

  if (host === 'youtu.be') {
    id = parsed.pathname.split('/')[1] ?? null
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    id = parsed.searchParams.get('v')
    if (!id) {
      const [, kind, rest] = parsed.pathname.split('/')
      if (['shorts', 'embed', 'live', 'v'].includes(kind)) id = rest ?? null
    }
  }

  return id && /^[\w-]{11}$/.test(id) ? id : null
}

type Obj = Record<string, unknown>

/**
 * Fills blank "web address" style fields from their item's title, the same
 * way at every level: an entry's slug from its title, a product variant's
 * code from its label. Run before validation, on the client and the server.
 */
export function fillSlugs(fields: Field[], value: Obj, titleField?: string): Obj {
  const out: Obj = { ...value }
  const source = titleField ?? fields.find((f) => f.kind === 'text')?.name

  for (const field of fields) {
    const current = out[field.name]
    if (field.kind === 'slug') {
      const typed = typeof current === 'string' ? current.trim() : ''
      out[field.name] = typed ? slugify(typed) : source ? slugify(String(out[source] ?? '')) : ''
    } else if (field.kind === 'list' && Array.isArray(current)) {
      out[field.name] = current.map((item) => fillSlugs(field.fields, item as Obj, field.titleField))
    } else if (field.kind === 'group' && current && typeof current === 'object') {
      out[field.name] = fillSlugs(field.fields, current as Obj)
    }
  }
  return out
}

/** Validation messages keyed by dotted path: "variants.0.label". */
export type FieldErrors = Record<string, string>

export function issuesToErrors(issues: { path: PropertyKey[]; message: string }[]): FieldErrors {
  const errors: FieldErrors = {}
  for (const issue of issues) {
    const key = issue.path.map(String).join('.') || '_form'
    errors[key] ??= issue.message
  }
  return errors
}
