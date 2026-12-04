/**
 * Spreadsheet formula engine.
 *
 * A small recursive-descent parser — no eval(). Supports numbers, cell
 * references (A1), ranges in functions (A1:B5), + - * / ^, parentheses,
 * unary minus and SUM, AVERAGE, MIN, MAX, COUNT, ROUND.
 */

export type Cells = Record<string, string>

export const COLS = 12
export const ROWS = 40

export function colName(i: number): string {
  let s = ''
  let n = i + 1
  while (n > 0) {
    const r = (n - 1) % 26
    s = String.fromCharCode(65 + r) + s
    n = Math.floor((n - 1) / 26)
  }
  return s
}

export function colIndex(name: string): number {
  let n = 0
  for (const ch of name.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64)
  return n - 1
}

export function parseRef(ref: string): { col: number; row: number } | null {
  const m = /^([A-Za-z]{1,2})(\d{1,4})$/.exec(ref)
  if (!m) return null
  return { col: colIndex(m[1]), row: Number(m[2]) - 1 }
}

export function refName(col: number, row: number): string {
  return `${colName(col)}${row + 1}`
}

export type CellValue = number | string

export class FormulaError extends Error {
  constructor(public code: '#ERR' | '#REF!' | '#DIV/0!' | '#CYCLE!' | '#NAME?') {
    super(code)
  }
}

type Token = { t: 'num'; v: number } | { t: 'ref'; v: string } | { t: 'range'; a: string; b: string } | { t: 'fn'; v: string } | { t: 'op'; v: string }

