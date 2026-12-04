import 'server-only'
import { and, desc, eq } from 'drizzle-orm'
import { getDb, schema } from '@/lib/db'
import type { CollectionDef } from '@/lib/cms/collections'

export interface EntryRow {
  id: string
  slug: string
  data: Record<string, unknown>
  published: boolean
  updatedAt: Date
  updatedByName: string | null
}

/** Every entry in a collection, drafts included, newest first. */
export async function listEntries(def: CollectionDef): Promise<EntryRow[]> {
  const rows = await getDb()
    .select({
      id: schema.entry.id,
      slug: schema.entry.slug,
      data: schema.entry.data,
      published: schema.entry.published,
      updatedAt: schema.entry.updatedAt,
      updatedByName: schema.user.name,
    })
    .from(schema.entry)
    .leftJoin(schema.user, eq(schema.entry.updatedBy, schema.user.id))
    .where(eq(schema.entry.collection, def.key))
    .orderBy(desc(schema.entry.createdAt))

  const list = rows as EntryRow[]
  if (!def.dateField) return list
  const field = def.dateField
  return [...list].sort((a, b) => String(b.data[field] ?? '').localeCompare(String(a.data[field] ?? '')))
}

export async function findEntry(def: CollectionDef, id: string): Promise<EntryRow | undefined> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return undefined
  const [row] = await getDb()
    .select({
      id: schema.entry.id,
      slug: schema.entry.slug,
      data: schema.entry.data,
      published: schema.entry.published,
      updatedAt: schema.entry.updatedAt,
      updatedByName: schema.user.name,
    })
    .from(schema.entry)
    .leftJoin(schema.user, eq(schema.entry.updatedBy, schema.user.id))
    .where(and(eq(schema.entry.collection, def.key), eq(schema.entry.id, id)))
  return row as EntryRow | undefined
}
