import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'

// ---------------------------------------------------------------------------
// Better Auth tables. Property names are what Better Auth expects; column
// names are snake_case in the database.
// ---------------------------------------------------------------------------

export const ROLES = ['admin', 'editor', 'reporter'] as const
export type Role = (typeof ROLES)[number]

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  role: text('role').$type<Role>().notNull().default('reporter'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expires_at').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
})

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: timestamp('access_token_expires_at'),
  refreshTokenExpiresAt: timestamp('refresh_token_expires_at'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

// ---------------------------------------------------------------------------
// Team access. Only an invited email can create an account.
// ---------------------------------------------------------------------------

export const invite = pgTable('invite', {
  email: text('email').primaryKey(),
  role: text('role').$type<Role>().notNull(),
  invitedBy: text('invited_by').references(() => user.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

// ---------------------------------------------------------------------------
// Site content. Every list on the public site (news, blog, videos, albums,
// devotionals, products…) is a collection of entries; the shape of `data` is
// checked against the collection's schema in lib/cms/collections.ts.
// ---------------------------------------------------------------------------

export const entry = pgTable(
  'entry',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    collection: text('collection').notNull(),
    slug: text('slug').notNull(),
    data: jsonb('data').notNull(),
    published: boolean('published').notNull().default(true),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
    updatedBy: text('updated_by').references(() => user.id, { onDelete: 'set null' }),
  },
  (t) => [uniqueIndex('entry_collection_slug').on(t.collection, t.slug)],
)

/** Single documents: site details, ministry info, home page. */
export const setting = pgTable('setting', {
  key: text('key').primaryKey(),
  data: jsonb('data').notNull(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
  updatedBy: text('updated_by').references(() => user.id, { onDelete: 'set null' }),
})

// ---------------------------------------------------------------------------
// Internal reporting on school and outreach visits. Never shown publicly;
// approved reports add to the public impact figures.
// ---------------------------------------------------------------------------

export const REPORT_STATUSES = ['submitted', 'approved', 'returned'] as const
export type ReportStatus = (typeof REPORT_STATUSES)[number]

export const VISIT_KINDS = ['school-mission', 'outreach', 'camp', 'follow-up', 'other'] as const
export type VisitKind = (typeof VISIT_KINDS)[number]

export const visitReport = pgTable(
  'visit_report',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    kind: text('kind').$type<VisitKind>().notNull().default('school-mission'),
    school: text('school').notNull(),
    location: text('location').notNull().default(''),
    visitDate: date('visit_date').notNull(),
    /** First time the ministry has visited this school: counts towards "schools visited". */
    firstVisit: boolean('first_visit').notNull().default(false),
    studentsReached: integer('students_reached').notNull().default(0),
    decisions: integer('decisions').notNull().default(0),
    teamMembers: text('team_members').notNull().default(''),
    contactPerson: text('contact_person').notNull().default(''),
    summary: text('summary').notNull().default(''),
    testimonies: text('testimonies').notNull().default(''),
    challenges: text('challenges').notNull().default(''),
    followUp: text('follow_up').notNull().default(''),
    photos: jsonb('photos').$type<string[]>().notNull().default([]),
    status: text('status').$type<ReportStatus>().notNull().default('submitted'),
    reviewNote: text('review_note').notNull().default(''),
    authorId: text('author_id').references(() => user.id, { onDelete: 'set null' }),
    reviewedBy: text('reviewed_by').references(() => user.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (t) => [index('visit_report_date').on(t.visitDate), index('visit_report_status').on(t.status)],
)

// ---------------------------------------------------------------------------
// Shop orders. The emailed copy stays the customer's record; this table lets
// the team track each order through to delivery.
// ---------------------------------------------------------------------------

export const ORDER_STATUSES = ['new', 'confirmed', 'paid', 'delivered', 'cancelled'] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const shopOrder = pgTable('shop_order', {
  reference: text('reference').primaryKey(),
  customer: jsonb('customer').notNull(),
  lines: jsonb('lines').notNull(),
  totalCents: integer('total_cents').notNull(),
  status: text('status').$type<OrderStatus>().notNull().default('new'),
  notes: text('notes').notNull().default(''),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})
