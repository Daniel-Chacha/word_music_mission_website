'use client'

import { Children, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { inView, motion, type Transition, type Variants } from 'motion/react'

/*
  Scroll reveals for the whole site.

  Every block watches ITSELF. It stays hidden until it is properly inside the
  viewport (its top has cleared the bottom ~12%), waits a beat, then slides
  up into place. So however tall a grid is, and on a phone where a grid is
  one long column, each card animates as the visitor reaches it rather than
  having finished off screen.

  Blocks that come into view together (a row of cards on desktop) are
  staggered in the order they arrived, so a row sweeps in left to right.

  Only content that starts BELOW the fold is ever hidden. Anything already on
  screen at first paint is left as the server rendered it: no blank page
  while JavaScript loads, nothing hidden without it, no delay to the largest
  paint.
*/

export type RevealKind = 'rise' | 'fade' | 'drawX' | 'drawY'

export const EASE_OUT: Transition['ease'] = [0.22, 1, 0.36, 1]

/** Pause between a block entering the viewport and starting to move. */
const BASE_DELAY = 0.15
/** Gap between blocks that entered the viewport at the same moment. */
const STAGGER = 0.12
/** Each further gap in a batch is this fraction of the one before. */
const STAGGER_DECAY = 0.85
/** Blocks entering within this many ms of each other count as one batch. */
const BATCH_WINDOW_MS = 160
/** The bottom band of the viewport a block must clear before it reveals. */
const TRIGGER_MARGIN = '0px 0px -12% 0px'

const HIDE: Transition = { duration: 0 }

const KINDS: Record<RevealKind, Variants> = {
  rise: { hidden: { opacity: 0, y: 64, transition: HIDE }, shown: { opacity: 1, y: 0 } },
  fade: { hidden: { opacity: 0, transition: HIDE }, shown: { opacity: 1 } },
  // Gold rules draw themselves rather than fading: "gold is a line".
  drawX: { hidden: { scaleX: 0, transition: HIDE }, shown: { scaleX: 1 } },
  drawY: { hidden: { scaleY: 0, transition: HIDE }, shown: { scaleY: 1 } },
}

const ORIGIN: Partial<Record<RevealKind, string>> = { drawX: 'left center', drawY: 'center top' }

/**
 * Delay for the n-th block of a batch. Each gap is a little shorter than the
 * last, so the reading order always shows but a big batch (landing mid-page
 * with two rows in view) never waits much more than STAGGER / (1 - DECAY).
 */
export function staggerAt(n: number): number {
  return (STAGGER * (1 - Math.pow(STAGGER_DECAY, n))) / (1 - STAGGER_DECAY)
}

let batchStartedAt = -Infinity
let batchSize = 0
let pending: { element: Element; resolve: (delay: number) => void }[] = []
let flushQueued = false

/**
 * Hands out stagger delays. Arrivals are gathered for a frame and sorted by
 * where they sit on screen (top to bottom, then left to right), so a row
 * sweeps in reading order whichever observer happened to fire first.
 */
function requestBatchDelay(element: Element, resolve: (delay: number) => void) {
  pending.push({ element, resolve })
  if (flushQueued) return
  flushQueued = true
  requestAnimationFrame(() => {
    flushQueued = false
    const now = performance.now()
    if (now - batchStartedAt > BATCH_WINDOW_MS) {
      batchStartedAt = now
      batchSize = 0
    }
    const arrivals = pending.map((p) => ({ ...p, box: p.element.getBoundingClientRect() }))
    pending = []
    arrivals.sort((a, b) =>
      Math.abs(a.box.top - b.box.top) > 8 ? a.box.top - b.box.top : a.box.left - b.box.left,
    )
    for (const { resolve } of arrivals) resolve(staggerAt(batchSize++))
  })
}

type RevealState = { animate: 'hidden' | 'shown' | undefined; batchDelay: number }

/**
 * `animate` is `undefined` while the element was on screen at mount (it stays
 * as the server rendered it), otherwise 'hidden' until it is well into view,
 * then 'shown' with a delay that staggers it among its batch.
 */
function useReveal(ref: React.RefObject<Element | null>, staggered: boolean): RevealState {
  const [armed, setArmed] = useState(false)
  const [batchDelay, setBatchDelay] = useState<number | null>(null)

  useLayoutEffect(() => {
    const top = ref.current?.getBoundingClientRect().top ?? 0
    // Measured before paint, so content hidden here is never seen hidden.
    if (top > window.innerHeight) setArmed(true)
  }, [ref])

  // Once armed, wait for the block to come well into view. The delay is
  // taken at that moment, so it reflects which blocks arrived alongside it.
  useEffect(() => {
    const element = ref.current
    if (!armed || !element) return
    const stop = inView(
      element,
      () => {
        stop()
        if (staggered) requestBatchDelay(element, setBatchDelay)
        else setBatchDelay(0)
      },
      { margin: TRIGGER_MARGIN },
    )
    return stop
  }, [armed, ref, staggered])

  if (!armed) return { animate: undefined, batchDelay: 0 }
  return { animate: batchDelay === null ? 'hidden' : 'shown', batchDelay: batchDelay ?? 0 }
}

type Tag = 'div' | 'span' | 'p' | 'h2' | 'h3' | 'figure' | 'li' | 'ul' | 'section' | 'article'

/** Reveals one block as it scrolls into view. */
export function Reveal({
  kind = 'rise',
  as = 'div',
  delay = 0,
  duration,
  className,
  style,
  children,
}: {
  kind?: RevealKind
  as?: Tag
  /** Added to the standard pause, e.g. to follow a sibling. */
  delay?: number
  duration?: number
  className?: string
  style?: React.CSSProperties
  children?: React.ReactNode
}) {
  const ref = useRef<HTMLElement>(null)
  const draw = kind === 'drawX' || kind === 'drawY'
  // Line draws keep their own timing and do not take a place in the queue.
  const { animate, batchDelay } = useReveal(ref, !draw)
  const Component = motion[as] as typeof motion.div

  return (
    <Component
      ref={ref as React.RefObject<HTMLDivElement>}
      initial={false}
      animate={animate}
      variants={KINDS[kind]}
      transition={{
        duration: duration ?? (draw ? 1.1 : 0.9),
        delay: BASE_DELAY + batchDelay + delay,
        ease: EASE_OUT,
      }}
      className={className}
      style={{ transformOrigin: ORIGIN[kind], ...style }}
    >
      {children}
    </Component>
  )
}

/**
 * Reveals each child on its own as it scrolls into view, for grids and lists.
 * Each child is wrapped in a block that becomes the grid item, so pass
 * `itemClassName` for anything the item itself needs (a column span, say).
 */
export function RevealGroup({
  as = 'div',
  className,
  itemClassName,
  children,
}: {
  as?: 'div' | 'ul'
  className?: string
  itemClassName?: string
  children: React.ReactNode
}) {
  const Component = as
  return (
    <Component className={className}>
      {Children.toArray(children).map((child, i) => (
        <Reveal key={i} as={as === 'ul' ? 'li' : 'div'} className={itemClassName}>
          {child}
        </Reveal>
      ))}
    </Component>
  )
}
