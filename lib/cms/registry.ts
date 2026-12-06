import type { z } from 'zod'
import * as schemas from './schemas'
import type { CollectionKey } from './collections'
import type { SettingKey } from './settings'
import type {
  Album,
  BibleStudy,
  BlogPost,
  Devotional,
  HomeContent,
  MemoryVerse,
  Ministry,
  OutreachItem,
  Product,
  Sermon,
  SiteConfig,
  TeachingNote,
  Video,
} from '@/content/types'
import { outreachItems } from '@/content/outreach'
import { posts } from '@/content/blog'
import { videos } from '@/content/videos'
import { albums } from '@/content/gallery'
import { bibleStudies, devotionals, memoryVerses, sermons, teachingNotes } from '@/content/word'
import { products } from '@/content/merch'
import { site } from '@/content/site'
import { ministry } from '@/content/ministry'
import { heroSlides } from '@/content/home'

export interface CollectionTypes {
  outreach: OutreachItem
  posts: BlogPost
  videos: Video
  albums: Album
  devotionals: Devotional
  bibleStudies: BibleStudy
  sermons: Sermon
  memoryVerses: MemoryVerse
  teachingNotes: TeachingNote
  products: Product
}

export interface SettingTypes {
  site: SiteConfig
  ministry: Ministry
  home: HomeContent
}

/** Schema each save is parsed with, and the file the site uses without a database. */
export const collectionRegistry: {
  [K in CollectionKey]: { schema: z.ZodType<CollectionTypes[K]>; fallback: CollectionTypes[K][] }
} = {
  outreach: { schema: schemas.outreachSchema, fallback: outreachItems },
  posts: { schema: schemas.postSchema, fallback: posts },
  videos: { schema: schemas.videoSchema, fallback: videos },
  albums: { schema: schemas.albumSchema, fallback: albums },
  devotionals: { schema: schemas.devotionalSchema, fallback: devotionals },
  bibleStudies: { schema: schemas.bibleStudySchema, fallback: bibleStudies },
  sermons: { schema: schemas.sermonSchema, fallback: sermons },
  memoryVerses: { schema: schemas.memoryVerseSchema, fallback: memoryVerses },
  teachingNotes: { schema: schemas.teachingNoteSchema, fallback: teachingNotes },
  products: { schema: schemas.productSchema, fallback: products },
}

export const settingRegistry: {
  [K in SettingKey]: { schema: z.ZodType<SettingTypes[K]>; fallback: SettingTypes[K] }
} = {
  site: { schema: schemas.siteSchema, fallback: site },
  ministry: { schema: schemas.ministrySchema, fallback: ministry },
  home: { schema: schemas.homeSchema, fallback: { heroSlides } },
}

export const collectionTag = (key: CollectionKey) => `cms:${key}`
export const settingTag = (key: SettingKey) => `setting:${key}`
export const REPORTS_TAG = 'visit-reports'
