import type { Metadata } from 'next'
import { asc, desc, eq } from 'drizzle-orm'
import { getDb, schema } from '@/lib/db'
import { ROLES } from '@/lib/db/schema'
import { requirePermission } from '@/lib/session'
import { ROLE_LABELS } from '@/lib/permissions'
import { changeRole, removeMember, revokeInvite } from '@/app/dashboard/actions/team'
import { InviteForm } from '@/components/dashboard/InviteForm'
import { buttonClass, inputClass, PageHeader, Panel, Pill, shortDate } from '@/components/dashboard/ui'

export const metadata: Metadata = { title: 'Team & access' }

export default async function TeamPage() {
  const me = await requirePermission('team')
  const db = getDb()
  const [members, invites] = await Promise.all([
    db.select().from(schema.user).orderBy(asc(schema.user.name)),
    db
      .select({ email: schema.invite.email, role: schema.invite.role, createdAt: schema.invite.createdAt, by: schema.user.name })
      .from(schema.invite)
      .leftJoin(schema.user, eq(schema.invite.invitedBy, schema.user.id))
      .orderBy(desc(schema.invite.createdAt)),
  ])

  return (
    <>
      <PageHeader
        eyebrow="Settings"
        title="Team & access"
        description="Only people listed here can sign in. Removing someone signs them out everywhere; their reports stay."
      />

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_22rem]">
        <Panel title={`Team (${members.length})`}>
          <ul className="divide-y divide-ink-600">
            {members.map((member) => {
              const self = member.id === me.id
              return (
                <li key={member.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">
                      {member.name || member.email} {self && <Pill>You</Pill>}
                    </p>
                    <p className="truncate text-xs text-bone-dim">
                      {member.email} · joined {shortDate(member.createdAt)}
                    </p>
                  </div>
                  {self ? (
                    <Pill tone="good">{ROLE_LABELS[member.role]}</Pill>
                  ) : (
                    <div className="flex items-center gap-2">
                      <form action={changeRole} className="flex items-center gap-2">
                        <input type="hidden" name="userId" value={member.id} />
                        <label htmlFor={`role-${member.id}`} className="sr-only">
                          Role for {member.email}
                        </label>
                        <select
                          id={`role-${member.id}`}
                          name="role"
                          defaultValue={member.role}
                          className={`${inputClass} mt-0 w-32 py-1 text-sm`}
                        >
                          {ROLES.map((role) => (
                            <option key={role} value={role}>
                              {ROLE_LABELS[role]}
                            </option>
                          ))}
                        </select>
                        <button type="submit" className={buttonClass.quiet}>
                          Save
                        </button>
                      </form>
                      <form action={removeMember}>
                        <input type="hidden" name="userId" value={member.id} />
                        <button type="submit" className={`${buttonClass.quiet} hover:text-blood-bright`}>
                          Remove
                        </button>
                      </form>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </Panel>

        <div className="space-y-6">
          <Panel title="Invite someone">
            <InviteForm />
          </Panel>

          {invites.length > 0 && (
            <Panel title="Waiting to sign in">
              <ul className="divide-y divide-ink-600 text-sm">
                {invites.map((invite) => (
                  <li key={invite.email} className="flex items-center justify-between gap-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate">{invite.email}</p>
                      <p className="text-xs text-bone-dim">
                        {ROLE_LABELS[invite.role]} · {shortDate(invite.createdAt)}
                        {invite.by && ` · by ${invite.by}`}
                      </p>
                    </div>
                    <form action={revokeInvite}>
                      <input type="hidden" name="email" value={invite.email} />
                      <button type="submit" className={buttonClass.quiet}>
                        Cancel
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      </div>
    </>
  )
}
