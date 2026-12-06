import 'server-only'
import { randomBytes } from 'node:crypto'
import { S3Client } from '@aws-sdk/client-s3'
import { createPresignedPost } from '@aws-sdk/s3-presigned-post'
import { publicObjectUrl, storageRegionOf, uploadPath, UPLOAD_RULES, type UploadFolder } from '@/lib/uploads'

/*
 * Neon Object Storage (S3-compatible). Own variable names, not AWS_*: Vercel
 * reserves those, and any other AWS SDK in the app would pick them up.
 */
function config() {
  const endpoint = process.env.NEON_STORAGE_ENDPOINT
  const bucket = process.env.NEON_STORAGE_BUCKET
  const accessKeyId = process.env.NEON_STORAGE_ACCESS_KEY_ID
  const secretAccessKey = process.env.NEON_STORAGE_SECRET_ACCESS_KEY
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) return null
  const region = process.env.NEON_STORAGE_REGION || storageRegionOf(endpoint) || 'us-east-2'
  return { endpoint: endpoint.replace(/\/$/, ''), bucket, accessKeyId, secretAccessKey, region }
}

export function isStorageConfigured(): boolean {
  return config() !== null
}

let client: S3Client | undefined

function s3(cfg: NonNullable<ReturnType<typeof config>>): S3Client {
  client ??= new S3Client({
    endpoint: cfg.endpoint,
    region: cfg.region,
    credentials: { accessKeyId: cfg.accessKeyId, secretAccessKey: cfg.secretAccessKey },
    forcePathStyle: true, // Neon only serves path-style requests
    requestChecksumCalculation: 'WHEN_REQUIRED',
  })
  return client
}

export type UploadTicket = {
  /** Where the browser POSTs the file, with `fields` first and the file last. */
  url: string
  fields: Record<string, string>
  /** Where the file can be read once uploaded (the bucket is public-read). */
  publicUrl: string
}

/**
 * A one-off, ten-minute permission for the browser to upload one file to one
 * key. The policy pins the content type and caps the size, so storage itself
 * refuses anything else; files never pass through our functions.
 */
export async function createUploadTicket(
  folder: UploadFolder,
  fileName: string,
  contentType: string,
): Promise<UploadTicket> {
  const cfg = config()
  if (!cfg) throw new Error('Storage is not configured')
  const key = uploadPath(folder, fileName, randomBytes(8).toString('hex'))
  const { url, fields } = await createPresignedPost(s3(cfg), {
    Bucket: cfg.bucket,
    Key: key,
    Conditions: [
      ['content-length-range', 1, UPLOAD_RULES[folder].maxBytes],
      ['eq', '$Content-Type', contentType],
    ],
    Fields: {
      'Content-Type': contentType,
      // Uploaded names are unique, so a file at a URL never changes.
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
    Expires: 600,
  })
  return { url, fields, publicUrl: publicObjectUrl(cfg.endpoint, cfg.bucket, key) }
}
