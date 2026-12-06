import { z } from 'zod'
import type { ReportPhoto, ReportStatus, VisitKind } from '@/lib/db/schema'

export const VISIT_KIND_LABELS: Record<VisitKind, string> = {
  'school-mission': 'School mission',
  outreach: 'Outreach',
  camp: 'Camp',
  'follow-up': 'Follow-up visit',
  other: 'Other',
}

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  submitted: 'Awaiting review',
  approved: 'Approved',
  returned: 'Returned for changes',
}

export const REPORT_STATUS_TONES: Record<ReportStatus, 'warn' | 'good' | 'bad'> = {
  submitted: 'warn',
  approved: 'good',
  returned: 'bad',
}

const count = z
  .union([z.number(), z.string()])
  .transform((v) => (typeof v === 'string' ? (v.trim() === '' ? 0 : Number(v)) : v))
  .pipe(z.number({ error: 'Enter a number' }).int('Enter a whole number').min(0, 'Cannot be negative').max(1_000_000))

const text = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters`)

/** Only the best few go on the website; the full set lives in Google Drive. */
export const MAX_REPORT_PHOTOS = 3

const reportPhoto = z.object({
  src: z.url(),
  alt: text(200).min(1, 'Describe each photo in a few words'),
  // 0 only for photos from before sizes were recorded; those stay off the website.
  width: z.number().int().min(0),
  height: z.number().int().min(0),
})

/** Reports filed before photos had descriptions stored bare URLs. */
export function normalizePhotos(raw: unknown): ReportPhoto[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((p): ReportPhoto[] => {
    if (typeof p === 'string') return [{ src: p, alt: '', width: 0, height: 0 }]
    if (p && typeof p === 'object' && typeof (p as ReportPhoto).src === 'string') {
      const { src, alt, width, height } = p as Partial<ReportPhoto>
      return [{ src: src!, alt: alt ?? '', width: width ?? 0, height: height ?? 0 }]
    }
    return []
  })
}

export const reportSchema = z
  .object({
    kind: z.enum(['school-mission', 'outreach', 'camp', 'follow-up', 'other']),
    school: text(200).min(1, 'Say which school or place you visited'),
    location: text(200),
    visitDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Pick the date of the visit')
      .refine((d) => d <= new Date(Date.now() + 86_400_000).toISOString().slice(0, 10), 'The visit date is in the future'),
    firstVisit: z.boolean(),
    studentsReached: count,
    decisions: count,
    teamMembers: text(1000),
    contactPerson: text(500),
    summary: text(10_000).min(1, 'Describe what happened'),
    testimonies: text(10_000),
    challenges: text(10_000),
    followUp: text(10_000),
    photos: z.array(reportPhoto).max(MAX_REPORT_PHOTOS, `Up to ${MAX_REPORT_PHOTOS} photos: put the rest in Google Drive`),
  })
  .refine((r) => r.decisions <= r.studentsReached || r.studentsReached === 0, {
    message: 'Decisions cannot be more than the students reached',
    path: ['decisions'],
  })

export type ReportInput = z.input<typeof reportSchema>
export type ReportData = z.output<typeof reportSchema>

export const EMPTY_REPORT: ReportInput = {
  kind: 'school-mission',
  school: '',
  location: '',
  visitDate: '',
  firstVisit: false,
  studentsReached: 0,
  decisions: 0,
  teamMembers: '',
  contactPerson: '',
  summary: '',
  testimonies: '',
  challenges: '',
  followUp: '',
  photos: [],
}

/** Quotes a CSV cell, and defuses values a spreadsheet would run as a formula. */
export function csvCell(value: unknown): string {
  let text = value === null || value === undefined ? '' : String(value)
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export function toCsv(rows: unknown[][]): string {
  // BOM so Excel opens it as UTF-8.
  return '﻿' + rows.map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n'
}

/** The editable part of a stored report, for the edit form. */
export function reportToInput(report: ReportData): ReportInput {
  const input = {} as Record<string, unknown>
  for (const key of Object.keys(EMPTY_REPORT)) input[key] = report[key as keyof ReportData]
  input.photos = normalizePhotos(report.photos)
  return input as ReportInput
}
