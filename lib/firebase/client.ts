'use client'

import { getApp, getApps, initializeApp } from 'firebase/app'
import { getAuth, inMemoryPersistence, initializeAuth, type Auth } from 'firebase/auth'

// Public by design: Firebase web config identifies the project, it is not a secret.
const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
}

/**
 * The browser only signs in long enough to get an ID token; the server turns
 * it into an httpOnly session cookie. Nothing is kept in the browser, so
 * signing out on the server signs out everywhere.
 */
export function firebaseAuth(): Auth {
  if (getApps().length) return getAuth(getApp())
  return initializeAuth(initializeApp(config), { persistence: inMemoryPersistence })
}

const EMAIL_KEY = 'dashboard:sign-in-email'

/** Remembers which address asked for a link, so the link can finish on this device. */
export const pendingEmail = {
  get: () => window.localStorage.getItem(EMAIL_KEY),
  set: (email: string) => window.localStorage.setItem(EMAIL_KEY, email),
  clear: () => window.localStorage.removeItem(EMAIL_KEY),
}

/** Hands the Firebase ID token to the server, which checks the invite and sets the session cookie. */
export async function startSession(idToken: string): Promise<{ error?: string }> {
  const response = await fetch('/api/auth/session', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ idToken }),
  })
  await firebaseAuth().signOut()
  if (response.ok) return {}
  const body = (await response.json().catch(() => ({}))) as { error?: string }
  return { error: body.error ?? 'Sign-in failed. Please try again.' }
}

export async function endSession(): Promise<void> {
  await fetch('/api/auth/session', { method: 'DELETE' })
}
