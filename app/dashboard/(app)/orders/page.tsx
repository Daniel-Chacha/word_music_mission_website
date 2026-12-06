import type { Metadata } from 'next'
import Link from 'next/link'
import { desc, eq } from 'drizzle-orm'
import { getDb, schema } from '@/lib/db'
import { ORDER_STATUSES, type OrderStatus } from '@/lib/db/schema'
import { requirePermission } from '@/lib/session'
import { formatKes } from '@/lib/format'
import type { Customer } from '@/lib/orders'
import { whatsappLink } from '@/lib/whatsapp'
import type { PricedLine } from '@/content/types'
import { updateOrder } from '@/app/dashboard/actions/orders'
import { buttonClass, EmptyState, inputClass, labelClass, PageHeader, Pill, shortDate } from '@/components/dashboard/ui'

export const metadata: Metadata = { title: 'Orders' }

const STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'New',
  confirmed: 'Confirmed',
  paid: 'Paid',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

const STATUS_TONES: Record<OrderStatus, 'neutral' | 'good' | 'warn' | 'bad'> = {
  new: 'warn',
  confirmed: 'neutral',
  paid: 'good',
  delivered: 'good',
  cancelled: 'bad',
}

export default async function OrdersPage(props: PageProps<'/dashboard/orders'>) {
  await requirePermission('shop')
  const { status } = await props.searchParams
  const filter = ORDER_STATUSES.includes(status as OrderStatus) ? (status as OrderStatus) : null

  const orders = await getDb()
    .select()
    .from(schema.shopOrder)
    .where(filter ? eq(schema.shopOrder.status, filter) : undefined)
    .orderBy(desc(schema.shopOrder.createdAt))
    .limit(200)

  return (
    <>
      <PageHeader
        eyebrow="Shop"
        title="Orders"
        description="Every order placed on the site. Customers pay and receive delivery by arrangement; record progress here."
      />

      <nav aria-label="Filter orders" className="mt-6 flex flex-wrap gap-2 text-xs">
        <FilterLink href="/dashboard/orders" active={!filter}>
          All
        </FilterLink>
        {ORDER_STATUSES.map((s) => (
          <FilterLink key={s} href={`/dashboard/orders?status=${s}`} active={filter === s}>
            {STATUS_LABELS[s]}
          </FilterLink>
        ))}
      </nav>

      <div className="mt-6 space-y-4">
        {orders.length === 0 ? (
          <EmptyState>No orders{filter ? ` marked ${STATUS_LABELS[filter].toLowerCase()}` : ' yet'}.</EmptyState>
        ) : (
          orders.map((order) => {
            const customer = order.customer as Customer
            const lines = order.lines as PricedLine[]
            return (
              <details key={order.reference} className="surface-panel group border border-ink-600">
                <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-6 gap-y-1 px-4 py-3">
                  <span className="font-mono text-sm">{order.reference}</span>
                  <span className="min-w-0 flex-1 truncate font-semibold">{customer.name}</span>
                  <span className="tabular-nums">{formatKes(order.totalCents)}</span>
                  <Pill tone={STATUS_TONES[order.status]}>{STATUS_LABELS[order.status]}</Pill>
                  <span className="w-28 text-right text-xs text-bone-dim">{shortDate(order.createdAt)}</span>
                </summary>
                <div className="grid gap-6 border-t border-ink-600 p-4 md:grid-cols-2">
                  <div className="space-y-4 text-sm">
                    <div>
                      <p className={labelClass}>Customer</p>
                      <p className="mt-1">{customer.name}</p>
                      <p className="flex flex-wrap gap-x-2">
                        <a href={`tel:${customer.phone}`} className="text-gold-500 hover:underline">
                          {customer.phone}
                        </a>
                        <span aria-hidden="true">·</span>
                        <a
                          href={whatsappLink(customer.phone, `Hello ${customer.name}, about your order ${order.reference}: `)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-gold-500 hover:underline"
                        >
                          WhatsApp
                        </a>
                        {customer.email && (
                          <>
                            <span aria-hidden="true">·</span>
                            <a href={`mailto:${customer.email}`} className="text-gold-500 hover:underline">
                              {customer.email}
                            </a>
                          </>
                        )}
                      </p>
                      <p className="text-bone-dim">{customer.location}</p>
                      {customer.notes && <p className="mt-2 whitespace-pre-line text-bone-dim">“{customer.notes}”</p>}
                    </div>
                    <div>
                      <p className={labelClass}>Items</p>
                      <ul className="mt-1 space-y-1">
                        {lines.map((line) => (
                          <li key={`${line.slug}-${line.variantId}`} className="flex justify-between gap-4">
                            <span>
                              {line.quantity} × {line.name} <span className="text-bone-dim">({line.variantLabel})</span>
                            </span>
                            <span className="tabular-nums">{formatKes(line.lineTotalCents)}</span>
                          </li>
                        ))}
                        <li className="flex justify-between gap-4 border-t border-ink-600 pt-1 font-semibold">
                          <span>Items total (agree delivery with the customer)</span>
                          <span className="tabular-nums">{formatKes(order.totalCents)}</span>
                        </li>
                      </ul>
                    </div>
                  </div>
                  <form action={updateOrder} className="space-y-4">
                    <input type="hidden" name="reference" value={order.reference} />
                    <div>
                      <label htmlFor={`status-${order.reference}`} className={labelClass}>
                        Status
                      </label>
                      <select
                        id={`status-${order.reference}`}
                        name="status"
                        defaultValue={order.status}
                        className={`${inputClass} max-w-xs`}
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {STATUS_LABELS[s]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor={`notes-${order.reference}`} className={labelClass}>
                        Team notes
                      </label>
                      <textarea
                        id={`notes-${order.reference}`}
                        name="notes"
                        rows={3}
                        defaultValue={order.notes}
                        placeholder="e.g. Paid via M-Pesa QJK7…, sent with G4S on 4 Dec"
                        className={inputClass}
                      />
                    </div>
                    <button type="submit" className={buttonClass.primary}>
                      Update order
                    </button>
                  </form>
                </div>
              </details>
            )
          })
        )}
      </div>
    </>
  )
}

function FilterLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={`border px-3 py-1 font-semibold uppercase tracking-[0.12em] ${
        active ? 'border-gold-500 text-gold-300' : 'border-ink-600 text-bone-dim hover:text-gold-300'
      }`}
    >
      {children}
    </Link>
  )
}
