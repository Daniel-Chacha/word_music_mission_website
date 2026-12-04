'use client'

import { upload } from '@vercel/blob/client'
import { uploadPath, type UploadFolder } from '@/lib/uploads'
import type { Photo } from '@/content/types'

/** Sends a file straight from the browser to Vercel Blob. */
export async function uploadFile(
  folder: UploadFolder,
  file: File,
  onProgress?: (percentage: number) => void,
): Promise<{ url: string; size: number }> {
  const result = await upload(uploadPath(folder, file.name), file, {
    access: 'public',
    handleUploadUrl: '/api/upload',
    multipart: file.size > 8 * 1024 * 1024,
    onUploadProgress: onProgress ? ({ percentage }) => onProgress(percentage) : undefined,
  })
  return { url: result.url, size: file.size }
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
  if (/not set up|BLOB_READ_WRITE_TOKEN|503/i.test(message)) {
    return 'Uploads are not set up yet. Ask an admin to add BLOB_READ_WRITE_TOKEN.'
  }
  if (/content type|not allowed/i.test(message)) return 'That type of file cannot be uploaded here.'
  if (/size|too large|maximum/i.test(message)) return 'That file is too large.'
  return `Upload failed: ${message}`
}
