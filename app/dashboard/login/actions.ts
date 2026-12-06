'use server'

import { isAllowedToSignIn, isAuthConfigured, siteOrigin } from '@/lib/auth'
import { adminAuth } from '@/lib/firebase/admin'
import { isMailConfigured, sendMail } from '@/lib/mail'
import { isValidEmail, signInEmail } from '@/lib/emails'
import { normalizeEmail } from '@/lib/permissions'
import { site } from '@/content/site'

/**
 * Firebase makes the link; the site sends it through its own Gmail, so
 * uninvited addresses get nothing. The form shows the same message either
 * way, so it cannot be used to discover who is on the team.
 */
export async function requestSignInLink(rawEmail: string): Promise<{ error?: string }> {
  const email = normalizeEmail(rawEmail)
  if (!isValidEmail(email)) return { error: 'Enter a valid email address.' }
  if (!isAuthConfigured() || !isMailConfigured()) return { error: 'Email sign-in is not set up on this site.' }
  if (!(await isAllowedToSignIn(email))) return {}

  try {
    const link = await adminAuth().generateSignInWithEmailLink(email, {
      url: `${await siteOrigin()}/dashboard/login/finish`,
      handleCodeInApp: true,
    })
    await sendMail(email, signInEmail(link, site.name))
  } catch (error) {
    console.error('Sign-in link failed', error)
    return { error: 'Could not send the link. Please try again.' }
  }
  return {}
}
