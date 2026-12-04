/**
 * Virtual filesystem.
 *
 * An in-memory tree that lives entirely in the browser and is persisted to
 * local storage by the files store. The terminal, file manager and editors
 * all operate on this — nothing ever touches the host operating system.
 */
import { validateFileName } from './validation'

export type NodeType = 'file' | 'folder'

export interface VfsNode {
  id: string
  name: string
  type: NodeType
  parentId: string | null
  content: string
  createdAt: number
  updatedAt: number
}

export interface VfsState {
  nodes: Record<string, VfsNode>
  rootId: string
  homeId: string
  homePath: string
}

export class VfsError extends Error {}

export const MAX_FILE_BYTES = 512 * 1024
export const MAX_TOTAL_BYTES = 4 * 1024 * 1024

export type FileKind = 'document' | 'spreadsheet' | 'text' | 'other'

export function fileKind(name: string): FileKind {
  const ext = name.toLowerCase().split('.').pop() ?? ''
  if (name.indexOf('.') === -1) return 'text'
  if (ext === 'doc') return 'document'
  if (ext === 'sheet') return 'spreadsheet'
  if (['txt', 'md', 'csv', 'json', 'log', 'sh', 'py', 'js', 'ts', 'html', 'css'].includes(ext)) return 'text'
  return 'other'
}

