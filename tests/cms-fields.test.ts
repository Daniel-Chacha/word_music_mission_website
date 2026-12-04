import { describe, expect, it } from 'vitest'
import { fillSlugs, issuesToErrors, slugify, youtubeId } from '@/lib/cms/fields'
import { collections } from '@/lib/cms/collections'
import { productSchema } from '@/lib/cms/schemas'

describe('slugify', () => {
  it('makes a URL-safe slug', () => {
    expect(slugify('Kabete High — Mission Report!')).toBe('kabete-high-mission-report')
    expect(slugify('  Café   Crème ')).toBe('cafe-creme')
    expect(slugify('***')).toBe('')
  })
})

describe('youtubeId', () => {
  const id = 'dQw4w9WgXcQ'
  it.each([
    id,
    `https://www.youtube.com/watch?v=${id}`,
    `https://youtube.com/watch?v=${id}&t=42s`,
    `https://youtu.be/${id}?si=abc`,
    `https://www.youtube.com/shorts/${id}`,
    `https://www.youtube.com/embed/${id}`,
    `https://m.youtube.com/watch?v=${id}`,
    `youtube.com/live/${id}`,
  ])('reads %s', (input) => {
    expect(youtubeId(input)).toBe(id)
  })

  it('rejects anything else', () => {
    expect(youtubeId('https://vimeo.com/12345')).toBeNull()
    expect(youtubeId('https://www.youtube.com/@wordmusic_ke')).toBeNull()
    expect(youtubeId('hello')).toBeNull()
  })
})

describe('fillSlugs', () => {
  const products = collections.find((c) => c.key === 'products')!

  it('fills a blank slug from the title and variant codes from their labels', () => {
    const filled = fillSlugs(
      products.fields,
      {
        name: 'Mission Hoodie',
        slug: '',
        variants: [
          { label: 'Extra Large', id: '' },
          { label: 'Small', id: 'S ' },
        ],
      },
      products.titleField,
    )
    expect(filled.slug).toBe('mission-hoodie')
    expect(filled.variants).toEqual([
      { label: 'Extra Large', id: 'extra-large' },
      { label: 'Small', id: 's' },
    ])
  })

  it('keeps a typed slug but cleans it', () => {
    const filled = fillSlugs(products.fields, { name: 'X', slug: 'My Tee' }, 'name')
    expect(filled.slug).toBe('my-tee')
  })
})

describe('issuesToErrors', () => {
  it('keys the first message by dotted path', () => {
    const result = productSchema.safeParse({
      slug: 'x',
      name: '',
      category: 'apparel',
      description: '',
      details: [],
      images: [],
      variants: [{ id: 'm', label: '', priceCents: 100, inStock: true }],
    })
    expect(result.success).toBe(false)
    const errors = issuesToErrors(result.error!.issues)
    expect(errors.name).toBe('Name is required')
    expect(errors.images).toBe('Add at least one photo')
    expect(errors['variants.0.label']).toBe('Variant label is required')
  })
})

describe('collection definitions', () => {
  it('every collection has a key field and title field it actually defines', () => {
    for (const c of collections) {
      const names = c.fields.map((f) => f.name)
      expect(names, c.key).toContain(c.keyField)
      expect(names, c.key).toContain(c.titleField)
    }
  })
})
