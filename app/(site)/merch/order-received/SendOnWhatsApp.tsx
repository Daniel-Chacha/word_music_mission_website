'use client'

import { useSyncExternalStore } from 'react'
import { recallOrder } from './last-order'

const noop = () => () => {}

/**
 * The order is written out in the link from checkout. If that is gone (a
 * different tab, storage off), `fallbackUrl` still opens a chat that quotes
 * the reference, which the team can look up in the dashboard.
 */
export function SendOnWhatsApp({ reference, fallbackUrl }: { reference: string; fallbackUrl: string }) {
  const href = useSyncExternalStore(
    noop,
    () => recallOrder(reference)?.whatsappUrl ?? fallbackUrl,
    () => fallbackUrl,
  )

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex w-full items-center justify-center bg-gold-500 px-7 py-4 text-sm font-semibold uppercase tracking-[0.12em] text-ink-900 transition-colors hover:bg-gold-300"
    >
      Send order on WhatsApp
    </a>
  )
}
