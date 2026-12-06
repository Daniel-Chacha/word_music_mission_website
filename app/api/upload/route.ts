import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/session'
import { can } from '@/lib/permissions'
import { UPLOAD_RULES, type UploadFolder } from '@/lib/uploads'
import { createUploadTicket, isStorageConfigured } from '@/lib/storage'

/**
 * Hands out short-lived upload permissions so the browser sends photos and
 * PDFs straight to Neon Object Storage (no function request-size limit).
 * Only signed-in team members with the right role get one.
 */
export async function POST(request: Request) {
  if (!isStorageConfigured()) {
    return NextResponse.json(
      { error: 'Uploads are not set up yet (the NEON_STORAGE_* settings are missing).' },
      { status: 503 },
    )
  }

  const body = (await request.json().catch(() => ({}))) as {
    folder?: unknown
    fileName?: unknown
    contentType?: unknown
    size?: unknown
  }
  const { folder, fileName, contentType, size } = body
  if (typeof folder !== 'string' || !(folder in UPLOAD_RULES) || typeof fileName !== 'string') {
    return NextResponse.json({ error: 'Not allowed to upload' }, { status: 400 })
  }
  const rule = UPLOAD_RULES[folder as UploadFolder]

  const user = await getCurrentUser()
  if (!user || !can(user.role, rule.permission)) {
    return NextResponse.json({ error: 'Not allowed to upload' }, { status: 403 })
  }
  if (typeof contentType !== 'string' || !(rule.contentTypes as string[]).includes(contentType)) {
    return NextResponse.json({ error: 'That content type is not allowed here.' }, { status: 400 })
  }
  // Checked here for a friendly message; the storage policy enforces it regardless.
  if (typeof size !== 'number' || size > rule.maxBytes) {
    return NextResponse.json({ error: 'That file is too large.' }, { status: 400 })
  }

  return NextResponse.json(await createUploadTicket(folder as UploadFolder, fileName, contentType))
}
