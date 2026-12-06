import type { Metadata } from 'next'
import { Shell } from '../Shell'
import { FinishSignIn } from './FinishSignIn'

export const metadata: Metadata = {
  title: 'Signing in · Dashboard',
  robots: { index: false, follow: false },
}

/** Where the emailed sign-in link lands. */
export default function FinishPage() {
  return (
    <Shell>
      <p className="eyebrow">Word Mission Team</p>
      <h1 className="mt-3 text-3xl font-extrabold tracking-[-0.01em]">Signing you in</h1>
      <div className="mt-8">
        <FinishSignIn />
      </div>
    </Shell>
  )
}
