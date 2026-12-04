import { describe, it, expect } from 'vitest'
import { validateEmail, validatePassword, validateFileName, sanitizeDocHtml, htmlToText } from '@/lib/validation'

describe('validation', () => {
  it('validates emails and passwords', () => {
    expect(validateEmail('a@b.co').ok).toBe(true)
    expect(validateEmail('nope').ok).toBe(false)
    expect(validatePassword('short1').ok).toBe(false)
    expect(validatePassword('longenough').ok).toBe(false)
    expect(validatePassword('longenough1').ok).toBe(true)
  })
  it('validates file names', () => {
    expect(validateFileName('Report.doc').ok).toBe(true)
    expect(validateFileName('a/b').ok).toBe(false)
    expect(validateFileName('').ok).toBe(false)
  })
  it('sanitizes document HTML', () => {
    const dirty = '<p onclick="x()">Hi <b>there</b></p><script>alert(1)</script><img src=x onerror=alert(1)><a href="javascript:x">link</a>'
    const clean = sanitizeDocHtml(dirty)
    expect(clean).toBe('<p>Hi <b>there</b></p>link')
  })
  it('converts HTML to text', () => {
    expect(htmlToText('<h1>Title</h1><p>Body</p>')).toBe('Title\nBody')
  })
})
