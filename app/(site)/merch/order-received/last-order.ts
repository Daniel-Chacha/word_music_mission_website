'use client'

/**
 * The checkout hands the WhatsApp link to the confirmation page through
 * sessionStorage: it holds the customer's details, so it stays out of the URL
 * (and out of server logs and browser history).
 */
const KEY = 'shop:last-order'

export type LastOrder = { reference: string; whatsappUrl: string }

export function rememberOrder(order: LastOrder): void {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(order))
  } catch {
    // Private browsing with storage off: the page falls back to a plain link.
  }
}

export function recallOrder(reference: string): LastOrder | null {
  try {
    const order = JSON.parse(window.sessionStorage.getItem(KEY) ?? 'null') as LastOrder | null
    return order?.reference === reference && order.whatsappUrl.startsWith('https://wa.me/') ? order : null
  } catch {
    return null
  }
}
