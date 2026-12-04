'use client'

import { useState } from 'react'
import { authClient } from '@/lib/auth-client'
import { buttonClass, inputClass, labelClass, Notice } from '@/components/dashboard/ui'

export function LoginForm({
  google,
  emailEnabled,
  initialError,
}: {
  google: boolean
  emailEnabled: boolean
  initialError?: string
}) {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState<string | undefined>(initialError)

  async function sendLink(event: React.FormEvent) {
    event.preventDefault()
    setState('sending')
    setError(undefined)
    const { error } = await authClient.signIn.magicLink({
      email: email.trim(),
      callbackURL: '/dashboard',
      errorCallbackURL: '/dashboard/login',
    })
    if (error) {
      setState('idle')
      setError(error.message ?? 'Could not send the link. Please try again.')
      return
    }
    setState('sent')
  }

  if (state === 'sent') {
    return (
      <Notice tone="success">
        If <strong>{email.trim()}</strong> is on the team, a sign-in link is on its way. It works once
        and expires in 15 minutes. Check your spam folder if it does not arrive.
      </Notice>
    )
  }

  return (
    <div className="space-y-6">
      {error && <Notice tone="error">{error}</Notice>}

      {emailEnabled && (
        <form onSubmit={sendLink} className="space-y-4">
          <div>
            <label htmlFor="email" className={labelClass}>
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
          </div>
          <button type="submit" className={`${buttonClass.primary} w-full py-3`} disabled={state === 'sending'}>
            {state === 'sending' ? 'Sending…' : 'Email me a sign-in link'}
          </button>
        </form>
      )}

      {google && (
        <>
          {emailEnabled && <p className="text-center text-xs uppercase tracking-[0.2em] text-bone-dim">or</p>}
          <button
            type="button"
            className={`${buttonClass.secondary} w-full py-3`}
            onClick={() =>
              authClient.signIn.social({
                provider: 'google',
                callbackURL: '/dashboard',
                errorCallbackURL: '/dashboard/login',
              })
            }
          >
            Continue with Google
          </button>
        </>
      )}

      {!emailEnabled && !google && (
        <Notice tone="error">
          No sign-in method is set up. Add the Gmail settings (GMAIL_USER, GMAIL_APP_PASSWORD) or Google
          sign-in (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET).
        </Notice>
      )}
    </div>
  )
}
