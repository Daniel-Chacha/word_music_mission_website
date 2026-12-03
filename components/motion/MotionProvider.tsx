'use client'

import { MotionConfig } from 'motion/react'

/**
 * Site-wide Motion settings. With `reducedMotion="user"`, visitors who ask
 * their OS for less motion get no movement (transforms and layout changes
 * jump straight to the end) while opacity fades still play.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>
}
