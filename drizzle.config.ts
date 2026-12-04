import { defineConfig } from 'drizzle-kit'

// Loads .env.local the same way Next does, so `npm run db:push` works locally.
try {
  process.loadEnvFile('.env.local')
} catch {
  // No .env.local: DATABASE_URL must already be in the environment.
}

export default defineConfig({
  schema: './lib/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: { url: process.env.DATABASE_URL ?? '' },
})
