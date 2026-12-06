import { NextResponse } from 'next/server'
import { getCollection, getSite } from '@/lib/data'
import { getDb, isDatabaseConfigured, schema } from '@/lib/db'
import type { CartLine } from '@/content/types'
import { MAX_LINES, priceOrder } from '@/lib/pricing'
import { isValidEmail, isValidName } from '@/lib/emails'
import { orderReference, orderWhatsAppLink, type Customer } from '@/lib/orders'
import { whatsappLink } from '@/lib/whatsapp'

const MAX_FIELD = 500

function text(value: unknown, max = MAX_FIELD): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

function parseCustomer(value: unknown): Customer | null {
  if (typeof value !== 'object' || value === null) return null
  const c = value as Record<string, unknown>
  const customer: Customer = {
    name: text(c.name),
    email: text(c.email),
    phone: text(c.phone),
    location: text(c.location),
    notes: text(c.notes, 2000),
  }
  const complete =
    isValidName(customer.name) &&
    customer.phone &&
    customer.location &&
    (customer.email === '' || isValidEmail(customer.email))
  return complete ? customer : null
}

/**
 * Checks and prices an order, saves it for the dashboard, and returns a
 * WhatsApp link with the order written out. The customer sends that message
 * to the team, and the conversation about delivery and payment carries on
 * there. No email is sent.
 */
export async function POST(request: Request) {
  const site = await getSite()

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }

  const { items, customer: rawCustomer, website } = (body ?? {}) as {
    items?: CartLine[]
    customer?: unknown
    website?: unknown
  }

  // Honeypot: a hidden field people never see but form-filling bots do.
  // Pretend it worked so the bot has nothing to learn from.
  if (typeof website === 'string' && website !== '') {
    const reference = orderReference()
    return NextResponse.json({
      reference,
      whatsappUrl: whatsappLink(site.contact.whatsapp, `Hello! About my order ${reference}`),
      rejected: [],
    })
  }

  if (!Array.isArray(items) || items.length === 0) {
    return NextResponse.json({ error: 'Your cart is empty.' }, { status: 400 })
  }
  if (items.length > MAX_LINES) {
    return NextResponse.json({ error: 'Your cart has too many items.' }, { status: 400 })
  }

  const customer = parseCustomer(rawCustomer)
  if (!customer) {
    return NextResponse.json(
      { error: 'Please fill in your name (letters only), phone and delivery location, and check your email if you gave one.' },
      { status: 400 },
    )
  }

  // Authoritative pricing. Anything the client claimed about money is discarded.
  const order = priceOrder(items, await getCollection('products'))
  if (order.lines.length === 0) {
    return NextResponse.json(
      { error: 'None of the items in your cart are available.' },
      { status: 400 },
    )
  }

  const reference = orderReference()

  // Saved first, so the team sees the order in the dashboard even if the
  // customer never presses send in WhatsApp.
  if (isDatabaseConfigured()) {
    try {
      await getDb().insert(schema.shopOrder).values({
        reference,
        customer,
        lines: order.lines,
        totalCents: order.totalCents,
      })
    } catch (cause) {
      console.error(`Recording order ${reference} failed`, cause)
      // Without a database record the WhatsApp message is the only copy,
      // which is still a complete order; carry on.
    }
  }

  return NextResponse.json({
    reference,
    whatsappUrl: orderWhatsAppLink(site.contact.whatsapp, reference, order, customer),
    rejected: order.rejected,
  })
}
