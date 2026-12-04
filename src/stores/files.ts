/**
 * Persistent storage service (simulated).
 *
 * Holds the user's virtual filesystem and persists it to localStorage. In
 * the commercial architecture this maps to a per-user persistent volume /
 * object store that survives workspace shutdown — which is why files are
 * available on the dashboard even when the computer is stopped.
 */
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { loadJSON, saveJSON } from '@/lib/storage'
import * as vfs from '@/lib/vfs'
import { serializeSheet } from '@/lib/spreadsheet'

function seed(state: vfs.VfsState, name: string) {
  const docs = vfs.resolve(state, state.homeId, 'Documents')!
  const projects = vfs.resolve(state, state.homeId, 'Projects')!
  vfs.createNode(
    state,
    docs,
    'Welcome to CloudDesk.doc',
    'file',
    `<h1>Welcome, ${name.replace(/[<>&]/g, '')}</h1><p>This is your CloudDesk workspace — a full desktop that runs in the cloud and shows up on your phone.</p><h2>Try this</h2><ul><li>Edit this document and press <b>Save</b>.</li><li>Open the <b>Terminal</b> and type <i>help</i>.</li><li>Open <b>Monthly budget.sheet</b> in Projects.</li></ul><p>Your files are kept in persistent storage, so they are still here after you stop your computer.</p>`,
  )
  vfs.createNode(
    state,
    projects,
    'Monthly budget.sheet',
    'file',
    serializeSheet({
      A1: 'Item', B1: 'Amount (KES)',
      A2: 'Data bundle', B2: '1000',
      A3: 'Transport', B3: '3500',
      A4: 'CloudDesk usage', B4: '1200',
      A5: 'Savings', B5: '5000',
      A7: 'Total', B7: '=SUM(B2:B5)',
      A8: 'Average', B8: '=ROUND(AVERAGE(B2:B5),2)',
    }),
  )
  vfs.createNode(state, state.homeId, 'notes.txt', 'file', 'Remember: CloudDesk files persist even when the computer is stopped.')
}

export const useFiles = defineStore('files', () => {
  const state = ref<vfs.VfsState | null>(null)
  const ownerId = ref<string | null>(null)
  const lastSaveFailed = ref(false)
  const lastSavedAt = ref<number | null>(null)

  function load(userId: string, username: string, displayName: string) {
    ownerId.value = userId
    const stored = loadJSON<vfs.VfsState | null>(`vfs:${userId}`, null, (v): v is vfs.VfsState => vfs.isValidVfs(v))
    if (stored) {
      state.value = stored
    } else {
      const fresh = vfs.createVfs(username)
      seed(fresh, displayName)
      state.value = fresh
      persist()
    }
  }

  function unload() {
    state.value = null
    ownerId.value = null
  }

  function persist(): boolean {
    if (!state.value || !ownerId.value) return false
    const ok = saveJSON(`vfs:${ownerId.value}`, state.value)
    lastSaveFailed.value = !ok
    if (ok) lastSavedAt.value = Date.now()
    return ok
  }

  function s(): vfs.VfsState {
    if (!state.value) throw new vfs.VfsError('Storage is not mounted.')
    return state.value
  }

  /** Run a mutation and persist; rolls back the in-memory change if persistence fails. */
  function mutate<T>(fn: (st: vfs.VfsState) => T): T {
    const st = s()
    const snapshot = JSON.stringify(st.nodes)
    const result = fn(st)
    if (!persist()) {
      st.nodes = JSON.parse(snapshot)
      throw new vfs.VfsError('Could not save — browser storage is full or unavailable.')
    }
    return result
  }

  const recentFiles = computed(() =>
    state.value ? vfs.allFiles(state.value).sort((a, b) => b.updatedAt - a.updatedAt) : [],
  )
  const usedBytes = computed(() => (state.value ? vfs.totalBytes(state.value) : 0))

  return {
    state,
    lastSaveFailed,
    lastSavedAt,
    recentFiles,
    usedBytes,
    load,
    unload,
    persist,
    get: (id: string) => state.value?.nodes[id],
    list: (folderId: string) => (state.value ? vfs.children(state.value, folderId) : []),
    path: (id: string) => (state.value ? vfs.displayPath(state.value, id) : ''),
    resolve: (from: string, p: string) => (state.value ? vfs.resolve(state.value, from, p) : null),
    create: (parentId: string, name: string, type: vfs.NodeType, content = '') =>
      mutate((st) => vfs.createNode(st, parentId, name, type, content)),
    uniqueName: (parentId: string, name: string) => vfs.uniqueName(s(), parentId, name),
    write: (id: string, content: string) => mutate((st) => vfs.writeFile(st, id, content)),
    rename: (id: string, name: string) => mutate((st) => vfs.rename(st, id, name)),
    remove: (id: string) => mutate((st) => vfs.remove(st, id)),
    isProtected: (id: string) => (state.value ? vfs.isProtected(state.value, id) : true),
  }
})
