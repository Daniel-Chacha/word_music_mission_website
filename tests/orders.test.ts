import { describe, expect, it } from 'vitest'
import { orderReference, orderWhatsAppLink, orderWhatsAppMessage, type Customer } from '@/lib/orders'
import type { PricedOrder } from '@/content/types'

const order: PricedOrder = {
  lines: [
    {
      slug: 'tee',
      variantId: 'm',
      quantity: 2,
      name: 'Word Mission Tee',
      variantLabel: 'M',
      unitPriceCents: 150000,
      lineTotalCents: 300000,
    },
  ],
  totalCents: 300000,
  rejected: [],
}

const customer: Customer = {
  name: 'Amina',
  email: '',
  phone: '0712345678',
  location: 'Nakuru',
  notes: '',
}

describe('orderReference', () => {
  it('is WMT- plus time and a random suffix, upper case', () => {
    expect(orderReference(0, 0)).toBe('WMT-0-0000')
    expect(orderReference(1_760_000_000_000, 0.5)).toMatch(/^WMT-[0-9A-Z]+-[0-9A-Z]{4}$/)
  })
})

describe('orderWhatsAppMessage', () => {
  it('writes out the reference, lines, total and delivery details', () => {
    const message = orderWhatsAppMessage('WMT-1', order, customer)
    expect(message).toContain('*Order WMT-1*')
    expect(message).toContain('• 2 × Word Mission Tee (M) — KES 3,000')
    expect(message).toContain('*Items total: KES 3,000*')
    expect(message).toContain('Phone: 0712345678')
    expect(message).toContain('Deliver to: Nakuru')
    expect(message).toContain('delivery cost and how to pay')
  })

  it('leaves out an empty email and notes', () => {
    const message = orderWhatsAppMessage('WMT-1', order, customer)
    expect(message).not.toContain('Email:')
    expect(message).not.toContain('Notes:')
  })

  it('includes them when given', () => {
    const message = orderWhatsAppMessage('WMT-1', order, { ...customer, email: 'a@b.co', notes: 'Near the church' })
    expect(message).toContain('Email: a@b.co')
    expect(message).toContain('Notes: Near the church')
  })
})

describe('orderWhatsAppLink', () => {
  it('opens a chat with the team number and the order written out', () => {
    const link = orderWhatsAppLink('+254 700 000 000', 'WMT-1', order, customer)
    expect(link.startsWith('https://wa.me/254700000000?text=')).toBe(true)
    expect(decodeURIComponent(link.split('?text=')[1])).toBe(orderWhatsAppMessage('WMT-1', order, customer))
  })
})
