import type { CartLine, PricedLine, PricedOrder, Product } from '@/content/types'

/** Flat nationwide delivery. TODO: confirm the real figure with the ministry. */
export const SHIPPING_CENTS = 30000

const MAX_QUANTITY_PER_LINE = 20

/** More distinct lines than the whole catalogue could ever need. */
export const MAX_LINES = 50

function clampQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) return 1
  return Math.min(Math.max(Math.floor(quantity), 1), MAX_QUANTITY_PER_LINE)
}

/**
 * Re-prices a cart from the catalog.
 *
 * Only slug, variantId and quantity are read from each line, so any price a
 * client invents is discarded rather than trusted. This function is the sole
 * authority on what an order costs. `products` is the live catalogue
 * (lib/data getCollection('products')).
 */
export function priceOrder(lines: CartLine[], products: Product[]): PricedOrder {
  const priced: PricedLine[] = []
  const rejected: CartLine[] = []

  // Merge repeats of the same item first, so the per-line cap cannot be
  // dodged by sending one item as many separate lines.
  const merged = new Map<string, CartLine>()
  for (const line of lines.slice(0, MAX_LINES)) {
    const key = `${line.slug}\u0000${line.variantId}`
    const quantity = clampQuantity(line.quantity)
    const existing = merged.get(key)
    if (existing) existing.quantity += quantity
    else merged.set(key, { slug: line.slug, variantId: line.variantId, quantity })
  }

  for (const line of merged.values()) {
    const product = products.find((p) => p.slug === line.slug)
    const variant = product?.variants.find((v) => v.id === line.variantId)

    if (!product || !variant || !variant.inStock) {
      rejected.push({
        slug: line.slug,
        variantId: line.variantId,
        quantity: line.quantity,
      })
      continue
    }

    const quantity = clampQuantity(line.quantity)
    priced.push({
      slug: product.slug,
      variantId: variant.id,
      quantity,
      name: product.name,
      variantLabel: variant.label,
      unitPriceCents: variant.priceCents,
      lineTotalCents: variant.priceCents * quantity,
    })
  }

  const subtotalCents = priced.reduce((sum, l) => sum + l.lineTotalCents, 0)
  const shippingCents = priced.length > 0 ? SHIPPING_CENTS : 0

  return {
    lines: priced,
    subtotalCents,
    shippingCents,
    totalCents: subtotalCents + shippingCents,
    rejected,
  }
}
