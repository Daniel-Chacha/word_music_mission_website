import { z } from 'zod'

/**
 * Runtime mirrors of content/types.ts. Every save from the dashboard is
 * parsed with these before it reaches the database, so the public pages can
 * trust what they read. tests/cms.test.ts checks that the files in content/
 * pass them too, which keeps the two definitions in step.
 */

const text = z.string().trim()
const required = (label: string) => text.min(1, `${label} is required`)
const isoDate = text.regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a date (YYYY-MM-DD)')
const slug = text.regex(
  /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
  'Use lowercase letters, numbers and hyphens only',
)
const optionalText = text.optional().transform((v) => (v ? v : undefined))
const url = text.refine(
  (v) => v.startsWith('/') || /^https?:\/\//.test(v),
  'Use a full link (https://…) or a path starting with /',
)
const optionalUrl = z
  .union([url, z.literal('')])
  .optional()
  .transform((v) => (v ? v : undefined))

export const photoSchema = z.object({
  src: url,
  alt: text,
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  caption: optionalText,
})

const socialsSchema = z.object({
  facebook: optionalUrl,
  instagram: optionalUrl,
  tiktok: optionalUrl,
  youtube: optionalUrl,
  x: optionalUrl,
})

const paragraphs = z.array(text).transform((list) => list.filter(Boolean))

export const youtubeIdSchema = text.regex(/^[\w-]{11}$/, 'Paste a YouTube link or 11-character video ID')

// --- Collections -----------------------------------------------------------

export const outreachSchema = z.object({
  slug,
  title: required('Title'),
  category: z.enum(['upcoming-visit', 'mission-report', 'prayer-request', 'testimony']),
  date: isoDate,
  excerpt: required('Excerpt'),
  body: paragraphs,
  location: optionalText,
  image: photoSchema.optional(),
})

export const postSchema = z.object({
  slug,
  title: required('Title'),
  date: isoDate,
  author: required('Author'),
  excerpt: required('Excerpt'),
  body: required('Body'),
  cover: photoSchema.optional(),
  tags: z
    .array(text)
    .optional()
    .transform((list) => list?.filter(Boolean)),
})

export const videoSchema = z.object({
  slug,
  youtubeId: youtubeIdSchema,
  title: required('Title'),
  description: text,
  category: z.enum(['school-mission', 'testimony', 'worship', 'interview', 'documentary']),
  date: isoDate,
  school: optionalText,
  featured: z.boolean().optional(),
})

export const albumSchema = z.object({
  slug,
  title: required('Title'),
  description: text,
  date: isoDate,
  category: z.enum(['school', 'camp', 'prayer', 'counseling', 'testimony']),
  cover: photoSchema,
  photos: z.array(photoSchema),
})

export const devotionalSchema = z.object({
  slug,
  title: required('Title'),
  date: isoDate,
  verseRef: required('Verse reference'),
  verseText: required('Verse text'),
  body: paragraphs,
  prayer: optionalText,
})

export const bibleStudySchema = z.object({
  slug,
  title: required('Title'),
  series: optionalText,
  summary: text,
  scriptures: paragraphs,
  sections: z.array(z.object({ heading: required('Heading'), body: paragraphs })),
})

export const sermonSchema = z.object({
  slug,
  title: required('Title'),
  preacher: required('Preacher'),
  date: isoDate,
  summary: text,
  youtubeId: z
    .union([youtubeIdSchema, z.literal('')])
    .optional()
    .transform((v) => (v ? v : undefined)),
  audioUrl: optionalUrl,
})

export const memoryVerseSchema = z.object({
  reference: required('Reference'),
  text: required('Verse text'),
  week: text.regex(/^\d{4}-W\d{2}$/, 'Use an ISO week such as 2026-W49'),
})

export const teachingNoteSchema = z.object({
  slug,
  title: required('Title'),
  description: text,
  fileUrl: url,
  fileSizeLabel: text,
  pages: z.number().int().positive().optional(),
})

export const productSchema = z.object({
  slug,
  name: required('Name'),
  category: z.enum(['apparel', 'accessory', 'book']),
  description: text,
  details: paragraphs,
  images: z.array(photoSchema).min(1, 'Add at least one photo'),
  variants: z
    .array(
      z.object({
        id: slug,
        label: required('Variant label'),
        priceCents: z.number().int().nonnegative(),
        inStock: z.boolean(),
      }),
    )
    .min(1, 'Add at least one size or option')
    .refine(
      (variants) => new Set(variants.map((v) => v.id)).size === variants.length,
      'Each variant needs a different ID',
    ),
  featured: z.boolean().optional(),
})

// --- Single documents --------------------------------------------------------

export const siteSchema = z.object({
  name: required('Name'),
  shortName: required('Short name'),
  tagline: required('Tagline'),
  missionStatement: required('Mission statement'),
  url,
  contact: z.object({
    whatsapp: text,
    phone: text,
    email: text.pipe(z.email('Use a valid email address')),
    location: text,
  }),
  socials: socialsSchema,
  socialNames: z
    .object({
      facebook: optionalText,
      instagram: optionalText,
      tiktok: optionalText,
      youtube: optionalText,
      x: optionalText,
    })
    .optional(),
  giving: z.object({
    message: text,
    mpesa: z.object({
      paybill: optionalText,
      account: optionalText,
      tillNumber: optionalText,
      sendMoneyPhone: optionalText,
    }),
    bank: z.object({
      bankName: text,
      branch: text,
      accountName: text,
      accountNumber: text,
      swiftCode: optionalText,
    }),
    internationalNote: text,
  }),
  nav: z.array(z.object({ label: text, href: text })),
})

export const ministrySchema = z.object({
  vision: text,
  mission: text,
  values: z.array(z.object({ title: required('Title'), description: text })),
  story: paragraphs,
  stats: z.array(
    z.object({
      label: required('Label'),
      value: z.number().int().nonnegative(),
      suffix: optionalText,
      note: optionalText,
      source: z
        .union([z.enum(['schools', 'students', 'decisions']), z.literal('')])
        .optional()
        .transform((v) => (v ? v : undefined)),
    }),
  ),
  team: z.array(
    z.object({
      name: required('Name'),
      role: text,
      bio: text,
      photo: photoSchema.optional(),
      socials: socialsSchema.optional(),
    }),
  ),
})

export const homeSchema = z.object({
  heroSlides: z.array(photoSchema),
})
