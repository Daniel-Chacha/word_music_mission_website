import type { Permission } from '@/lib/permissions'

/** Upload destinations. The first path segment decides who may upload there. */
export const UPLOAD_RULES = {
  content: {
    permission: 'content',
    contentTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'application/pdf'],
    maxBytes: 30 * 1024 * 1024,
  },
  shop: {
    permission: 'shop',
    contentTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
    maxBytes: 20 * 1024 * 1024,
  },
  // A few website photos per report, shrunk in the browser first (the full
  // set goes to Google Drive), so this stays small.
  reports: {
    permission: 'reports:file',
    contentTypes: ['image/jpeg', 'image/png', 'image/webp'],
    maxBytes: 4 * 1024 * 1024,
  },
} satisfies Record<string, { permission: Permission; contentTypes: string[]; maxBytes: number }>

export type UploadFolder = keyof typeof UPLOAD_RULES

export function uploadFolderOf(pathname: string): UploadFolder | null {
  const folder = pathname.split('/')[0]
  return folder in UPLOAD_RULES ? (folder as UploadFolder) : null
}

/**
 * A tidy, URL-safe file name that keeps its extension. `suffix` makes it
 * unguessable: nobody can find a file without being given its link.
 */
export function uploadPath(folder: UploadFolder, fileName: string, suffix = ''): string {
  const dot = fileName.lastIndexOf('.')
  const ext = dot > 0 ? fileName.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, '') : ''
  const stem = (dot > 0 ? fileName.slice(0, dot) : fileName)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
  return `${folder}/${stem || 'file'}${suffix ? `-${suffix}` : ''}${ext ? `.${ext}` : ''}`
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/**
 * Neon's storage endpoints look like
 * https://br-name-123.storage.c-2.us-east-2.aws.neon.tech; the region is in the host.
 */
export function storageRegionOf(endpoint: string): string | null {
  return /\.storage\.c-\d+\.([a-z0-9-]+)\.aws\.neon\.tech$/.exec(new URL(endpoint).hostname)?.[1] ?? null
}

/** Public buckets are read path-style: <endpoint>/<bucket>/<key>. */
export function publicObjectUrl(endpoint: string, bucket: string, key: string): string {
  const path = key.split('/').map(encodeURIComponent).join('/')
  return `${endpoint.replace(/\/$/, '')}/${encodeURIComponent(bucket)}/${path}`
}
