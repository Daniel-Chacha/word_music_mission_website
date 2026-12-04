import 'server-only'
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { magicLink } from 'better-auth/plugins'
import { nextCookies } from 'better-auth/next-js'
import { eq } from 'drizzle-orm'
import { getDb, isDatabaseConfigured, schema } from '@/lib/db'
import { isMailConfigured, sendMail } from '@/lib/mail'
import { signInEmail } from '@/lib/emails'
import { normalizeEmail, roleForNewAccount } from '@/lib/permissions'
import { site } from '@/content/site'
import type { Role } from '@/lib/db/schema'

export function isAuthConfigured(): boolean {
  return isDatabaseConfigured() && Boolean(process.env.BETTER_AUTH_SECRET)
}

export function isGoogleConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)
}

async function findInvite(email: string) {
  const [row] = await getDb()
    .select()
    .from(schema.invite)
    .where(eq(schema.invite.email, normalizeEmail(email)))
  return row
}

async function userExists(email: string): Promise<boolean> {
  const [row] = await getDb()
    .select({ id: schema.user.id })
    .from(schema.user)
    .where(eq(schema.user.email, normalizeEmail(email)))
  return Boolean(row)
}

/** May this address sign in, or create an account on first sign-in? */
export async function isAllowedToSignIn(email: string): Promise<boolean> {
  if (await userExists(email)) return true
  return roleForNewAccount(email, await findInvite(email), process.env.ADMIN_EMAIL) !== null
}

function createAuth() {
  return betterAuth({
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL,
    database: drizzleAdapter(getDb(), {
      provider: 'pg',
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
      },
    }),
    user: {
      additionalFields: {
        // Set from the invite when the account is created; never from the client.
        role: { type: 'string', input: false, defaultValue: 'reporter' },
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
    },
    socialProviders: isGoogleConfigured()
      ? {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
            prompt: 'select_account',
          },
        }
      : undefined,
    account: {
      // Lets someone invited by email also use "Sign in with Google" for the
      // same address: Google verifies the address before linking.
      accountLinking: { enabled: true, trustedProviders: ['google'] },
    },
    databaseHooks: {
      user: {
        create: {
          // The gate: no invite (and not the bootstrap admin), no account.
          before: async (user) => {
            const role = roleForNewAccount(user.email, await findInvite(user.email), process.env.ADMIN_EMAIL)
            if (!role) return false
            return { data: { ...user, email: normalizeEmail(user.email), role } }
          },
          after: async (user) => {
            await getDb().delete(schema.invite).where(eq(schema.invite.email, normalizeEmail(user.email)))
          },
        },
      },
    },
    plugins: [
      magicLink({
        expiresIn: 60 * 15,
        sendMagicLink: async ({ email, url }) => {
          // Uninvited addresses get nothing, but the form says the same thing
          // either way so it cannot be used to discover who is on the team.
          if (!(await isAllowedToSignIn(email))) return
          if (!isMailConfigured()) {
            console.error('Magic link requested but GMAIL_USER / GMAIL_APP_PASSWORD are not set')
            return
          }
          await sendMail(email, signInEmail(url, site.name))
        },
      }),
      // Must stay last: lets Server Actions set the session cookie.
      nextCookies(),
    ],
  })
}

type Auth = ReturnType<typeof createAuth>
let instance: Auth | undefined

/** Created on first use, so the site builds and runs without auth configured. */
export function getAuth(): Auth {
  if (!isAuthConfigured()) throw new Error('DATABASE_URL / BETTER_AUTH_SECRET are not configured')
  instance ??= createAuth()
  return instance
}

export type SessionUser = {
  id: string
  name: string
  email: string
  image?: string | null
  role: Role
}
