import { describe, it, expect } from 'vitest'
import { createVfs, createNode, resolve, rename, remove, pathOf, displayPath, uniqueName, writeFile, VfsError, children, isProtected, MAX_FILE_BYTES, fileKind } from '@/lib/vfs'

describe('virtual filesystem', () => {
  it('creates a home folder with default directories', () => {
    const fs = createVfs('amani')
    expect(pathOf(fs, fs.homeId)).toBe('/home/amani')
    expect(children(fs, fs.homeId).map((n) => n.name)).toEqual(['Documents', 'Downloads', 'Projects'])
  })
  it('resolves relative, absolute, ~ and .. paths', () => {
    const fs = createVfs('amani')
    const docs = resolve(fs, fs.homeId, 'Documents')!
    expect(resolve(fs, docs, '..')).toBe(fs.homeId)
    expect(resolve(fs, docs, '~/Projects')).toBe(resolve(fs, fs.homeId, 'Projects'))
    expect(resolve(fs, docs, '/home/amani/Documents')).toBe(docs)
    expect(resolve(fs, docs, 'missing')).toBeNull()
    expect(displayPath(fs, docs)).toBe('~/Documents')
  })
  it('creates, writes, renames and deletes files', () => {
    const fs = createVfs('amani')
    const f = createNode(fs, fs.homeId, 'a.txt', 'file', 'hi')
    writeFile(fs, f.id, 'hello')
    expect(fs.nodes[f.id].content).toBe('hello')
    rename(fs, f.id, 'b.txt')
    expect(resolve(fs, fs.homeId, 'b.txt')).toBe(f.id)
    remove(fs, f.id)
    expect(fs.nodes[f.id]).toBeUndefined()
  })
  it('deletes folders recursively', () => {
    const fs = createVfs('amani')
    const dir = createNode(fs, fs.homeId, 'work', 'folder')
    const inner = createNode(fs, dir.id, 'x.txt', 'file', 'x')
    expect(remove(fs, dir.id)).toBe(2)
    expect(fs.nodes[inner.id]).toBeUndefined()
  })
  it('rejects duplicates, invalid names and oversize files', () => {
    const fs = createVfs('amani')
    createNode(fs, fs.homeId, 'a.txt', 'file')
    expect(() => createNode(fs, fs.homeId, 'a.txt', 'file')).toThrow(VfsError)
    expect(() => createNode(fs, fs.homeId, 'bad/name', 'file')).toThrow(VfsError)
    expect(() => createNode(fs, fs.homeId, '..', 'file')).toThrow(VfsError)
    expect(() => createNode(fs, fs.homeId, 'big.txt', 'file', 'x'.repeat(MAX_FILE_BYTES + 1))).toThrow(/too large/)
  })
  it('protects system folders', () => {
    const fs = createVfs('amani')
    expect(isProtected(fs, fs.homeId)).toBe(true)
    expect(() => remove(fs, fs.homeId)).toThrow(VfsError)
    expect(() => rename(fs, fs.rootId, 'x')).toThrow(VfsError)
  })
  it('generates unique names', () => {
    const fs = createVfs('amani')
    createNode(fs, fs.homeId, 'Untitled.doc', 'file')
    expect(uniqueName(fs, fs.homeId, 'Untitled.doc')).toBe('Untitled (2).doc')
  })
  it('detects file kinds', () => {
    expect(fileKind('a.doc')).toBe('document')
    expect(fileKind('a.sheet')).toBe('spreadsheet')
    expect(fileKind('a.txt')).toBe('text')
    expect(fileKind('a.png')).toBe('other')
  })
})
