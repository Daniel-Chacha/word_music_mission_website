'use client'

import { useState } from 'react'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { useRouter } from 'next/navigation'
import type { Product } from '@/content/types'
import { formatKes } from '@/lib/format'
import { useCart } from '@/lib/cart-store'

export function AddToCart({ product }: { product: Product }) {
  const inStock = product.variants.filter((v) => v.inStock)
  const [variantId, setVariantId] = useState(inStock[0]?.id ?? '')
  const [added, setAdded] = useState(false)
  const { add } = useCart()
  const router = useRouter()

  const variant = product.variants.find((v) => v.id === variantId)

  if (inStock.length === 0) {
    return <p className="mt-8 text-bone-dim">Out of stock. Check back soon.</p>
  }

  return (
    <div>
      {/* The price rolls up when a different option changes it. */}
      <p className="mt-8 overflow-hidden text-3xl font-black text-gold-500">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={variant?.priceCents ?? 0}
            initial={{ y: '100%', opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '-100%', opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="inline-block"
          >
            {formatKes(variant?.priceCents ?? 0)}
          </motion.span>
        </AnimatePresence>
      </p>

      {product.variants.length > 1 && (
        <fieldset className="mt-8">
          <legend className="eyebrow">Choose an option</legend>
          <LayoutGroup id={`variants-${product.slug}`}>
          <div className="mt-4 flex flex-wrap gap-3">
            {product.variants.map((v) => (
              <label
                key={v.id}
                className={`relative isolate cursor-pointer border px-5 py-2.5 text-sm font-semibold uppercase tracking-[0.12em] transition-colors ${
                  variantId === v.id
                    ? 'border-gold-500 text-ink-900'
                    : 'border-rule-strong text-bone-dim hover:border-gold-500'
                } ${v.inStock ? '' : 'cursor-not-allowed opacity-40'}`}
              >
                <input
                  type="radio"
                  name="variant"
                  value={v.id}
                  checked={variantId === v.id}
                  disabled={!v.inStock}
                  onChange={() => {
                    setVariantId(v.id)
                    setAdded(false)
                  }}
                  className="sr-only"
                />
                {variantId === v.id && (
                  <motion.span
                    layoutId="variant-fill"
                    aria-hidden="true"
                    transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                    className="absolute inset-0 -z-10 bg-gold-500"
                  />
                )}
                {v.label}
              </label>
            ))}
          </div>
          </LayoutGroup>
        </fieldset>
      )}

      <div className="mt-10 flex flex-wrap gap-4">
        <button
          type="button"
          onClick={() => {
            add({ slug: product.slug, variantId, quantity: 1 })
            setAdded(true)
          }}
          className="bg-gold-500 px-7 py-3.5 text-sm font-semibold uppercase tracking-[0.12em] text-ink-900 transition-colors hover:bg-gold-300"
        >
          Add to cart
        </button>
        <button
          type="button"
          onClick={() => {
            add({ slug: product.slug, variantId, quantity: 1 })
            router.push('/merch/cart')
          }}
          className="border border-gold-700 px-7 py-3.5 text-sm font-semibold uppercase tracking-[0.12em] text-bone transition-colors hover:border-gold-500"
        >
          Buy now
        </button>
      </div>
      <p aria-live="polite" className="mt-4 min-h-[1.5em] text-sm text-gold-300">
        <AnimatePresence>
          {added && (
            <motion.span
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="inline-block"
            >
              Added to your cart.
            </motion.span>
          )}
        </AnimatePresence>
      </p>
    </div>
  )
}
