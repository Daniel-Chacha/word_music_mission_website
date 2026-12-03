'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { AnimatePresence, motion } from 'motion/react'
import type { Photo } from '@/content/types'
import { EASE_OUT } from '@/components/motion/Reveal'

/** Which way the photos are travelling: 1 forward, -1 back. */
type Travel = 1 | -1

const slide = {
  enter: (travel: Travel) => ({ opacity: 0, x: travel * 60 }),
  center: { opacity: 1, x: 0 },
  exit: (travel: Travel) => ({ opacity: 0, x: travel * -60 }),
}

/**
 * Full-screen photo viewer. Render it inside <AnimatePresence> so it can fade
 * out on close; photos slide in the direction the visitor is browsing.
 */
export function Lightbox({
  photos,
  startIndex,
  onClose,
}: {
  photos: Photo[]
  startIndex: number
  onClose: () => void
}) {
  const [[index, travel], setView] = useState<[number, Travel]>([startIndex, 1])
  const closeRef = useRef<HTMLButtonElement>(null)

  const next = useCallback(
    () => setView(([i]) => [(i + 1) % photos.length, 1]),
    [photos.length],
  )
  const previous = useCallback(
    () => setView(([i]) => [(i - 1 + photos.length) % photos.length, -1]),
    [photos.length],
  )

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
      if (event.key === 'ArrowRight') next()
      if (event.key === 'ArrowLeft') previous()
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
      previouslyFocused?.focus()
    }
  }, [next, previous, onClose])

  const photo = photos[index]

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`Photo ${index + 1} of ${photos.length}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="fixed inset-0 z-50 flex flex-col bg-overlay p-4 lg:p-8"
    >
      <div className="flex items-center justify-between">
        <p className="eyebrow tabular-nums">
          {index + 1} / {photos.length}
        </p>
        <button ref={closeRef} type="button" onClick={onClose} className="p-2 text-bone">
          <span className="sr-only">Close</span>
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" />
          </svg>
        </button>
      </div>

      <div className="flex min-h-0 flex-1 items-center justify-center gap-4">
        <button type="button" onClick={previous} className="z-10 shrink-0 p-3 text-gold-500">
          <span className="sr-only">Previous photo</span>
          <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="2" fill="none" />
          </svg>
        </button>

        <div className="relative flex min-w-0 flex-1 items-center justify-center self-stretch overflow-hidden">
          <AnimatePresence initial={false} custom={travel} mode="popLayout">
            <motion.div
              key={index}
              custom={travel}
              variants={slide}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.45, ease: EASE_OUT }}
              className="flex max-w-full justify-center"
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                className="max-h-[75vh] w-auto max-w-full object-contain"
              />
            </motion.div>
          </AnimatePresence>
        </div>

        <button type="button" onClick={next} className="z-10 shrink-0 p-3 text-gold-500">
          <span className="sr-only">Next photo</span>
          <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 5l7 7-7 7" stroke="currentColor" strokeWidth="2" fill="none" />
          </svg>
        </button>
      </div>

      {photo.caption && (
        <p className="mt-4 text-center text-sm text-bone-dim">{photo.caption}</p>
      )}
    </motion.div>
  )
}
