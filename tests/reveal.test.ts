import { describe, it, expect } from 'vitest'
import { staggerAt } from '@/components/motion/Reveal'

describe('staggerAt', () => {
  it('starts the first block of a batch without extra delay', () => {
    expect(staggerAt(0)).toBe(0)
  })

  it('keeps every block after the one before, in reading order', () => {
    const delays = Array.from({ length: 12 }, (_, n) => staggerAt(n))
    for (let n = 1; n < delays.length; n++) expect(delays[n]).toBeGreaterThan(delays[n - 1])
  })

  it('never makes a big batch wait more than 0.8s', () => {
    expect(staggerAt(1000)).toBeLessThanOrEqual(0.8 + 1e-9)
  })
})
