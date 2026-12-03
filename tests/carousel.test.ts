import { describe, it, expect } from 'vitest'
import {
  wrapIndex,
  leafCount,
  leafDelay,
  riffleMs,
  directionTo,
  LEAF_MS,
  LEAF_STAGGER_MS,
  MIN_LEAVES,
  MAX_LEAVES,
} from '@/lib/carousel'

describe('wrapIndex', () => {
  it('wraps past the end back to the start', () => {
    expect(wrapIndex(4, 4)).toBe(0)
  })

  it('wraps before the start round to the end', () => {
    expect(wrapIndex(-1, 4)).toBe(3)
  })
})

describe('leafCount', () => {
  it('splits the stage into roughly 120px leaves', () => {
    expect(leafCount(1200)).toBe(10)
  })

  it('never drops below the minimum on a phone', () => {
    expect(leafCount(360)).toBe(MIN_LEAVES)
    expect(leafCount(0)).toBe(MIN_LEAVES)
  })

  it('never exceeds the maximum on a wide screen', () => {
    expect(leafCount(3840)).toBe(MAX_LEAVES)
  })
})

describe('leafDelay', () => {
  it('turns the rightmost leaf first going next', () => {
    expect(leafDelay(5, 6, 'next')).toBe(0)
    expect(leafDelay(0, 6, 'next')).toBe(5 * LEAF_STAGGER_MS)
  })

  it('lays the leftmost leaf down first going prev', () => {
    expect(leafDelay(0, 6, 'prev')).toBe(0)
    expect(leafDelay(5, 6, 'prev')).toBe(5 * LEAF_STAGGER_MS)
  })
})

describe('riffleMs', () => {
  it('lasts until the last leaf has finished turning', () => {
    expect(riffleMs(6)).toBe(LEAF_MS + 5 * LEAF_STAGGER_MS)
    expect(riffleMs(6)).toBe(leafDelay(0, 6, 'next') + LEAF_MS)
  })
})

describe('directionTo', () => {
  it('riffles forward to a later tab and back to an earlier one', () => {
    expect(directionTo(1, 4)).toBe('next')
    expect(directionTo(4, 1)).toBe('prev')
  })
})
