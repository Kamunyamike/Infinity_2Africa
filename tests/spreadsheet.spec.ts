import { describe, it, expect } from 'vitest'
import { Sheet, colName, parseRef, toCsv, parseSheetFile, serializeSheet } from '@/lib/spreadsheet'

describe('spreadsheet engine', () => {
  it('names columns and parses refs', () => {
    expect(colName(0)).toBe('A')
    expect(colName(26)).toBe('AA')
    expect(parseRef('B12')).toEqual({ col: 1, row: 11 })
    expect(parseRef('12B')).toBeNull()
  })
  it('evaluates arithmetic with precedence and references', () => {
    const s = new Sheet({ A1: '2', A2: '3', A3: '=A1+A2*4', A4: '=(A1+A2)*4', A5: '=-A1^2', A6: '=2^3^2' })
    expect(s.value('A3')).toBe(14)
    expect(s.value('A4')).toBe(20)
    expect(s.value('A5')).toBe(4) // Excel semantics
    expect(s.value('A6')).toBe(64) // left-associative like Excel
  })
  it('supports functions and ranges', () => {
    const s = new Sheet({ B1: '10', B2: '20', B3: '30', B4: 'text', C1: '=SUM(B1:B4)', C2: '=AVERAGE(B1:B3)', C3: '=MAX(B1:B3)', C4: '=MIN(B1:B3)', C5: '=COUNT(B1:B4)', C6: '=ROUND(10/3, 2)' })
    expect(s.value('C1')).toBe(60)
    expect(s.value('C2')).toBe(20)
    expect(s.value('C3')).toBe(30)
    expect(s.value('C4')).toBe(10)
    expect(s.value('C5')).toBe(3)
    expect(s.value('C6')).toBe(3.33)
  })
  it('reports errors instead of crashing', () => {
    const s = new Sheet({ A1: '=1/0', A2: '=A3', A3: '=A2', A4: '=FOO(1)', A5: '=1+', A6: 'hello', A7: '=A6+1' })
    expect(s.display('A1')).toBe('#DIV/0!')
    expect(s.display('A2')).toBe('#CYCLE!')
    expect(s.display('A4')).toBe('#NAME?')
    expect(s.display('A5')).toBe('#ERR')
    expect(s.display('A7')).toBe('#ERR')
  })
  it('never evaluates JavaScript', () => {
    const s = new Sheet({ A1: '=alert(1)', A2: '=constructor' })
    expect(s.display('A1')).toBe('#NAME?')
    expect(s.display('A2')).toBe('#ERR')
  })
  it('round-trips files and exports CSV', () => {
    const cells = { A1: 'Item', B1: 'Cost', A2: 'Rent, office', B2: '5', B3: '=B2*2' }
    expect(parseSheetFile(serializeSheet(cells))).toEqual(cells)
    expect(toCsv(cells)).toBe('Item,Cost\n"Rent, office",5\n,10')
    expect(parseSheetFile('not json')).toEqual({})
  })
})
