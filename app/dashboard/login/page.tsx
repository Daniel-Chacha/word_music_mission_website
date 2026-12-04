import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { isAuthConfigured, isGoogleConfigured } from '@/lib/auth'
import { isMailConfigured } from '@/lib/mail'
import { getCurrentUser } from '@/lib/session'
import { LoginForm } from './LoginForm'

export const metadata: Metadata = {
  title: 'Sign in · Dashboard',
  robots: { index: false, follow: false },
}

const ERRORS: Record<string, string> = {
  EXPIRED_TOKEN: 'That sign-in link has expired. Ask for a new one.',
  INVALID_TOKEN: 'That sign-in link has already been used or is not valid. Ask for a new one.',
  signup_disabled: 'This email address has not been invited to the dashboard.',
  unable_to_create_user: 'This email address has not been invited to the dashboard.',
}

export default async function LoginPage(props: PageProps<'/dashboard/login'>) {
  const { error } = await props.searchParams

  if (!isAuthConfigured()) {
    return (
      <Shell>
        <h1 className="text-2xl font-extrabold">The dashboard is not set up yet</h1>
        <p className="mt-4 text-sm text-bone-dim">
          Add <code>DATABASE_URL</code> and <code>BETTER_AUTH_SECRET</code> to the environment, run{' '}
          <code>npm run db:push</code>, then reload this page. The README has the full steps.
        </p>
      </Shell>
    )
  }

  if (await getCurrentUser()) redirect('/dashboard')

  const errorKey = typeof error === 'string' ? error : undefined
  return (
    <Shell>
      <p className="eyebrow">Word Mission Team</p>
      <h1 className="mt-3 text-3xl font-extrabold tracking-[-0.01em]">Sign in to the dashboard</h1>
      <p className="mt-3 text-sm text-bone-dim">
        For the team only. Use the email address you were invited with.
      </p>
      <div className="mt-8">
        <LoginForm
          google={isGoogleConfigured()}
          emailEnabled={isMailConfigured()}
          initialError={errorKey ? (ERRORS[errorKey] ?? 'Sign-in failed. Please try again.') : undefined}
        />
      </div>
    </Shell>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main id="main" className="flex min-h-dvh items-center justify-center px-6 py-16">
      <div className="surface-panel w-full max-w-md border border-ink-600 p-8">{children}</div>
    </main>
  )
}
