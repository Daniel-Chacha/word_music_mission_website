import type { Devotional, MemoryVerse } from '@/content/types'

export function bySlug<T extends { slug: string }>(
  items: T[],
  slug: string,
): T | undefined {
  return items.find((item) => item.slug === slug)
}

/** Newest first. Never mutates the source array. */
export function latest<T extends { date: string }>(items: T[], count?: number): T[] {
  const sorted = [...items].sort((a, b) => b.date.localeCompare(a.date))
  return count === undefined ? sorted : sorted.slice(0, count)
}

/** Category is constrained to the union actually present on T. */
export function byCategory<T extends { category: string }>(
  items: T[],
  category: T['category'],
): T[] {
  return items.filter((item) => item.category === category)
}

/** The most recent devotional, or undefined when none are published. */
export function todaysDevotional(devotionals: Devotional[]): Devotional | undefined {
  return latest(devotionals, 1)[0]
}

/** The most recent memory verse by ISO week string, or undefined when there are none. */
export function currentMemoryVerse(memoryVerses: MemoryVerse[]): MemoryVerse | undefined {
  return [...memoryVerses].sort((a, b) => b.week.localeCompare(a.week))[0]
}