function lex(src: string): Token[] {
  const tokens: Token[] = []
  let i = 0
  while (i < src.length) {
    const c = src[i]
    if (/\s/.test(c)) { i++; continue }
    const rest = src.slice(i)
    let m: RegExpExecArray | null
    if ((m = /^\d+(\.\d+)?/.exec(rest))) { tokens.push({ t: 'num', v: Number(m[0]) }); i += m[0].length; continue }
    if ((m = /^([A-Za-z]{1,2}\d{1,4}):([A-Za-z]{1,2}\d{1,4})/.exec(rest))) { tokens.push({ t: 'range', a: m[1].toUpperCase(), b: m[2].toUpperCase() }); i += m[0].length; continue }
    if ((m = /^[A-Za-z]+(?=\s*\()/.exec(rest))) { tokens.push({ t: 'fn', v: m[0].toUpperCase() }); i += m[0].length; continue }
    if ((m = /^[A-Za-z]{1,2}\d{1,4}/.exec(rest))) { tokens.push({ t: 'ref', v: m[0].toUpperCase() }); i += m[0].length; continue }
    if ('+-*/^(),'.includes(c)) { tokens.push({ t: 'op', v: c }); i++; continue }
    throw new FormulaError('#ERR')
  }
  return tokens
}

export class Sheet {
  private cache = new Map<string, CellValue>()
  private visiting = new Set<string>()
  constructor(private cells: Cells) {}

  raw(ref: string): string {
    return this.cells[ref] ?? ''
  }

  /** Evaluate a cell to a number or string (errors become their code string). */
  value(ref: string): CellValue {
    if (this.cache.has(ref)) return this.cache.get(ref)!
    let result: CellValue
    try {
      result = this.compute(ref)
    } catch (e) {
      result = e instanceof FormulaError ? e.code : '#ERR'
    }
    this.cache.set(ref, result)
    return result
  }

  display(ref: string): string {
    const v = this.value(ref)
    if (typeof v === 'number') {
      if (!Number.isFinite(v)) return '#DIV/0!'
      return Number.isInteger(v) ? String(v) : String(Math.round(v * 1e6) / 1e6)
    }
    return v
  }

  private compute(ref: string): CellValue {
    const raw = this.raw(ref).trim()
    if (!raw.startsWith('=')) {
      if (raw === '') return ''
      const n = Number(raw.replace(/,/g, ''))
      return raw !== '' && Number.isFinite(n) ? n : raw
    }
    if (this.visiting.has(ref)) throw new FormulaError('#CYCLE!')
    this.visiting.add(ref)
    try {
      const tokens = lex(raw.slice(1))
      let pos = 0
      const peek = () => tokens[pos]
      const take = () => tokens[pos++]
      const expectOp = (v: string) => {
        const t = take()
        if (!t || t.t !== 'op' || t.v !== v) throw new FormulaError('#ERR')
      }

      const numeric = (r: string): number => {
        if (!parseRef(r)) throw new FormulaError('#REF!')
        const v = this.valueStrict(r)
        if (v === '') return 0
        if (typeof v === 'number') return v
        if (v.startsWith('#')) throw new FormulaError(v as FormulaError['code'])
        throw new FormulaError('#ERR')
      }

      const rangeValues = (a: string, b: string): number[] => {
        const pa = parseRef(a), pb = parseRef(b)
        if (!pa || !pb) throw new FormulaError('#REF!')
        const vals: number[] = []
        for (let c = Math.min(pa.col, pb.col); c <= Math.max(pa.col, pb.col); c++)
          for (let r = Math.min(pa.row, pb.row); r <= Math.max(pa.row, pb.row); r++) {
            const v = this.valueStrict(refName(c, r))
            if (typeof v === 'number') vals.push(v)
            else if (typeof v === 'string' && v.startsWith('#')) throw new FormulaError(v as FormulaError['code'])
          }
        return vals
      }

      const expr = (): number => {
        let v = term()
        while (peek()?.t === 'op' && ((peek() as { v: string }).v === '+' || (peek() as { v: string }).v === '-')) {
          const op = (take() as { v: string }).v
          const r = term()
          v = op === '+' ? v + r : v - r
        }
        return v
      }
      const term = (): number => {
        let v = power()
        while (peek()?.t === 'op' && ((peek() as { v: string }).v === '*' || (peek() as { v: string }).v === '/')) {
          const op = (take() as { v: string }).v
          const r = power()
          if (op === '/' && r === 0) throw new FormulaError('#DIV/0!')
          v = op === '*' ? v * r : v / r
        }
        return v
      }
      // Like Excel: ^ is left-associative and unary minus binds tighter (=-2^2 is 4).
      const power = (): number => {
        let base = unary()
        while (peek()?.t === 'op' && (peek() as { v: string }).v === '^') {
          take()
          base = Math.pow(base, unary())
        }
        return base
      }
      const unary = (): number => {
        const t = peek()
        if (t?.t === 'op' && t.v === '-') { take(); return -unary() }
        if (t?.t === 'op' && t.v === '+') { take(); return unary() }
        return primary()
      }
      const primary = (): number => {
        const t = take()
        if (!t) throw new FormulaError('#ERR')
        if (t.t === 'num') return t.v
        if (t.t === 'ref') return numeric(t.v)
        if (t.t === 'op' && t.v === '(') {
          const v = expr()
          expectOp(')')
          return v
        }
        if (t.t === 'fn') {
          expectOp('(')
          const args: number[] = []
          if (!(peek()?.t === 'op' && (peek() as { v: string }).v === ')')) {
            for (;;) {
              const n = peek()
              if (n?.t === 'range') { take(); args.push(...rangeValues(n.a, n.b)) }
              else args.push(expr())
              if (peek()?.t === 'op' && (peek() as { v: string }).v === ',') { take(); continue }
              break
            }
          }
          expectOp(')')
          switch (t.v) {
            case 'SUM': return args.reduce((a, b) => a + b, 0)
            case 'AVERAGE': case 'AVG':
              if (!args.length) throw new FormulaError('#DIV/0!')
              return args.reduce((a, b) => a + b, 0) / args.length
            case 'MIN': return args.length ? Math.min(...args) : 0
            case 'MAX': return args.length ? Math.max(...args) : 0
            case 'COUNT': return args.length
            case 'ROUND': {
              const digits = args[1] ?? 0
              const f = Math.pow(10, digits)
              return Math.round((args[0] ?? 0) * f) / f
            }
            default: throw new FormulaError('#NAME?')
          }
        }
        throw new FormulaError('#ERR')
      }

      const result = expr()
      if (pos !== tokens.length) throw new FormulaError('#ERR')
      return result
    } finally {
      this.visiting.delete(ref)
    }
  }

  /** Like value() but propagates cycle errors instead of caching them mid-evaluation. */
  private valueStrict(ref: string): CellValue {
    if (this.visiting.has(ref)) throw new FormulaError('#CYCLE!')
    return this.value(ref)
  }
}

export function toCsv(cells: Cells): string {
  const sheet = new Sheet(cells)
  let maxRow = -1, maxCol = -1
  for (const k of Object.keys(cells)) {
    const p = parseRef(k)
    if (p && cells[k] !== '') { maxRow = Math.max(maxRow, p.row); maxCol = Math.max(maxCol, p.col) }
  }
  const lines: string[] = []
  for (let r = 0; r <= maxRow; r++) {
    const row: string[] = []
    for (let c = 0; c <= maxCol; c++) {
      const v = sheet.display(refName(c, r))
      row.push(/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)
    }
    lines.push(row.join(','))
  }
  return lines.join('\n')
}

export function parseSheetFile(content: string): Cells {
  try {
    const parsed = JSON.parse(content || '{}') as { cells?: unknown }
    if (parsed && typeof parsed.cells === 'object' && parsed.cells !== null) {
      const out: Cells = {}
      for (const [k, v] of Object.entries(parsed.cells as Record<string, unknown>)) {
        if (parseRef(k) && typeof v === 'string') out[k] = v.slice(0, 500)
      }
      return out
    }
  } catch {
    /* fallthrough */
  }
  return {}
}

export function serializeSheet(cells: Cells): string {
  const clean: Cells = {}
  for (const [k, v] of Object.entries(cells)) if (v !== '') clean[k] = v
  return JSON.stringify({ cells: clean })
}
