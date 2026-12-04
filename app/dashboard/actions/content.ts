'use server'

import { updateTag } from 'next/cache'
import { and, eq, ne } from 'drizzle-orm'
import { getDb, schema } from '@/lib/db'
import { requirePermission } from '@/lib/session'
import { getCollectionDef, type CollectionKey } from '@/lib/cms/collections'
import { getSettingDef, type SettingKey } from '@/lib/cms/settings'
import { collectionRegistry, collectionTag, settingRegistry, settingTag } from '@/lib/cms/registry'
import { fillSlugs, issuesToErrors, type FieldErrors } from '@/lib/cms/fields'

export type SaveResult = { ok: true; id?: string } | { ok: false; errors: FieldErrors }

function permissionFor(collection: CollectionKey) {
  return collection === 'products' ? 'shop' : 'content'
}

export async function saveEntry(input: {
  collection: CollectionKey
  id: string | null
  data: Record<string, unknown>
  published: boolean
}): Promise<SaveResult> {
  const def = getCollectionDef(input.collection)
  if (!def) return { ok: false, errors: { _form: 'Unknown collection.' } }
  const user = await requirePermission(permissionFor(def.key))

  const filled = fillSlugs(def.fields, input.data, def.titleField)
  const parsed = collectionRegistry[def.key].schema.safeParse(filled)
  if (!parsed.success) return { ok: false, errors: issuesToErrors(parsed.error.issues) }

  const data = parsed.data as unknown as Record<string, unknown>
  const slug = String(data[def.keyField])
  const db = getDb()

  const clash = await db
    .select({ id: schema.entry.id })
    .from(schema.entry)
    .where(
      and(
        eq(schema.entry.collection, def.key),
        eq(schema.entry.slug, slug),
        input.id ? ne(schema.entry.id, input.id) : undefined,
      ),
    )
  if (clash.length > 0) {
    return {
      ok: false,
      errors: {
        [def.keyField]:
          def.keyField === 'week'
            ? 'There is already a memory verse for this week.'
            : `Another ${def.singular} already uses this web address. Change the title or the web address.`,
      },
    }
  }

  let id = input.id
  if (id) {
    const updated = await db
      .update(schema.entry)
      .set({ slug, data, published: input.published, updatedAt: new Date(), updatedBy: user.id })
      .where(and(eq(schema.entry.id, id), eq(schema.entry.collection, def.key)))
      .returning({ id: schema.entry.id })
    if (updated.length === 0) return { ok: false, errors: { _form: 'This item no longer exists.' } }
  } else {
    const [row] = await db
      .insert(schema.entry)
      .values({ collection: def.key, slug, data, published: input.published, updatedBy: user.id })
      .returning({ id: schema.entry.id })
    id = row.id
  }

  updateTag(collectionTag(def.key))
  return { ok: true, id }
}

export async function deleteEntry(collection: CollectionKey, id: string): Promise<void> {
  const def = getCollectionDef(collection)
  if (!def) return
  await requirePermission(permissionFor(def.key))
  await getDb()
    .delete(schema.entry)
    .where(and(eq(schema.entry.id, id), eq(schema.entry.collection, def.key)))
  updateTag(collectionTag(def.key))
}

export async function setPublished(collection: CollectionKey, id: string, published: boolean): Promise<void> {
  const def = getCollectionDef(collection)
  if (!def) return
  const user = await requirePermission(permissionFor(def.key))
  await getDb()
    .update(schema.entry)
    .set({ published, updatedAt: new Date(), updatedBy: user.id })
    .where(and(eq(schema.entry.id, id), eq(schema.entry.collection, def.key)))
  updateTag(collectionTag(def.key))
}

export async function saveSetting(input: {
  key: SettingKey
  data: Record<string, unknown>
}): Promise<SaveResult> {
  const def = getSettingDef(input.key)
  if (!def) return { ok: false, errors: { _form: 'Unknown settings page.' } }
  const user = await requirePermission(def.adminOnly ? 'settings:site' : 'content')

  // Navigation is not edited here; keep whatever the schema needs filled.
  const candidate = def.key === 'site' ? { nav: [], ...input.data } : input.data
  const parsed = settingRegistry[def.key].schema.safeParse(fillSlugs(def.fields, candidate))
  if (!parsed.success) return { ok: false, errors: issuesToErrors(parsed.error.issues) }

  const data = parsed.data as unknown as Record<string, unknown>
  await getDb()
    .insert(schema.setting)
    .values({ key: def.key, data, updatedBy: user.id })
    .onConflictDoUpdate({
      target: schema.setting.key,
      set: { data, updatedAt: new Date(), updatedBy: user.id },
    })

  updateTag(settingTag(def.key))
  return { ok: true }
}
