import { options, type Field } from './fields'

/**
 * Every list on the public site that the team edits from the dashboard.
 * Plain data, so it can be passed to client components. Schemas and the
 * fallback files live in lib/cms/registry.ts (server only).
 */

export const OUTREACH_LABELS = {
  'upcoming-visit': 'Upcoming Visit',
  'mission-report': 'Mission Report',
  'prayer-request': 'Prayer Request',
  testimony: 'Testimony',
}

export const VIDEO_LABELS = {
  'school-mission': 'School Missions',
  testimony: 'Testimonies',
  worship: 'Worship',
  interview: 'Interviews',
  documentary: 'Documentaries',
}

export const ALBUM_LABELS = {
  school: 'School missions',
  camp: 'Camps',
  prayer: 'Prayer',
  counseling: 'Counselling',
  testimony: 'Testimonies',
}

export const PRODUCT_LABELS = {
  apparel: 'Apparel',
  accessory: 'Accessories',
  book: 'Books',
}

export type CollectionKey =
  | 'outreach'
  | 'posts'
  | 'videos'
  | 'albums'
  | 'devotionals'
  | 'bibleStudies'
  | 'sermons'
  | 'memoryVerses'
  | 'teachingNotes'
  | 'products'

export type CollectionGroup = 'content' | 'word' | 'shop'

export interface CollectionDef {
  key: CollectionKey
  group: CollectionGroup
  label: string
  singular: string
  description: string
  fields: Field[]
  /** Field that identifies an entry in its URL. */
  keyField: 'slug' | 'week'
  /** Field the slug is generated from when left blank. */
  titleField: string
  /** Field the list is sorted by, newest first. */
  dateField?: string
  /** Public page for an entry, with :slug in place of the key. */
  publicPath?: string
  /** Starting values for a new entry. */
  empty: Record<string, unknown>
}

const slugField: Field = {
  name: 'slug',
  label: 'Web address',
  kind: 'slug',
  help: 'The end of the page link. Leave blank to make one from the title. Changing it later breaks links people have shared.',
}

const photoNote =
  'Describe what is happening in the photo. Blind visitors and search engines read this.'

