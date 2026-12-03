'use client'

import Image from 'next/image'
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from 'react'
import type { Photo } from '@/content/types'
import {
  type Direction,
  LEAF_MS,
  directionTo,
  leafCount,
  leafDelay,
  riffleMs,
  wrapIndex,
} from '@/lib/carousel'
import { Container } from '@/components/layout/Container'
import styles from './HeroCarousel.module.css'

const AUTOPLAY_MS = 7000
// A horizontal drag at least this long on a touch screen turns the page.
const SWIPE_PX = 48
// Photos narrower than this are stretched to pixelation filling a
// laptop-width hero, so from lg up they are shown in greyscale.
const MIN_FULL_BLEED_WIDTH = 1280

const reducedMotionQuery = '(prefers-reduced-motion: reduce)'

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(reducedMotionQuery)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

/** The stage as measured at the start of a move, so leaves are whole pixels. */
interface Riffle {
  leaves: number
  leafPx: number
  stageW: number
}

const pad = (n: number) => String(n).padStart(2, '0')

/**
 * Full-bleed hero that leafs through photos like the fore-edge of a Bible.
 *
 * Moving on splits the photo into vertical leaves that turn away from the
 * right edge first; each one shows its gilded edge as it goes edge-on.
 * Moving back lays the leaves down again from the left. Photos are picked
 * from thumb-index tabs on the right edge (bottom edge on phones), and a
 * ribbon bookmark hanging from the top measures the time to the next page.
 *
 * `children` is the overlaid copy. Each direct child is inscribed in turn
 * after a move, so pass the lines as siblings rather than one wrapper.
 */
