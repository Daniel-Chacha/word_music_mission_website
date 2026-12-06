import { describe, it, expect } from 'vitest'
import { buildEnquiry, contactEmail, escapeHtml, isValidEmail, isValidName } from '@/lib/emails'

describe('buildEnquiry', () => {
  it('renders labelled lines and skips empty values', () => {
    expect(buildEnquiry({ Name: 'Amina', School: '', Request: 'Pray for me' })).toBe(
      'Name: Amina\nRequest: Pray for me',
    )
  })
})

describe('isValidEmail', () => {
  it('accepts a normal address and rejects junk', () => {
    expect(isValidEmail('a@b.co')).toBe(true)
    expect(isValidEmail('not an email')).toBe(false)
    expect(isValidEmail('a@b')).toBe(false)
  })
})

describe('isValidName', () => {
  it('accepts real names, including accented and hyphenated ones', () => {
    expect(isValidName('Amina Wanjiru')).toBe(true)
    expect(isValidName("Chép O'Neil-Ndūng'u")).toBe(true)
    expect(isValidName('J. R. Mwangi')).toBe(true)
  })

  it('rejects bare domains that mail clients would turn into links', () => {
    expect(isValidName('Visit www.evil.com')).toBe(false)
    expect(isValidName('evil.co.ke')).toBe(false)
  })

  it('rejects links, digits and anything message-like', () => {
    expect(isValidName('Visit http://evil.example')).toBe(false)
    expect(isValidName('Call 0712345678')).toBe(false)
    expect(isValidName('Hi! Click here: x')).toBe(false)
    expect(isValidName('')).toBe(false)
  })
})

describe('escapeHtml', () => {
  it('neutralises markup', () => {
    expect(escapeHtml('<script>"x" & \'y\'</script>')).toBe(
      '&lt;script&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/script&gt;',
    )
  })
})

describe('contactEmail', () => {
  it('uses the preamble as the subject and body heading', () => {
    const email = contactEmail('PRAYER REQUEST', { Name: 'Amina', Request: 'Exams' })
    expect(email.subject).toBe('Website: prayer request')
    expect(email.text).toBe('PRAYER REQUEST\n\nName: Amina\nRequest: Exams')
  })
})
