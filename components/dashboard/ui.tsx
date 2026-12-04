import Link from 'next/link'

/** Shared look for dashboard controls: denser than the public site, same tokens. */
export const inputClass =
  'field mt-1.5 w-full border border-ink-600 px-3 py-2 text-[0.95rem] text-bone placeholder:text-bone-dim/70 focus:border-gold-500 focus:outline-none disabled:opacity-60'

export const labelClass = 'block text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-gold-500'

export const buttonClass = {
  primary:
    'inline-flex items-center justify-center gap-2 bg-gold-500 px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-ink-900 transition-colors hover:bg-gold-300 disabled:cursor-not-allowed disabled:opacity-60',
  secondary:
    'inline-flex items-center justify-center gap-2 border border-gold-700 px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-bone transition-colors hover:border-gold-500 hover:text-gold-300 disabled:cursor-not-allowed disabled:opacity-60',
  danger:
    'inline-flex items-center justify-center gap-2 border border-danger-border px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-blood-bright transition-colors hover:bg-blood hover:text-white disabled:cursor-not-allowed disabled:opacity-60',
  quiet:
    'inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.12em] text-bone-dim transition-colors hover:text-gold-300 disabled:opacity-40',
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: React.ReactNode
  title: string
  description?: React.ReactNode
  actions?: React.ReactNode
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-6 border-b border-ink-600 pb-6">
      <div className="max-w-2xl">
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.01em]">{title}</h1>
        {description && <p className="mt-2 text-sm text-bone-dim">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  )
}

export function Panel({
  title,
  children,
  className = '',
  actions,
}: {
  title?: string
  children: React.ReactNode
  className?: string
  actions?: React.ReactNode
}) {
  return (
    <section className={`surface-panel border border-ink-600 p-5 ${className}`}>
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {title && <h2 className="text-sm font-bold uppercase tracking-[0.14em]">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  )
}

const PILL_TONES = {
  neutral: 'border-ink-600 text-bone-dim',
  good: 'border-[#3f8f5a] text-[#5fbf7f]',
  warn: 'border-gold-700 text-gold-300',
  bad: 'border-danger-border text-blood-bright',
}

export function Pill({
  tone = 'neutral',
  children,
}: {
  tone?: keyof typeof PILL_TONES
  children: React.ReactNode
}) {
  return (
    <span
      className={`inline-block whitespace-nowrap border px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-[0.14em] ${PILL_TONES[tone]}`}
    >
      {children}
    </span>
  )
}

export function EmptyState({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="border border-dashed border-ink-600 px-6 py-12 text-center text-sm text-bone-dim">
      <p>{children}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function Notice({
  tone = 'info',
  children,
}: {
  tone?: 'info' | 'error' | 'success'
  children: React.ReactNode
}) {
  const tones = {
    info: 'border-gold-700 text-bone',
    error: 'border-danger-border text-blood-bright',
    success: 'border-[#3f8f5a] text-[#5fbf7f]',
  }
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`border-l-2 px-4 py-3 text-sm ${tones[tone]}`}>
      {children}
    </div>
  )
}

export function TextLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="text-gold-500 underline-offset-4 hover:text-gold-300 hover:underline">
      {children}
    </Link>
  )
}

export function StatTile({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="surface-panel border border-ink-600 p-5">
      <p className={labelClass}>{label}</p>
      <p className="mt-2 text-3xl font-black tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-bone-dim">{hint}</p>}
    </div>
  )
}

/** "3 Dec 2026" from a Date or ISO string. Dashboard dates are compact. */
export function shortDate(value: Date | string): string {
  const date = typeof value === 'string' ? new Date(value.length === 10 ? `${value}T00:00:00Z` : value) : value
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Nairobi' })
}
