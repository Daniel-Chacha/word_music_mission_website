'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { isSignInWithEmailLink, signInWithEmailLink } from 'firebase/auth'
import { firebaseAuth, pendingEmail, startSession } from '@/lib/firebase/client'
import { buttonClass, inputClass, labelClass, Notice } from '@/components/dashboard/ui'

const LINK_ERRORS: Record<string, string> = {
  'auth/invalid-action-code': 'That sign-in link has already been used or has expired. Ask for a new one.',
  'auth/expired-action-code': 'That sign-in link has expired. Ask for a new one.',
  'auth/invalid-email': 'That is not the address the link was sent to.',
}

export function FinishSignIn() {
  const router = useRouter()
  const started = useRef(false)
  const [state, setState] = useState<'checking' | 'ask-email' | 'signing-in' | 'failed'>('checking')
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string>()

  async function finish(address: string) {
    setState('signing-in')
    setError(undefined)
    try {
      const { user } = await signInWithEmailLink(firebaseAuth(), address, window.location.href)
      const result = await startSession(await user.getIdToken())
      if (result.error) throw new Error(result.error)
      pendingEmail.clear()
      router.replace('/dashboard')
      router.refresh()
    } catch (e) {
      const code = (e as { code?: string }).code
      setError(code ? (LINK_ERRORS[code] ?? 'Sign-in failed. Ask for a new link.') : (e as Error).message)
      setState('failed')
    }
  }

  useEffect(() => {
    if (started.current) return
    started.current = true
    // The link lives in the URL, which only the browser knows; decide after mount.
    void Promise.resolve().then(() => {
      if (!isSignInWithEmailLink(firebaseAuth(), window.location.href)) {
        setError('This page only works from the sign-in link in your email.')
        setState('failed')
        return
      }
      const remembered = pendingEmail.get()
      // Opened on another device or browser: Firebase needs the address again.
      if (remembered) void finish(remembered)
      else setState('ask-email')
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (state === 'checking' || state === 'signing-in') return <p className="text-sm text-bone-dim">One moment…</p>

  if (state === 'failed') {
    return (
      <div className="space-y-6">
        <Notice tone="error">{error}</Notice>
        <Link href="/dashboard/login" className={`${buttonClass.secondary} block w-full py-3 text-center`}>
          Back to sign in
        </Link>
      </div>
    )
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        void finish(email.trim())
      }}
      className="space-y-4"
    >
      <p className="text-sm text-bone-dim">Confirm the email address this link was sent to.</p>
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
      <button type="submit" className={`${buttonClass.primary} w-full py-3`}>
        Sign in
      </button>
    </form>
  )
}
