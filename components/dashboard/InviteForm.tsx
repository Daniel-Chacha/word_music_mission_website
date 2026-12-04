'use client'

import { useActionState } from 'react'
import { inviteMember, type TeamActionState } from '@/app/dashboard/actions/team'
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from '@/lib/permissions'
import { ROLES } from '@/lib/db/schema'
import { buttonClass, inputClass, labelClass, Notice } from '@/components/dashboard/ui'

export function InviteForm() {
  const [state, action, pending] = useActionState<TeamActionState, FormData>(inviteMember, null)
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
        <div>
          <label htmlFor="invite-email" className={labelClass}>
            Email
          </label>
          <input id="invite-email" name="email" type="email" required className={inputClass} />
        </div>
        <div>
          <label htmlFor="invite-role" className={labelClass}>
            Role
          </label>
          <select id="invite-role" name="role" defaultValue="reporter" className={inputClass}>
            {ROLES.map((role) => (
              <option key={role} value={role}>
                {ROLE_LABELS[role]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <ul className="space-y-1 text-xs text-bone-dim">
        {ROLES.map((role) => (
          <li key={role}>
            <strong className="text-bone">{ROLE_LABELS[role]}:</strong> {ROLE_DESCRIPTIONS[role]}
          </li>
        ))}
      </ul>
      <button type="submit" className={buttonClass.primary} disabled={pending}>
        {pending ? 'Inviting…' : 'Send invite'}
      </button>
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      {state?.success && <Notice tone="success">{state.success}</Notice>}
    </form>
  )
}
