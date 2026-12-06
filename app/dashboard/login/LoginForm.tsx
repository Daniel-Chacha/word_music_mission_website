'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth'
import { firebaseAuth, pendingEmail, startSession } from '@/lib/firebase/client'
import { buttonClass, inputClass, labelClass, Notice } from '@/components/dashboard/ui'
import { requestSignInLink } from './actions'

/** Closing the popup is the person's choice, not a failure worth reporting. */
const QUIET_ERRORS = new Set(['auth/popup-closed-by-user', 'auth/cancelled-popup-request'])

export function LoginForm({ emailEnabled }: { emailEnabled: boolean }) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'google'>('idle')
  const [error, setError] = useState<string>()

  async function sendLink(event: React.FormEvent) {
    event.preventDefault()
    setState('sending')
    setError(undefined)
    const result = await requestSignInLink(email)
    if (result.error) {
      setState('idle')
      setError(result.error)
      return
    }
    pendingEmail.set(email.trim())
    setState('sent')
  }

  async function signInWithGoogle() {
    setState('google')
    setError(undefined)
    try {
      const provider = new GoogleAuthProvider()
      provider.setCustomParameters({ prompt: 'select_account' })
      const { user } = await signInWithPopup(firebaseAuth(), provider)
      const result = await startSession(await user.getIdToken())
      if (result.error) throw new Error(result.error)
      router.replace('/dashboard')
      router.refresh()
    } catch (e) {
      setState('idle')
      const code = (e as { code?: string }).code
      if (code && QUIET_ERRORS.has(code)) return
      setError(code ? 'Google sign-in failed. Please try again.' : (e as Error).message)
    }
  }

  if (state === 'sent') {
    return (
      <Notice tone="success">
        If <strong>{email.trim()}</strong> is on the team, a sign-in link is on its way. It works once.
        Check your spam folder if it does not arrive.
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
          <button type="submit" className={`${buttonClass.primary} w-full py-3`} disabled={state !== 'idle'}>
            {state === 'sending' ? 'Sending…' : 'Email me a sign-in link'}
          </button>
        </form>
      )}

      {emailEnabled && <p className="text-center text-xs uppercase tracking-[0.2em] text-bone-dim">or</p>}
      <button
        type="button"
        className={`${buttonClass.secondary} w-full py-3`}
        onClick={signInWithGoogle}
        disabled={state !== 'idle'}
      >
        {state === 'google' ? 'Signing in…' : 'Continue with Google'}
      </button>
    </div>
  )
}
