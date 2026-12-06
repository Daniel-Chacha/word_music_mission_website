import type { PricedOrder } from '@/content/types'
import { formatKes } from './format'
import { whatsappLink } from './whatsapp'

export interface Customer {
  name: string
  /** Optional: the conversation happens on WhatsApp. */
  email: string
  phone: string
  location: string
  notes?: string
}

export function orderReference(now = Date.now(), random = Math.random()): string {
  const suffix = Math.floor(random * 36 ** 4)
    .toString(36)
    .padStart(4, '0')
  return `WMT-${now.toString(36)}-${suffix}`.toUpperCase()
}

/**
 * The message the customer sends the team on WhatsApp. Built on the server
 * from the priced order, and the same order is saved for the dashboard, so the
 * team can check the reference there if a message has been edited.
 */
export function orderWhatsAppMessage(reference: string, order: PricedOrder, customer: Customer): string {
  return [
    'Hello! I would like to place an order.',
    '',
    `*Order ${reference}*`,
    ...order.lines.map((l) => `• ${l.quantity} × ${l.name} (${l.variantLabel}) — ${formatKes(l.lineTotalCents)}`),
    `*Items total: ${formatKes(order.totalCents)}*`,
    '',
    `Name: ${customer.name}`,
    `Phone: ${customer.phone}`,
    ...(customer.email ? [`Email: ${customer.email}`] : []),
    `Deliver to: ${customer.location}`,
    ...(customer.notes ? [`Notes: ${customer.notes}`] : []),
    '',
    'Please let me know the delivery cost and how to pay.',
  ].join('\n')
}

export function orderWhatsAppLink(
  teamWhatsApp: string,
  reference: string,
  order: PricedOrder,
  customer: Customer,
): string {
  return whatsappLink(teamWhatsApp, orderWhatsAppMessage(reference, order, customer))
}