let counter = 0
function newId(): string {
  counter = (counter + 1) % 1e6
  return `n${Date.now().toString(36)}${counter.toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

export function createVfs(username: string, now = Date.now()): VfsState {
  const nodes: Record<string, VfsNode> = {}
  const mk = (name: string, parentId: string | null): VfsNode => {
    const n: VfsNode = { id: newId(), name, type: 'folder', parentId, content: '', createdAt: now, updatedAt: now }
    nodes[n.id] = n
    return n
  }
  const root = mk('', null)
  const home = mk('home', root.id)
  const userHome = mk(username, home.id)
  const state: VfsState = { nodes, rootId: root.id, homeId: userHome.id, homePath: `/home/${username}` }
  for (const f of ['Documents', 'Downloads', 'Projects']) mk(f, userHome.id)
  return state
}

export function isValidVfs(v: unknown): v is VfsState {
  if (typeof v !== 'object' || v === null) return false
  const s = v as VfsState
  return (
    typeof s.rootId === 'string' &&
    typeof s.homeId === 'string' &&
    typeof s.homePath === 'string' &&
    typeof s.nodes === 'object' &&
    s.nodes !== null &&
    !!s.nodes[s.rootId] &&
    !!s.nodes[s.homeId]
  )
}

export function children(state: VfsState, folderId: string): VfsNode[] {
  return Object.values(state.nodes)
    .filter((n) => n.parentId === folderId)
    .sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'folder' ? -1 : 1))
}

export function pathOf(state: VfsState, id: string): string {
  const parts: string[] = []
  let cur: VfsNode | undefined = state.nodes[id]
  while (cur && cur.parentId !== null) {
    parts.unshift(cur.name)
    cur = state.nodes[cur.parentId]
  }
  return '/' + parts.join('/')
}

/** Display path with ~ for the home folder. */
export function displayPath(state: VfsState, id: string): string {
  const p = pathOf(state, id)
  if (p === state.homePath) return '~'
  if (p.startsWith(state.homePath + '/')) return '~' + p.slice(state.homePath.length)
  return p
}

function childByName(state: VfsState, folderId: string, name: string): VfsNode | undefined {
  return Object.values(state.nodes).find((n) => n.parentId === folderId && n.name === name)
}

/** Resolve an absolute or relative path (supports ~, ., ..). Returns node id or null. */
export function resolve(state: VfsState, cwdId: string, path: string): string | null {
  let p = path.trim()
  if (!p) return cwdId
  let curId: string
  if (p === '~' || p.startsWith('~/')) {
    curId = state.homeId
    p = p.slice(1)
  } else if (p.startsWith('/')) {
    curId = state.rootId
  } else {
    curId = cwdId
  }
  for (const seg of p.split('/')) {
    if (!seg || seg === '.') continue
    const cur = state.nodes[curId]
    if (!cur) return null
    if (seg === '..') {
      curId = cur.parentId ?? curId
      continue
    }
    if (cur.type !== 'folder') return null
    const next = childByName(state, curId, seg)
    if (!next) return null
    curId = next.id
  }
  return curId
}

/** Split "a/b/c.txt" into parent path "a/b" and base name "c.txt". */
export function splitPath(path: string): { dir: string; base: string } {
  const trimmed = path.replace(/\/+$/, '')
  const i = trimmed.lastIndexOf('/')
  if (i === -1) return { dir: '', base: trimmed }
  return { dir: i === 0 ? '/' : trimmed.slice(0, i), base: trimmed.slice(i + 1) }
}

export function totalBytes(state: VfsState): number {
  let total = 0
  for (const n of Object.values(state.nodes)) total += n.content.length
  return total
}

function assertName(state: VfsState, parentId: string, name: string, ignoreId?: string) {
  const v = validateFileName(name)
  if (!v.ok) throw new VfsError(v.error)
  const parent = state.nodes[parentId]
  if (!parent || parent.type !== 'folder') throw new VfsError('Destination folder not found.')
  const clash = childByName(state, parentId, name.trim())
  if (clash && clash.id !== ignoreId) throw new VfsError(`"${name.trim()}" already exists here.`)
}

export function createNode(
  state: VfsState,
  parentId: string,
  name: string,
  type: NodeType,
  content = '',
  now = Date.now(),
): VfsNode {
  assertName(state, parentId, name)
  if (content.length > MAX_FILE_BYTES) throw new VfsError('File is too large for the demo workspace (512 KB max).')
  if (totalBytes(state) + content.length > MAX_TOTAL_BYTES) throw new VfsError('Demo storage is full (4 MB). Delete some files first.')
  const node: VfsNode = { id: newId(), name: name.trim(), type, parentId, content: type === 'file' ? content : '', createdAt: now, updatedAt: now }
  state.nodes[node.id] = node
  touchAncestors(state, parentId, now)
  return node
}

/** Pick "name (2).ext" style unique names. */
export function uniqueName(state: VfsState, parentId: string, desired: string): string {
  if (!childByName(state, parentId, desired)) return desired
  const dot = desired.lastIndexOf('.')
  const stem = dot > 0 ? desired.slice(0, dot) : desired
  const ext = dot > 0 ? desired.slice(dot) : ''
  for (let i = 2; i < 1000; i++) {
    const candidate = `${stem} (${i})${ext}`
    if (!childByName(state, parentId, candidate)) return candidate
  }
  return `${stem}-${Date.now()}${ext}`
}

export function writeFile(state: VfsState, id: string, content: string, now = Date.now()): VfsNode {
  const node = state.nodes[id]
  if (!node) throw new VfsError('File no longer exists.')
  if (node.type !== 'file') throw new VfsError(`${node.name} is a folder.`)
  if (content.length > MAX_FILE_BYTES) throw new VfsError('File is too large for the demo workspace (512 KB max).')
  if (totalBytes(state) - node.content.length + content.length > MAX_TOTAL_BYTES)
    throw new VfsError('Demo storage is full (4 MB). Delete some files first.')
  node.content = content
  node.updatedAt = now
  if (node.parentId) touchAncestors(state, node.parentId, now)
  return node
}

export function rename(state: VfsState, id: string, newName: string, now = Date.now()): VfsNode {
  const node = state.nodes[id]
  if (!node || node.parentId === null) throw new VfsError('Cannot rename this item.')
  if (isProtected(state, id)) throw new VfsError('System folders cannot be renamed.')
  assertName(state, node.parentId, newName, id)
  node.name = newName.trim()
  node.updatedAt = now
  return node
}

export function isAncestor(state: VfsState, ancestorId: string, id: string): boolean {
  let cur = state.nodes[id]
  while (cur && cur.parentId) {
    if (cur.parentId === ancestorId) return true
    cur = state.nodes[cur.parentId]
  }
  return false
}

/** Root, /home and the user's home cannot be removed or renamed. */
export function isProtected(state: VfsState, id: string): boolean {
  const home = state.nodes[state.homeId]
  return id === state.rootId || id === state.homeId || id === home?.parentId
}

export function remove(state: VfsState, id: string): number {
  if (!state.nodes[id]) throw new VfsError('Item not found.')
  if (isProtected(state, id)) throw new VfsError('System folders cannot be deleted.')
  const doomed = Object.values(state.nodes).filter((n) => n.id === id || isAncestor(state, id, n.id))
  doomed.forEach((n) => delete state.nodes[n.id])
  return doomed.length
}

function touchAncestors(state: VfsState, folderId: string, now: number) {
  let cur: VfsNode | undefined = state.nodes[folderId]
  while (cur) {
    cur.updatedAt = now
    cur = cur.parentId ? state.nodes[cur.parentId] : undefined
  }
}

export function allFiles(state: VfsState): VfsNode[] {
  return Object.values(state.nodes).filter((n) => n.type === 'file')
}
