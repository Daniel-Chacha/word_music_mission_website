'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { deleteReport } from '@/app/dashboard/actions/reports'
import { buttonClass } from '@/components/dashboard/ui'

export function DeleteReportButton({ id }: { id: string }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  return (
    <button
      type="button"
      className={buttonClass.danger}
      disabled={pending}
      onClick={() => {
        if (!window.confirm('Delete this report? This cannot be undone.')) return
        startTransition(async () => {
          const { ok } = await deleteReport(id)
          if (ok) router.replace('/dashboard/reports')
        })
      }}
    >
      {pending ? 'Deleting…' : 'Delete report'}
    </button>
  )
}
