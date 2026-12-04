'use server'

import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { getDb, schema } from '@/lib/db'
import { ORDER_STATUSES, type OrderStatus } from '@/lib/db/schema'
import { requirePermission } from '@/lib/session'

export async function updateOrder(formData: FormData): Promise<void> {
  await requirePermission('shop')
  const reference = String(formData.get('reference') ?? '')
  const status = String(formData.get('status') ?? '') as OrderStatus
  const notes = String(formData.get('notes') ?? '').slice(0, 2000)
  if (!reference || !ORDER_STATUSES.includes(status)) return

  await getDb()
    .update(schema.shopOrder)
    .set({ status, notes, updatedAt: new Date() })
    .where(eq(schema.shopOrder.reference, reference))
  revalidatePath('/dashboard/orders')
}
