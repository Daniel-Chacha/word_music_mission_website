import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { isAuthConfigured } from '@/lib/auth'
import { isMailConfigured } from '@/lib/mail'
import { getCurrentUser } from '@/lib/session'
import { LoginForm } from './LoginForm'
import { Shell } from './Shell'

export const metadata: Metadata = {
  title: 'Sign in · Dashboard',
  robots: { index: false, follow: false },
}

export default async function LoginPage() {
  if (!isAuthConfigured()) {
    return (
      <Shell>
        <h1 className="text-2xl font-extrabold">The dashboard is not set up yet</h1>
        <p className="mt-4 text-sm text-bone-dim">
          Add <code>DATABASE_URL</code> and the Firebase settings (<code>FIREBASE_*</code> and{' '}
          <code>NEXT_PUBLIC_FIREBASE_*</code>) to the environment, run <code>npm run db:push</code>, then
          reload this page. The README has the full steps.
        </p>
      </Shell>
    )
  }

  if (await getCurrentUser()) redirect('/dashboard')

  return (
    <Shell>
      <p className="eyebrow">Word Mission Team</p>
      <h1 className="mt-3 text-3xl font-extrabold tracking-[-0.01em]">Sign in to the dashboard</h1>
      <p className="mt-3 text-sm text-bone-dim">
        For the team only. Use the email address you were invited with.
      </p>
      <div className="mt-8">
        <LoginForm emailEnabled={isMailConfigured()} />
      </div>
    </Shell>
  )
}
