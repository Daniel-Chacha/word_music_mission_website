import { handleUpload, type HandleUploadBody } from '@vercel/blob/client'
import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/session'
import { can } from '@/lib/permissions'
import { UPLOAD_RULES, uploadFolderOf } from '@/lib/uploads'

/**
 * Issues short-lived tokens so the browser uploads photos and PDFs straight
 * to Vercel Blob (files never pass through this function, so there is no
 * request-size limit). Only signed-in team members with the right role get one.
 */
export async function POST(request: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json(
      { error: 'Uploads are not set up yet (BLOB_READ_WRITE_TOKEN is missing).' },
      { status: 503 },
    )
  }

  const body = (await request.json()) as HandleUploadBody

  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        const user = await getCurrentUser()
        const folder = uploadFolderOf(pathname)
        if (!user || !folder) throw new Error('Not allowed to upload')

        const rule = UPLOAD_RULES[folder]
        if (!can(user.role, rule.permission)) throw new Error('Not allowed to upload')

        return {
          allowedContentTypes: rule.contentTypes,
          maximumSizeInBytes: rule.maxBytes,
          // Unguessable names: nobody can find a file without being given its link.
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({ userId: user.id }),
        }
      },
    })
    return NextResponse.json(result)
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 })
  }
}
