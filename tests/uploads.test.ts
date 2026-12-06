import { describe, expect, it } from 'vitest'
import { publicObjectUrl, storageRegionOf, uploadPath } from '@/lib/uploads'

describe('uploadPath', () => {
  it('keeps the folder and extension and adds the suffix before the extension', () => {
    expect(uploadPath('content', 'Mission Day (1).JPG', 'ab12')).toBe('content/mission-day-1-ab12.jpg')
  })

  it('works without a suffix or an extension', () => {
    expect(uploadPath('shop', '???')).toBe('shop/file')
  })
})

describe('storageRegionOf', () => {
  it('reads the region from a Neon storage endpoint', () => {
    expect(storageRegionOf('https://br-winter-pond-aptw82ef.storage.c-2.us-east-2.aws.neon.tech')).toBe('us-east-2')
    expect(storageRegionOf('https://br-x.storage.c-7.eu-central-1.aws.neon.tech/')).toBe('eu-central-1')
  })

  it('returns null for anything else', () => {
    expect(storageRegionOf('https://example.com')).toBeNull()
  })
})

describe('publicObjectUrl', () => {
  it('builds a path-style URL', () => {
    expect(publicObjectUrl('https://br-x.storage.c-2.us-east-2.aws.neon.tech/', 'media', 'content/a b.jpg')).toBe(
      'https://br-x.storage.c-2.us-east-2.aws.neon.tech/media/content/a%20b.jpg',
    )
  })
})
