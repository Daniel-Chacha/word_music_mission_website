import 'server-only'
import { unstable_cache } from 'next/cache'
import { and, asc, desc, eq, sql } from 'drizzle-orm'
import { getDb, isDatabaseConfigured, schema } from '@/lib/db'
import { getCollectionDef, type CollectionKey } from '@/lib/cms/collections'
import type { SettingKey } from '@/lib/cms/settings'
import {
  collectionRegistry,
  collectionTag,
  REPORTS_TAG,
  settingRegistry,
  settingTag,
  type CollectionTypes,
  type SettingTypes,
} from '@/lib/cms/registry'
import { site as staticSite } from '@/content/site'
import { applyReportTotals, type ReportTotals } from '@/lib/impact'
import type { ImpactStat, Photo } from '@/content/types'
import { normalizePhotos } from '@/lib/reports'

/**
 * The public site reads everything through here. With DATABASE_URL set it
 * reads what the team publishes from the dashboard, cached until the next
 * save; without it, the files in content/ as before.
 */

function sortNewestFirst<T>(items: T[], field: string | undefined): T[] {
  if (!field) return items
  return [...items].sort((a, b) =>
    String((b as Record<string, unknown>)[field] ?? '').localeCompare(
      String((a as Record<string, unknown>)[field] ?? ''),
    ),
  )
}

const collectionLoaders = new Map<CollectionKey, () => Promise<unknown[]>>()

/** One cache entry per collection, invalidated by that collection's tag on save. */
function loadCollection(key: CollectionKey): Promise<unknown[]> {
  let load = collectionLoaders.get(key)
  if (!load) {
    load = unstable_cache(
      async () => {
        const rows = await getDb()
          .select({ data: schema.entry.data })
          .from(schema.entry)
          .where(and(eq(schema.entry.collection, key), eq(schema.entry.published, true)))
          .orderBy(asc(schema.entry.createdAt))
        return rows.map((r) => r.data)
      },
      ['cms', key],
      { tags: [collectionTag(key)] },
    )
    collectionLoaders.set(key, load)
  }
  return load()
}

export async function getCollection<K extends CollectionKey>(key: K): Promise<CollectionTypes[K][]> {
  const def = getCollectionDef(key)!
  const items = isDatabaseConfigured()
    ? ((await loadCollection(key)) as CollectionTypes[K][])
    : collectionRegistry[key].fallback
  return sortNewestFirst(items, def.dateField)
}

export async function getEntry<K extends CollectionKey>(
  key: K,
  slug: string,
): Promise<CollectionTypes[K] | undefined> {
  const def = getCollectionDef(key)!
  const items = await getCollection(key)
  return items.find((item) => (item as unknown as Record<string, unknown>)[def.keyField] === slug)
}

async function readSetting<K extends SettingKey>(key: K): Promise<SettingTypes[K]> {
  if (!isDatabaseConfigured()) return settingRegistry[key].fallback
  const load = unstable_cache(
    async () => {
      const [row] = await getDb()
        .select({ data: schema.setting.data })
        .from(schema.setting)
        .where(eq(schema.setting.key, key))
      return row?.data ?? null
    },
    ['setting', key],
    { tags: [settingTag(key)] },
  )
  return ((await load()) as SettingTypes[K] | null) ?? settingRegistry[key].fallback
}

export async function getSite(): Promise<SettingTypes['site']> {
  const site = await readSetting('site')
  // Navigation is part of the code, not the content: it must match the routes.
  return { ...site, nav: staticSite.nav }
}

export const getMinistry = () => readSetting('ministry')
export const getHome = () => readSetting('home')

const cachedReportTotals = unstable_cache(
  async (): Promise<ReportTotals> => {
    const [row] = await getDb()
      .select({
        schools: sql<number>`count(*) filter (where ${schema.visitReport.firstVisit})`.mapWith(Number),
        students: sql<number>`coalesce(sum(${schema.visitReport.studentsReached}), 0)`.mapWith(Number),
        decisions: sql<number>`coalesce(sum(${schema.visitReport.decisions}), 0)`.mapWith(Number),
      })
      .from(schema.visitReport)
      .where(eq(schema.visitReport.status, 'approved'))
    return row ?? { schools: 0, students: 0, decisions: 0 }
  },
  ['report-totals'],
  { tags: [REPORTS_TAG] },
)

export async function getReportTotals(): Promise<ReportTotals> {
  if (!isDatabaseConfigured()) return { schools: 0, students: 0, decisions: 0 }
  return cachedReportTotals()
}

/** The public impact figures: each base value plus approved visit reports. */
export async function getImpactStats(): Promise<ImpactStat[]> {
  const [ministry, totals] = await Promise.all([getMinistry(), getReportTotals()])
  return applyReportTotals(ministry.stats, totals)
}

/** A photo from an approved visit report, with where and when it was taken. */
export type FieldPhoto = Photo & { place: string; visitDate: string }

const cachedFieldPhotos = unstable_cache(
  async (limit: number): Promise<FieldPhoto[]> => {
    const r = schema.visitReport
    const rows = await getDb()
      .select({ photos: r.photos, school: r.school, location: r.location, visitDate: r.visitDate })
      .from(r)
      .where(and(eq(r.status, 'approved'), sql`jsonb_array_length(${r.photos}) > 0`))
      .orderBy(desc(r.visitDate), desc(r.createdAt))
      .limit(limit)
    return rows
      .flatMap((row) =>
        normalizePhotos(row.photos)
          // Older photos without a size or description are not shown publicly.
          .filter((p) => p.width > 0 && p.height > 0 && p.alt)
          .map((p) => ({
            ...p,
            place: row.location ? `${row.school}, ${row.location}` : row.school,
            visitDate: row.visitDate,
          })),
      )
      .slice(0, limit)
  },
  ['field-photos'],
  { tags: [REPORTS_TAG] },
)

/** Photos from the latest approved visit reports, newest first, for the home page. */
export async function getFieldPhotos(limit = 6): Promise<FieldPhoto[]> {
  if (!isDatabaseConfigured()) return []
  return cachedFieldPhotos(limit)
}