export const collections: CollectionDef[] = [
  {
    key: 'outreach',
    group: 'content',
    label: 'Outreach',
    singular: 'outreach post',
    description: 'Upcoming visits, mission reports, prayer requests and testimonies.',
    keyField: 'slug',
    titleField: 'title',
    dateField: 'date',
    publicPath: '/outreach/:slug',
    empty: { category: 'upcoming-visit', body: [] },
    fields: [
      { name: 'title', label: 'Title', kind: 'text', required: true },
      slugField,
      { name: 'category', label: 'Category', kind: 'select', options: options(OUTREACH_LABELS) },
      { name: 'date', label: 'Date', kind: 'date', required: true, help: 'For an upcoming visit, the day of the visit.' },
      { name: 'location', label: 'Location', kind: 'text', help: 'School or town, if any.' },
      { name: 'excerpt', label: 'Summary', kind: 'textarea', required: true, help: 'One or two sentences shown in the list.' },
      { name: 'body', label: 'Full story', kind: 'paragraphs' },
      { name: 'image', label: 'Photo', kind: 'image', help: photoNote },
    ],
  },
  {
    key: 'posts',
    group: 'content',
    label: 'Blog',
    singular: 'blog post',
    description: 'Articles, reflections and stories from the team.',
    keyField: 'slug',
    titleField: 'title',
    dateField: 'date',
    publicPath: '/blog/:slug',
    empty: { body: '', tags: [] },
    fields: [
      { name: 'title', label: 'Title', kind: 'text', required: true },
      slugField,
      { name: 'author', label: 'Author', kind: 'text', required: true },
      { name: 'date', label: 'Date', kind: 'date', required: true },
      { name: 'excerpt', label: 'Summary', kind: 'textarea', required: true, help: 'Shown in the list and when the post is shared.' },
      { name: 'cover', label: 'Cover photo', kind: 'image', help: photoNote },
      {
        name: 'body',
        label: 'Post',
        kind: 'markdown',
        required: true,
        help: 'Leave a blank line between paragraphs. **bold**, *italic*, ## Heading, > quote, - list, [link text](https://…).',
      },
      { name: 'tags', label: 'Tags', kind: 'lines', help: 'One per line.' },
    ],
  },
  {
    key: 'videos',
    group: 'content',
    label: 'Videos',
    singular: 'video',
    description: 'Upload to the YouTube channel first, then paste the link here.',
    keyField: 'slug',
    titleField: 'title',
    dateField: 'date',
    publicPath: '/gallery/videos/:slug',
    empty: { category: 'school-mission', featured: false },
    fields: [
      { name: 'youtubeId', label: 'YouTube link', kind: 'youtube', required: true, help: 'Paste the link from YouTube (Share → Copy link).' },
      { name: 'title', label: 'Title', kind: 'text', required: true },
      slugField,
      { name: 'category', label: 'Category', kind: 'select', options: options(VIDEO_LABELS) },
      { name: 'date', label: 'Date', kind: 'date', required: true },
      { name: 'school', label: 'School', kind: 'text' },
      { name: 'description', label: 'Description', kind: 'textarea' },
      { name: 'featured', label: 'Feature on the home page', kind: 'checkbox' },
    ],
  },
  {
    key: 'albums',
    group: 'content',
    label: 'Photo albums',
    singular: 'album',
    description: 'Photo albums in the gallery.',
    keyField: 'slug',
    titleField: 'title',
    dateField: 'date',
    publicPath: '/gallery/:slug',
    empty: { category: 'school', photos: [] },
    fields: [
      { name: 'title', label: 'Title', kind: 'text', required: true },
      slugField,
      { name: 'category', label: 'Category', kind: 'select', options: options(ALBUM_LABELS) },
      { name: 'date', label: 'Date', kind: 'date', required: true },
      { name: 'description', label: 'Description', kind: 'textarea' },
      { name: 'cover', label: 'Cover photo', kind: 'image', required: true, help: photoNote },
      { name: 'photos', label: 'Photos', kind: 'images', help: 'Select several at once. Add a description to each.' },
    ],
  },
  {
    key: 'devotionals',
    group: 'word',
    label: 'Devotionals',
    singular: 'devotional',
    description: 'The daily word for students. The newest one shows as today’s.',
    keyField: 'slug',
    titleField: 'title',
    dateField: 'date',
    publicPath: '/word/devotionals/:slug',
    empty: { body: [] },
    fields: [
      { name: 'title', label: 'Title', kind: 'text', required: true },
      slugField,
      { name: 'date', label: 'Date', kind: 'date', required: true },
      { name: 'verseRef', label: 'Verse reference', kind: 'text', required: true, help: 'For example: Psalm 119:105' },
      { name: 'verseText', label: 'Verse text', kind: 'textarea', required: true },
      { name: 'body', label: 'Devotional', kind: 'paragraphs' },
      { name: 'prayer', label: 'Prayer', kind: 'textarea' },
    ],
  },
  {
    key: 'bibleStudies',
    group: 'word',
    label: 'Bible studies',
    singular: 'Bible study',
    description: 'Studies in sections, optionally grouped into a series.',
    keyField: 'slug',
    titleField: 'title',
    publicPath: '/word/bible-studies/:slug',
    empty: { scriptures: [], sections: [] },
    fields: [
      { name: 'title', label: 'Title', kind: 'text', required: true },
      slugField,
      { name: 'series', label: 'Series', kind: 'text' },
      { name: 'summary', label: 'Summary', kind: 'textarea' },
      { name: 'scriptures', label: 'Scriptures', kind: 'lines', help: 'One reference per line.' },
      {
        name: 'sections',
        label: 'Sections',
        kind: 'list',
        itemLabel: 'section',
        titleField: 'heading',
        empty: { heading: '', body: [] },
        fields: [
          { name: 'heading', label: 'Heading', kind: 'text', required: true },
          { name: 'body', label: 'Text', kind: 'paragraphs' },
        ],
      },
    ],
  },
  {
    key: 'sermons',
    group: 'word',
    label: 'Sermons',
    singular: 'sermon',
    description: 'Sermon summaries with a YouTube recording or audio link.',
    keyField: 'slug',
    titleField: 'title',
    dateField: 'date',
    empty: {},
    fields: [
      { name: 'title', label: 'Title', kind: 'text', required: true },
      slugField,
      { name: 'preacher', label: 'Preacher', kind: 'text', required: true },
      { name: 'date', label: 'Date', kind: 'date', required: true },
      { name: 'summary', label: 'Summary', kind: 'textarea' },
      { name: 'youtubeId', label: 'YouTube link', kind: 'youtube' },
      { name: 'audioUrl', label: 'Audio link', kind: 'url' },
    ],
  },
  {
    key: 'memoryVerses',
    group: 'word',
    label: 'Memory verses',
    singular: 'memory verse',
    description: 'One verse a week. The latest week shows on the site.',
    keyField: 'week',
    titleField: 'reference',
    dateField: 'week',
    empty: {},
    fields: [
      { name: 'week', label: 'Week', kind: 'week', required: true },
      { name: 'reference', label: 'Reference', kind: 'text', required: true },
      { name: 'text', label: 'Verse text', kind: 'textarea', required: true },
    ],
  },
  {
    key: 'teachingNotes',
    group: 'word',
    label: 'Teaching notes',
    singular: 'teaching note',
    description: 'Downloadable PDFs.',
    keyField: 'slug',
    titleField: 'title',
    empty: {},
    fields: [
      { name: 'title', label: 'Title', kind: 'text', required: true },
      slugField,
      { name: 'description', label: 'Description', kind: 'textarea' },
      { name: 'fileUrl', label: 'PDF', kind: 'file', accept: 'application/pdf', required: true },
      { name: 'fileSizeLabel', label: 'File size', kind: 'text', help: 'Filled in when you upload. For example: 1.2 MB' },
      { name: 'pages', label: 'Pages', kind: 'number' },
    ],
  },
  {
    key: 'products',
    group: 'shop',
    label: 'Products',
    singular: 'product',
    description: 'Merchandise in the shop, with sizes, prices and stock.',
    keyField: 'slug',
    titleField: 'name',
    publicPath: '/merch/:slug',
    empty: {
      category: 'apparel',
      details: [],
      images: [],
      featured: false,
      variants: [{ id: 'one', label: 'One size', priceCents: 0, inStock: true }],
    },
    fields: [
      { name: 'name', label: 'Name', kind: 'text', required: true },
      slugField,
      { name: 'category', label: 'Category', kind: 'select', options: options(PRODUCT_LABELS) },
      { name: 'description', label: 'Description', kind: 'textarea' },
      { name: 'details', label: 'Details', kind: 'lines', help: 'One per line, e.g. "100% cotton".' },
      { name: 'images', label: 'Photos', kind: 'images', required: true, help: 'The first photo is the main one.' },
      {
        name: 'variants',
        label: 'Sizes and prices',
        kind: 'list',
        itemLabel: 'size or option',
        titleField: 'label',
        empty: { id: '', label: '', priceCents: 0, inStock: true },
        fields: [
          { name: 'label', label: 'Label', kind: 'text', required: true, help: 'What customers see, e.g. "Medium".' },
          { name: 'id', label: 'Code', kind: 'slug', help: 'Short code used in orders, e.g. "m". Leave blank to make one from the label.' },
          { name: 'priceCents', label: 'Price (KES)', kind: 'money', required: true },
          { name: 'inStock', label: 'In stock', kind: 'checkbox' },
        ],
      },
      { name: 'featured', label: 'Feature on the shop front', kind: 'checkbox' },
    ],
  },
]

export function getCollectionDef(key: string): CollectionDef | undefined {
  return collections.find((c) => c.key === key)
}

export const GROUP_LABELS: Record<CollectionGroup, string> = {
  content: 'Site content',
  word: 'The Word',
  shop: 'Shop',
}
