'use client'

import { useId, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { saveReport } from '@/app/dashboard/actions/reports'
import { MAX_REPORT_PHOTOS, VISIT_KIND_LABELS, type ReportInput } from '@/lib/reports'
import type { FieldErrors } from '@/lib/cms/fields'
import { buttonClass, inputClass, labelClass, Notice } from '@/components/dashboard/ui'
import { shrinkPhoto, uploadErrorMessage, uploadFile } from '@/components/dashboard/upload'

export function ReportForm({ id, initial }: { id: string | null; initial: ReportInput }) {
  const router = useRouter()
  const [report, setReport] = useState<ReportInput>(initial)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const [uploading, setUploading] = useState<string | null>(null)

  const set = <K extends keyof ReportInput>(key: K, value: ReportInput[K]) =>
    setReport((r) => ({ ...r, [key]: value }))

  function submit(event: React.FormEvent) {
    event.preventDefault()
    startTransition(async () => {
      const result = await saveReport({ id, data: report })
      if (!result.ok) {
        setErrors(result.errors)
        setFormError(result.errors._form ?? 'Some answers need attention.')
        window.scrollTo({ top: 0, behavior: 'smooth' })
        return
      }
      router.push(`/dashboard/reports/${result.id}?saved=1`)
      router.refresh()
    })
  }

  const photos = report.photos
  const roomFor = MAX_REPORT_PHOTOS - photos.length

  async function addPhotos(files: File[]) {
    setFormError(null)
    if (files.length > roomFor) {
      setFormError(
        `Only ${MAX_REPORT_PHOTOS} photos go on the website. Pick your best ${roomFor === 1 ? 'one' : roomFor} and put the rest in the ministry’s Google Drive.`,
      )
      files = files.slice(0, roomFor)
    }
    for (const [i, original] of files.entries()) {
      setUploading(`Uploading ${i + 1} of ${files.length}…`)
      try {
        const { file, width, height } = await shrinkPhoto(original)
        const { url } = await uploadFile('reports', file)
        setReport((r) => ({ ...r, photos: [...r.photos, { src: url, alt: '', width, height }] }))
      } catch (error) {
        setFormError(uploadErrorMessage(error))
        break
      }
    }
    setUploading(null)
  }

  const setPhotoAlt = (index: number, alt: string) =>
    set(
      'photos',
      photos.map((p, i) => (i === index ? { ...p, alt } : p)),
    )

  return (
    <form onSubmit={submit} className="space-y-10" noValidate>
      {formError && <Notice tone="error">{formError}</Notice>}

      <Section title="The visit">
        <div className="grid gap-6 sm:grid-cols-2">
          <Select
            label="Type of visit"
            value={report.kind}
            onChange={(v) => set('kind', v as ReportInput['kind'])}
            options={VISIT_KIND_LABELS}
          />
          <Input label="Date of visit" type="date" required value={report.visitDate} onChange={(v) => set('visitDate', v)} error={errors.visitDate} />
          <Input label="School or place" required value={report.school} onChange={(v) => set('school', v)} error={errors.school} placeholder="e.g. Kabete National Polytechnic" />
          <Input label="Town / county" value={report.location} onChange={(v) => set('location', v)} error={errors.location} placeholder="e.g. Kikuyu, Kiambu" />
        </div>
        <label className="mt-6 inline-flex cursor-pointer items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={report.firstVisit}
            onChange={(e) => set('firstVisit', e.target.checked)}
            className="mt-1 size-4 accent-[var(--color-gold-500)]"
          />
          <span>
            This is our first visit to this school
            <span className="block text-xs text-bone-dim">
              Counts towards “schools visited” on the website once the report is approved.
            </span>
          </span>
        </label>
      </Section>

      <Section title="Numbers">
        <div className="grid gap-6 sm:grid-cols-2">
          <Input
            label="Students reached"
            type="number"
            value={String(report.studentsReached)}
            onChange={(v) => set('studentsReached', v)}
            error={errors.studentsReached}
            help="Roughly how many students heard the Gospel."
          />
          <Input
            label="Decisions for Christ"
            type="number"
            value={String(report.decisions)}
            onChange={(v) => set('decisions', v)}
            error={errors.decisions}
            help="Students who gave their lives to Christ. Counts as “souls won”."
          />
        </div>
      </Section>

      <Section title="People">
        <div className="grid gap-6 sm:grid-cols-2">
          <Input label="Team members present" value={report.teamMembers} onChange={(v) => set('teamMembers', v)} error={errors.teamMembers} placeholder="Names, separated by commas" />
          <Input label="School contact" value={report.contactPerson} onChange={(v) => set('contactPerson', v)} error={errors.contactPerson} placeholder="e.g. Mr Otieno, CU patron, 0712…" />
        </div>
      </Section>

      <Section title="Report">
        <div className="space-y-6">
          <Textarea label="What happened" required rows={7} value={report.summary} onChange={(v) => set('summary', v)} error={errors.summary} help="The programme, the message, how students responded." />
          <Textarea label="Testimonies" value={report.testimonies} onChange={(v) => set('testimonies', v)} error={errors.testimonies} help="Stories worth sharing. No full names of students." />
          <Textarea label="Challenges" value={report.challenges} onChange={(v) => set('challenges', v)} error={errors.challenges} />
          <Textarea label="Follow-up needed" value={report.followUp} onChange={(v) => set('followUp', v)} error={errors.followUp} help="Bibles promised, counselling, a return visit, prayer needs." />
        </div>
      </Section>

      <Section title="Photos">
        <div className="space-y-6">
          <div>
            <p className={labelClass}>Photos for the website (up to {MAX_REPORT_PHOTOS})</p>
            <p className="mt-1.5 text-xs text-bone-dim">
              Upload only your best {MAX_REPORT_PHOTOS}: once an editor approves the report they appear on the home
              page with the school’s name. Put all the other photos from the visit in the ministry’s Google Drive.
              Only photos the school is happy to have shared, and no close-ups of students without permission.
            </p>

            {photos.length > 0 && (
              <ul className="mt-4 space-y-4">
                {photos.map((photo, i) => (
                  <li key={photo.src} className="flex gap-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.src}
                      alt=""
                      className="aspect-square w-24 shrink-0 border border-ink-600 object-cover sm:w-32"
                    />
                    <div className="min-w-0 flex-1">
                      <Input
                        label={`Describe photo ${i + 1}`}
                        required
                        value={photo.alt}
                        onChange={(v) => setPhotoAlt(i, v)}
                        error={errors[`photos.${i}.alt`]}
                        placeholder="e.g. Students praying after the altar call"
                      />
                      <button
                        type="button"
                        onClick={() => set('photos', photos.filter((_, j) => j !== i))}
                        className="mt-2 text-xs font-semibold uppercase tracking-[0.12em] text-bone-dim hover:text-gold-300"
                      >
                        Remove photo
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {roomFor > 0 && (
              <label
                className={`${buttonClass.secondary} mt-4 cursor-pointer ${uploading ? 'pointer-events-none opacity-60' : ''}`}
              >
                {uploading ?? (photos.length ? 'Add another photo' : 'Add photos')}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr-only"
                  onChange={(e) => {
                    const files = Array.from(e.target.files ?? [])
                    if (files.length) addPhotos(files)
                    e.target.value = ''
                  }}
                />
              </label>
            )}
            {errors.photos && <p className="mt-2 text-xs text-blood-bright">{errors.photos}</p>}
          </div>
        </div>
      </Section>

      <div className="flex flex-wrap gap-3 border-t border-ink-600 pt-6">
        <button type="submit" className={buttonClass.primary} disabled={pending || uploading !== null}>
          {pending ? 'Sending…' : id ? 'Save report' : 'Submit report'}
        </button>
        <button type="button" className={buttonClass.secondary} onClick={() => router.back()}>
          Cancel
        </button>
      </div>
    </form>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-4 text-sm font-bold uppercase tracking-[0.14em]">{title}</legend>
      {children}
    </fieldset>
  )
}

function Hint({ help, error }: { help?: string; error?: string }) {
  return (
    <>
      {help && <p className="mt-1.5 text-xs text-bone-dim">{help}</p>}
      {error && (
        <p role="alert" className="mt-1.5 text-xs font-semibold text-blood-bright">
          {error}
        </p>
      )}
    </>
  )
}

function Input({
  label,
  value,
  onChange,
  type = 'text',
  required,
  error,
  help,
  placeholder,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  type?: string
  required?: boolean
  error?: string
  help?: string
  placeholder?: string
}) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
        {required && <span className="text-blood-bright"> *</span>}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        min={type === 'number' ? 0 : undefined}
        inputMode={type === 'number' ? 'numeric' : undefined}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        className={`${inputClass} ${type === 'number' ? 'tabular-nums' : ''}`}
      />
      <Hint help={help} error={error} />
    </div>
  )
}

function Textarea({
  label,
  value,
  onChange,
  required,
  rows = 4,
  error,
  help,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  required?: boolean
  rows?: number
  error?: string
  help?: string
}) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
        {required && <span className="text-blood-bright"> *</span>}
      </label>
      <textarea
        id={id}
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        className={inputClass}
      />
      <Hint help={help} error={error} />
    </div>
  )
}

function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  options: Record<string, string>
}) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={inputClass}>
        {Object.entries(options).map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </div>
  )
}
