'use client'

import { Children, useLayoutEffect, useRef, useState } from 'react'
import { motion, useInView, type Transition, type Variants } from 'motion/react'

/*
  Scroll reveals for the whole site.

  Only content that starts BELOW the fold is ever hidden. Anything already on
  screen at first paint is left alone, so the server HTML is what visitors see
  first: no blank page while JavaScript loads, nothing hidden without it, and
  no delay to the largest paint. A block below the fold is hidden before the
  visitor can scroll to it, then revealed once as it comes into view.
*/

export type RevealKind = 'rise' | 'fade' | 'drawX' | 'drawY'

export const EASE_OUT: Transition['ease'] = [0.22, 1, 0.36, 1]

const HIDE: Transition = { duration: 0 }

const KINDS: Record<RevealKind, Variants> = {
  rise: { hidden: { opacity: 0, y: 28, transition: HIDE }, shown: { opacity: 1, y: 0 } },
  fade: { hidden: { opacity: 0, transition: HIDE }, shown: { opacity: 1 } },
  // Gold rules draw themselves rather than fading: "gold is a line".
  drawX: { hidden: { scaleX: 0, transition: HIDE }, shown: { scaleX: 1 } },
  drawY: { hidden: { scaleY: 0, transition: HIDE }, shown: { scaleY: 1 } },
}

const ORIGIN: Partial<Record<RevealKind, string>> = { drawX: 'left center', drawY: 'center top' }

type RevealState = 'hidden' | 'shown' | undefined

/**
 * `undefined` while the element was on screen at mount (it stays as the server
 * rendered it), otherwise 'hidden' until it scrolls into view, then 'shown'.
 */
function useReveal(ref: React.RefObject<Element | null>, amount: number): RevealState {
  const [armed, setArmed] = useState(false)
  const inView = useInView(ref, { once: true, amount })

  useLayoutEffect(() => {
    const top = ref.current?.getBoundingClientRect().top ?? 0
    // Measured before paint, so content hidden here is never seen hidden.
    if (top > window.innerHeight) setArmed(true)
  }, [ref])

  if (!armed) return undefined
  return inView ? 'shown' : 'hidden'
}

type Tag = 'div' | 'span' | 'p' | 'figure' | 'li' | 'ul' | 'section' | 'article'

/** Reveals one block as it scrolls into view. */
export function Reveal({
  kind = 'rise',
  as = 'div',
  delay = 0,
  duration,
  amount = 0.25,
  className,
  style,
  children,
}: {
  kind?: RevealKind
  as?: Tag
  delay?: number
  duration?: number
  amount?: number
  className?: string
  style?: React.CSSProperties
  children?: React.ReactNode
}) {
  const ref = useRef<HTMLElement>(null)
  const state = useReveal(ref, amount)
  const Component = motion[as] as typeof motion.div
  const draw = kind === 'drawX' || kind === 'drawY'

  return (
    <Component
      ref={ref as React.RefObject<HTMLDivElement>}
      initial={false}
      animate={state}
      variants={KINDS[kind]}
      transition={{ duration: duration ?? (draw ? 1.1 : 0.8), delay, ease: EASE_OUT }}
      className={className}
      style={{ transformOrigin: ORIGIN[kind], ...style }}
    >
      {children}
    </Component>
  )
}

/**
 * Reveals its children one after another, for grids and lists. Each child is
 * wrapped in a block that becomes the grid item, so pass `itemClassName` for
 * anything the item itself needs (a column span, say).
 */
export function RevealGroup({
  as = 'div',
  stagger = 0.09,
  amount = 0.15,
  className,
  itemClassName,
  children,
}: {
  as?: 'div' | 'ul'
  stagger?: number
  amount?: number
  className?: string
  itemClassName?: string
  children: React.ReactNode
}) {
  const ref = useRef<HTMLElement>(null)
  const state = useReveal(ref, amount)
  const Component = motion[as] as typeof motion.div
  const Item = (as === 'ul' ? motion.li : motion.div) as typeof motion.div

  return (
    <Component
      ref={ref as React.RefObject<HTMLDivElement>}
      initial={false}
      animate={state}
      variants={{
        hidden: { transition: { staggerChildren: 0 } },
        shown: { transition: { staggerChildren: stagger } },
      }}
      className={className}
    >
      {Children.toArray(children).map((child, i) => (
        <Item
          key={i}
          variants={KINDS.rise}
          transition={{ duration: 0.75, ease: EASE_OUT }}
          className={itemClassName}
        >
          {child}
        </Item>
      ))}
    </Component>
  )
}
