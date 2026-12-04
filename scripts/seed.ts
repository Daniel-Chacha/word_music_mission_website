/**
 * Copies the files in content/ into the database, once, so switching the
 * dashboard on changes nothing visitors see. Run with `npm run db:seed`.
 *
 * Safe to re-run: anything already in the database is left alone, so it never
 * overwrites what the team has edited. Pass --force to overwrite settings
 * (site details, ministry, home page) with the files' versions.
 */
import { neon } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'
import * as schema from '../lib/db/schema'
import { collections } from '../lib/cms/collections'
import { collectionRegistry, settingRegistry } from '../lib/cms/registry'

try {
  process.loadEnvFile('.env.local')
} catch {
  // Use the environment as it is.
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set (add it to .env.local).')
  const db = drizzle(neon(process.env.DATABASE_URL), { schema })
  const force = process.argv.includes('--force')
  const start = Date.now()

  for (const def of collections) {
    const { schema: itemSchema, fallback } = collectionRegistry[def.key]
    let added = 0
    for (const [i, item] of fallback.entries()) {
      const data = itemSchema.parse(item) as unknown as Record<string, unknown>
      const rows = await db
        .insert(schema.entry)
        .values({
          collection: def.key,
          slug: String(data[def.keyField]),
          data,
          published: true,
          // Keeps the files' order for lists that are not sorted by date.
          createdAt: new Date(start + i),
        })
        .onConflictDoNothing()
        .returning({ id: schema.entry.id })
      added += rows.length
    }
    console.log(`${def.label}: ${added} added, ${fallback.length - added} already there`)
  }

  for (const [key, { schema: settingSchema, fallback }] of Object.entries(settingRegistry)) {
    const data = settingSchema.parse(fallback) as unknown as Record<string, unknown>
    const insert = db.insert(schema.setting).values({ key, data })
    const rows = await (force
      ? insert.onConflictDoUpdate({ target: schema.setting.key, set: { data, updatedAt: new Date() } })
      : insert.onConflictDoNothing()
    ).returning({ key: schema.setting.key })
    console.log(`Setting "${key}": ${rows.length ? (force ? 'written' : 'added') : 'already there'}`)
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
