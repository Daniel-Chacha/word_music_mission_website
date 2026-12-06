import { describe, expect, it } from 'vitest'
import * as s from '@/lib/cms/schemas'
import { outreachItems } from '@/content/outreach'
import { posts } from '@/content/blog'
import { videos } from '@/content/videos'
import { albums } from '@/content/gallery'
import { devotionals, bibleStudies, sermons, memoryVerses, teachingNotes } from '@/content/word'
import { products } from '@/content/merch'
import { site } from '@/content/site'
import { ministry } from '@/content/ministry'
import { heroSlides } from '@/content/home'

// The dashboard saves through these schemas, and the site falls back to the
// files in content/ without a database. Both must describe the same shapes.
const cases: [string, { parse: (v: unknown) => unknown }, unknown[]][] = [
  ['outreach', s.outreachSchema, outreachItems],
  ['posts', s.postSchema, posts],
  ['videos', s.videoSchema, videos],
  ['albums', s.albumSchema, albums],
  ['devotionals', s.devotionalSchema, devotionals],
  ['bible studies', s.bibleStudySchema, bibleStudies],
  ['sermons', s.sermonSchema, sermons],
  ['memory verses', s.memoryVerseSchema, memoryVerses],
  ['teaching notes', s.teachingNoteSchema, teachingNotes],
  ['products', s.productSchema, products],
]

describe('content files match the dashboard schemas', () => {
  for (const [name, schema, items] of cases) {
    it(name, () => {
      for (const item of items) expect(() => schema.parse(item)).not.toThrow()
    })
  }

  it('site, ministry and home', () => {
    expect(() => s.siteSchema.parse(site)).not.toThrow()
    expect(() => s.ministrySchema.parse(ministry)).not.toThrow()
    expect(() => s.homeSchema.parse({ heroSlides })).not.toThrow()
  })
})
