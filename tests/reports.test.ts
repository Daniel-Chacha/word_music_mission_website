import { describe, expect, it } from 'vitest'
import { EMPTY_REPORT, MAX_REPORT_PHOTOS, normalizePhotos, reportSchema } from '@/lib/reports'

const base = { ...EMPTY_REPORT, school: 'Kabete', visitDate: '2026-01-10', summary: 'We preached.' }
const photo = (n: number) => ({ src: `https://x.test/${n}.webp`, alt: `Photo ${n}`, width: 1600, height: 1200 })

describe('report photos', () => {
  it(`accepts up to ${MAX_REPORT_PHOTOS} described photos`, () => {
    const photos = Array.from({ length: MAX_REPORT_PHOTOS }, (_, i) => photo(i))
    expect(reportSchema.safeParse({ ...base, photos }).success).toBe(true)
  })

  it('refuses more, pointing to Google Drive', () => {
    const photos = Array.from({ length: MAX_REPORT_PHOTOS + 1 }, (_, i) => photo(i))
    const result = reportSchema.safeParse({ ...base, photos })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toMatch(/Google Drive/)
  })

  it('needs a description for each photo', () => {
    const result = reportSchema.safeParse({ ...base, photos: [{ ...photo(1), alt: ' ' }] })
    expect(result.error?.issues[0].path).toEqual(['photos', 0, 'alt'])
  })

  it('reads photos stored as bare URLs by older reports', () => {
    expect(normalizePhotos(['https://x.test/a.jpg', photo(2), 7, null])).toEqual([
      { src: 'https://x.test/a.jpg', alt: '', width: 0, height: 0 },
      photo(2),
    ])
    expect(normalizePhotos(undefined)).toEqual([])
  })
})
