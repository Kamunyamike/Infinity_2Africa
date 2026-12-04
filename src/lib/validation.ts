export type ValidationResult = { ok: true } | { ok: false; error: string }

const ok: ValidationResult = { ok: true }
const fail = (error: string): ValidationResult => ({ ok: false, error })

export function validateEmail(email: string): ValidationResult {
  const v = email.trim()
  if (!v) return fail('Email is required.')
  if (v.length > 254) return fail('Email is too long.')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return fail('Enter a valid email address.')
  return ok
}

export function validatePassword(pw: string): ValidationResult {
  if (pw.length < 8) return fail('Password must be at least 8 characters.')
  if (pw.length > 128) return fail('Password is too long.')
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return fail('Use at least one letter and one number.')
  return ok
}

export function validateDisplayName(name: string): ValidationResult {
  const v = name.trim()
  if (v.length < 2) return fail('Name must be at least 2 characters.')
  if (v.length > 60) return fail('Name must be 60 characters or fewer.')
  if (/[<>]/.test(v)) return fail('Name contains invalid characters.')
  return ok
}

export const MAX_FILENAME = 80

export function validateFileName(name: string): ValidationResult {
  const v = name.trim()
  if (!v) return fail('Name cannot be empty.')
  if (v.length > MAX_FILENAME) return fail(`Name must be ${MAX_FILENAME} characters or fewer.`)
  if (v === '.' || v === '..') return fail('That name is reserved.')
  if (/[/\\\0<>:"|?*]/.test(v)) return fail('Names cannot contain / \\ < > : " | ? *')
  if (v.startsWith(' ') || v.endsWith(' ')) return fail('Names cannot start or end with a space.')
  return ok
}

/** Escape text before inserting into HTML (used for plain-text → document conversion). */
export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

const ALLOWED_TAGS = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'P', 'BR', 'DIV', 'SPAN', 'H1', 'H2', 'H3', 'UL', 'OL', 'LI', 'BLOCKQUOTE'])

/**
 * Whitelist sanitizer for document HTML. Strips scripts, event handlers,
 * styles, links and any tag not in the allow-list. Uses the browser's own
 * parser (DOMParser) so it never executes the content.
 */
export function sanitizeDocHtml(html: string): string {
  if (typeof DOMParser === 'undefined') return escapeHtml(html)
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html')
  const walk = (node: Node) => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === Node.ELEMENT_NODE) {
        const el = child as Element
        if (!ALLOWED_TAGS.has(el.tagName)) {
          if (['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'svg', 'SVG', 'MATH'].includes(el.tagName)) {
            el.remove()
            continue
          }
          // unwrap unknown element but keep its text
          walk(el)
          el.replaceWith(...Array.from(el.childNodes))
          continue
        }
        for (const attr of Array.from(el.attributes)) el.removeAttribute(attr.name)
        walk(el)
      } else if (child.nodeType === Node.COMMENT_NODE) {
        child.remove()
      }
    }
  }
  walk(doc.body)
  return doc.body.innerHTML
}

export function htmlToText(html: string): string {
  if (typeof DOMParser === 'undefined') return html.replace(/<[^>]+>/g, '')
  const withBreaks = html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h1|h2|h3|li|blockquote)>/gi, '\n')
  const doc = new DOMParser().parseFromString(withBreaks, 'text/html')
  return (doc.body.textContent ?? '').replace(/\n{3,}/g, '\n\n').trim()
}
