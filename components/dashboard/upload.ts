'use client'

import type { UploadFolder } from '@/lib/uploads'
import type { Photo } from '@/content/types'

type UploadTicket = { url: string; fields: Record<string, string>; publicUrl: string }

/** Pulls the reason out of an S3-style XML error, e.g. "EntityTooLarge". */
function storageError(xml: string): string {
  const code = /<Code>([^<]+)<\/Code>/.exec(xml)?.[1]
  return code === 'EntityTooLarge' ? 'File too large' : (code ?? 'storage refused the file')
}

/** Sends a file straight from the browser to Neon Object Storage. */
export async function uploadFile(
  folder: UploadFolder,
  file: File,
  onProgress?: (percentage: number) => void,
): Promise<{ url: string; size: number }> {
  const response = await fetch('/api/upload', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ folder, fileName: file.name, contentType: file.type, size: file.size }),
  })
  const ticket = (await response.json().catch(() => ({}))) as Partial<UploadTicket> & { error?: string }
  if (!response.ok || !ticket.url || !ticket.fields || !ticket.publicUrl) {
    throw new Error(ticket.error ?? `${response.status}`)
  }

  const form = new FormData()
  for (const [name, value] of Object.entries(ticket.fields)) form.append(name, value)
  form.append('file', file) // must come last

  // XHR rather than fetch: it reports upload progress.
  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', ticket.url!)
    if (onProgress) {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100))
      }
    }
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(storageError(xhr.responseText)))
    xhr.onerror = () => reject(new Error('the connection to storage failed'))
    xhr.send(form)
  })

  return { url: ticket.publicUrl, size: file.size }
}

/** Real pixel size of an image, which next/image needs to lay it out. */
export function readImageSize(src: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new window.Image()
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight })
    img.onerror = () => reject(new Error('That link did not load as an image.'))
    img.src = src
  })
}

export async function uploadPhoto(
  folder: UploadFolder,
  file: File,
  onProgress?: (percentage: number) => void,
): Promise<Photo> {
  const local = URL.createObjectURL(file)
  try {
    const [{ width, height }, { url }] = await Promise.all([
      readImageSize(local),
      uploadFile(folder, file, onProgress),
    ])
    return { src: url, alt: '', width, height }
  } finally {
    URL.revokeObjectURL(local)
  }
}

export function uploadErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  if (/not set up|NEON_STORAGE|503/i.test(message)) {
    return 'Uploads are not set up yet. Ask an admin to add the NEON_STORAGE_* settings.'
  }
  if (/content type|not allowed/i.test(message)) return 'That type of file cannot be uploaded here.'
  if (/size|too large|maximum/i.test(message)) return 'That file is too large.'
  return `Upload failed: ${message}`
}

/**
 * Phone photos are 3–8 MB; the website never shows them wider than about
 * 1600px. Re-encoding in the browser before upload keeps storage small (a few
 * hundred KB each) and the upload quick on mobile data.
 */
export async function shrinkPhoto(
  file: File,
  maxEdge = 1600,
): Promise<{ file: File; width: number; height: number }> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => {
    throw new Error('That file did not open as a photo.')
  })
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height))
  const width = Math.round(bitmap.width * scale)
  const height = Math.round(bitmap.height * scale)

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()

  const encode = (type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.82))
  // Browsers that cannot write WebP quietly hand back a PNG instead; use JPEG then.
  let blob = await encode('image/webp')
  if (blob?.type !== 'image/webp') blob = await encode('image/jpeg')
  if (!blob) throw new Error('That photo could not be prepared for upload.')

  const ext = blob.type === 'image/webp' ? 'webp' : 'jpg'
  const name = file.name.replace(/\.[^.]*$/, '') + `.${ext}`
  return { file: new File([blob], name, { type: blob.type }), width, height }
}