export function HeroCarousel({
  slides,
  label,
  children,
}: {
  slides: Photo[]
  label: string
  children: React.ReactNode
}) {
  const rootRef = useRef<HTMLElement>(null)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const settleTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const swipeStart = useRef<{ x: number; y: number } | null>(null)

  const [current, setCurrent] = useState(0)
  const [previous, setPrevious] = useState<number | null>(null)
  const [direction, setDirection] = useState<Direction | null>(null)
  const [riffle, setRiffle] = useState<Riffle | null>(null)
  // The copy is only animated after the first move, so the initial headline
  // paints immediately instead of waiting on a reveal.
  const [hasMoved, setHasMoved] = useState(false)
  const [userPaused, setUserPaused] = useState<boolean | null>(null)

  // Server snapshot is `true` so nothing autoplays before hydration.
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(reducedMotionQuery).matches,
    () => true,
  )
  const paused = userPaused ?? reducedMotion
  const count = slides.length

  function goTo(target: number, dir: Direction) {
    if (direction || count < 2 || target === current) return

    // Reduced motion: swap the photo, no leaves and no inscribing.
    if (reducedMotion) {
      setCurrent(target)
      return
    }

    const stageW = rootRef.current?.getBoundingClientRect().width || window.innerWidth
    const leaves = leafCount(stageW)
    setRiffle({ leaves, leafPx: stageW / leaves, stageW })
    setPrevious(current)
    setCurrent(target)
    setDirection(dir)
    setHasMoved(true)

    clearTimeout(settleTimer.current)
    settleTimer.current = setTimeout(() => {
      setDirection(null)
      setPrevious(null)
    }, riffleMs(leaves) + 100)
  }

  const step = (by: 1 | -1) => goTo(wrapIndex(current + by, count), by === 1 ? 'next' : 'prev')

  const advance = useEffectEvent(() => step(1))

  useEffect(() => {
    if (paused || count < 2) return
    const timer = setTimeout(advance, AUTOPLAY_MS)
    return () => clearTimeout(timer)
  }, [current, paused, count])

  useEffect(() => () => clearTimeout(settleTimer.current), [])

  function onIndexKey(event: React.KeyboardEvent) {
    const by =
      event.key === 'ArrowRight' || event.key === 'ArrowDown'
        ? 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
          ? -1
          : 0
    if (!by || direction) return
    event.preventDefault()
    const target = wrapIndex(current + by, count)
    step(by)
    tabRefs.current[target]?.focus()
  }

  function onPointerDown(event: React.PointerEvent) {
    swipeStart.current =
      event.pointerType === 'mouse' ? null : { x: event.clientX, y: event.clientY }
  }

  function onPointerUp(event: React.PointerEvent) {
    const start = swipeStart.current
    swipeStart.current = null
    if (!start) return
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1)
  }

  function slideClass(index: number) {
    if (index === current) return `z-[2] ${direction === 'next' ? styles.settle : ''}`
    if (index === previous && direction === 'prev') return 'z-[3]'
    if (index === previous) return 'z-[1]'
    return 'z-0 opacity-0'
  }

  // Next turns the outgoing photo away; prev lays the incoming one down.
  const leafPhoto =
    direction === 'next' && previous !== null ? slides[previous] : direction === 'prev' ? slides[current] : null

  const duration = riffle ? riffleMs(riffle.leaves) : 0

  const tabClass =
    'eyebrow flex h-11 items-center justify-center bg-veil text-bone-dim backdrop-blur transition-[color,border-color,translate] duration-300 hover:text-gold-300 max-lg:flex-1 max-lg:border-t-2 max-lg:border-r max-lg:border-r-rule max-lg:last-of-type:border-r-0 lg:rounded-l-md lg:border-l-2 lg:px-4 lg:hover:-translate-x-1'

  return (
    <section
      ref={rootRef}
      aria-roledescription="carousel"
      aria-label={label}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (swipeStart.current = null)}
      style={
        {
          '--leaf-ms': `${LEAF_MS}ms`,
          '--riffle-ms': `${duration}ms`,
          '--inscribe-start': `${Math.round(duration * 0.55)}ms`,
          '--autoplay-ms': `${AUTOPLAY_MS}ms`,
        } as React.CSSProperties
      }
      className="on-photo relative flex min-h-[max(560px,calc(100svh-var(--header-h)))] touch-pan-y flex-col justify-end overflow-hidden bg-ink-800"
    >
      <div className="absolute inset-0 isolate">
        {slides.map((photo, index) => (
          <div key={index} className={`absolute inset-0 ${slideClass(index)}`}>
            <Image
              src={photo.src}
              alt={photo.alt}
              fill
              sizes="100vw"
              preload={index === 0}
              // A small photo is fine below lg, where it is not enlarged much.
              // From lg up it is stretched enough to look blocky, so it goes
              // greyscale, which reads as deliberate and hides the noise.
              className={`object-cover ${photo.width < MIN_FULL_BLEED_WIDTH ? 'lg:grayscale' : ''}`}
            />
          </div>
        ))}

        {leafPhoto && riffle && direction && (
          // Keyed on the move so every riffle starts from its first frame.
          <div key={`${previous}-${current}`} aria-hidden="true" className={`absolute inset-0 z-[4] ${styles.riffle}`}>
            {Array.from({ length: riffle.leaves }, (_, i) => (
              <div
                key={i}
                className={`${styles.leaf} ${direction === 'next' ? styles.leafOut : styles.leafIn}`}
                style={
                  {
                    left: i * riffle.leafPx,
                    // One pixel of overlap so no seam shows between leaves.
                    width: Math.ceil(riffle.leafPx) + 1,
                    '--delay': `${leafDelay(i, riffle.leaves, direction)}ms`,
                  } as React.CSSProperties
                }
              >
                <div className={styles.face}>
                  <div className="absolute inset-y-0" style={{ left: -i * riffle.leafPx, width: riffle.stageW }}>
                    {/* Same props as the base layer, so the browser reuses its download. */}
                    <Image
                      src={leafPhoto.src}
                      alt=""
                      fill
                      sizes="100vw"
                      className={`object-cover ${leafPhoto.width < MIN_FULL_BLEED_WIDTH ? 'lg:grayscale' : ''}`}
                    />
                  </div>
                </div>
                <div className={styles.edge} />
              </div>
            ))}
          </div>
        )}
      </div>
      {/* A light shade behind the copy only. Top and right stay untouched so
          the photo reads as it was taken. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#0a0a0aa6] via-[#0a0a0a26] via-35% to-transparent to-60%"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#0a0a0a8c] via-[#0a0a0a33] via-40% to-transparent to-65%"
      />
      <div aria-hidden="true" className="grain pointer-events-none absolute inset-0" />

      <Container className="relative z-10 pb-6 pt-10 sm:pb-8 sm:pt-24 lg:pb-16">
        <div key={current} className={`max-w-4xl lg:max-w-[50%] ${hasMoved ? styles.inscribe : ''}`}>
          {children}
        </div>
      </Container>

      {count > 1 && (
        <>
          {/* The gilded page block: right edge from lg up, bottom edge below. */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute z-10 max-lg:inset-x-0 max-lg:bottom-0 max-lg:h-1.5 lg:inset-y-0 lg:right-0 lg:w-1.5 ${styles.foreEdge}`}
          />

          {/* Thumb index. Below lg a row along the bottom edge; from lg up a
              column on the right edge under the ribbon. */}
          <div
            role="group"
            aria-label="Choose a photo"
            onKeyDown={onIndexKey}
            className="z-10 flex max-lg:mb-1.5 lg:absolute lg:bottom-16 lg:right-1.5 lg:top-0 lg:flex-col lg:items-end lg:gap-1.5"
          >
            {slides.map((photo, index) => {
              const active = index === current
              return (
                <button
                  key={index}
                  ref={(el) => {
                    tabRefs.current[index] = el
                  }}
                  type="button"
                  onClick={() => goTo(index, directionTo(current, index))}
                  aria-label={`Photo ${index + 1} of ${count}${photo.caption ? `: ${photo.caption}` : ''}`}
                  aria-current={active ? 'true' : undefined}
                  className={`${tabClass} ${active ? 'border-gold-500 text-gold-300' : 'border-transparent'}`}
                >
                  <span className="tabular-nums">{pad(index + 1)}</span>
                  {photo.caption && (
                    <span className={styles.tabLabel}>
                      <span className="min-w-0 overflow-hidden whitespace-nowrap">
                        <span className="pl-3">{photo.caption}</span>
                      </span>
                    </span>
                  )}
                </button>
              )
            })}
            <button
              type="button"
              onClick={() => setUserPaused(!paused)}
              aria-label={paused ? 'Play slideshow' : 'Pause slideshow'}
              className={`${tabClass} border-transparent text-bone lg:w-[3.75rem]`}
            >
              {paused ? (
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="currentColor">
                  <path d="M7 4.5v15l13-7.5z" />
                </svg>
              ) : (
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="currentColor">
                  <path d="M6 4h4v16H6zM14 4h4v16h-4z" />
                </svg>
              )}
            </button>

            {/* Ribbon bookmark. It hangs into this well, which is the space
                above the tabs from lg up, so it can never reach them. */}
            <div
              aria-hidden="true"
              className="pointer-events-none w-2 max-lg:absolute max-lg:right-6 max-lg:top-0 max-lg:h-[min(18svh,120px)] lg:order-first lg:mr-6 lg:w-2.5 lg:flex-1"
            >
              <div
                key={current}
                className={`h-[12%] w-full bg-gold-500 ${styles.ribbon} ${paused ? '' : styles.ribbonRunning}`}
              />
            </div>
          </div>
        </>
      )}
    </section>
  )
}
