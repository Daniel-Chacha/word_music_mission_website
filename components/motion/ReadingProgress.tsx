'use client'

import { motion, useScroll, useSpring } from 'motion/react'

/**
 * A copper hairline under the header that fills as the reader works down a
 * devotion, study or article. Decorative only, so it is hidden from
 * assistive tech.
 */
export function ReadingProgress() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 220, damping: 32, restDelta: 0.001 })

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: 'left center' }}
      className="fixed inset-x-0 top-[var(--header-h)] z-30 h-0.5 bg-gold-500"
    />
  )
}
