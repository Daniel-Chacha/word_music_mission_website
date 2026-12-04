import 'server-only'
import { neon } from '@neondatabase/serverless'
import { drizzle, type NeonHttpDatabase } from 'drizzle-orm/neon-http'
import * as schema from './schema'

export type Database = NeonHttpDatabase<typeof schema>

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL)
}

let instance: Database | undefined

/**
 * Created lazily, so importing this module without DATABASE_URL is harmless:
 * the public site falls back to the files in content/ and the dashboard
 * explains what is missing.
 */
export function getDb(): Database {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not configured')
  instance ??= drizzle(neon(process.env.DATABASE_URL), { schema })
  return instance
}

export { schema }
