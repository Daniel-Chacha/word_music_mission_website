export type Direction = 'next' | 'prev'

/** Rough width of one leaf; the stage is split into about this many px each. */
export const LEAF_TARGET_PX = 120
export const MIN_LEAVES = 6
export const MAX_LEAVES = 14
/** How long one leaf takes to turn. */
export const LEAF_MS = 620
/** Gap between one leaf starting to turn and the next. */
export const LEAF_STAGGER_MS = 45

/** Steps an index around a ring of `count` items, wrapping at both ends. */
export function wrapIndex(index: number, count: number): number {
  return ((index % count) + count) % count
}

/** How many leaves the stage splits into for a given width. */
export function leafCount(width: number): number {
  return Math.min(MAX_LEAVES, Math.max(MIN_LEAVES, Math.round(width / LEAF_TARGET_PX)))
}

/**
 * Start delay of leaf `i` (0 is the leftmost). Next riffles from the right
 * edge first, like thumbing pages from the fore-edge; prev is the exact
 * reverse, laying the leftmost leaf down first.
 */
export function leafDelay(i: number, count: number, dir: Direction): number {
  const order = dir === 'next' ? count - 1 - i : i
  return order * LEAF_STAGGER_MS
}

/** Time until the last leaf finishes, i.e. how long a move lasts. */
export function riffleMs(count: number): number {
  return LEAF_MS + (count - 1) * LEAF_STAGGER_MS
}

/** Direction from the current slide to a tab the user picked. */
export function directionTo(from: number, to: number): Direction {
  return to > from ? 'next' : 'prev'
}
