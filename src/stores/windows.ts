/** Desktop window manager state. */
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export type AppId = 'files' | 'editor' | 'sheet' | 'terminal' | 'browser' | 'settings' | 'wallet'

export interface AppWindow {
  id: number
  app: AppId
  title: string
  fileId?: string
  folderId?: string
  x: number
  y: number
  w: number
  h: number
  z: number
  minimized: boolean
  maximized: boolean
}

export const APP_META: Record<AppId, { name: string; w: number; h: number }> = {
  files: { name: 'Files', w: 720, h: 460 },
  editor: { name: 'Documents', w: 760, h: 520 },
  sheet: { name: 'Spreadsheet', w: 820, h: 500 },
  terminal: { name: 'Terminal', w: 680, h: 400 },
  browser: { name: 'Browser', w: 820, h: 520 },
  settings: { name: 'Settings', w: 600, h: 460 },
  wallet: { name: 'Wallet', w: 520, h: 480 },
}

let seq = 0

export const useWindows = defineStore('windows', () => {
  const windows = ref<AppWindow[]>([])
  const topZ = ref(10)

  const focusedId = computed(() => {
    const visible = windows.value.filter((w) => !w.minimized)
    if (!visible.length) return null
    return visible.reduce((a, b) => (a.z > b.z ? a : b)).id
  })

  function open(app: AppId, opts: { fileId?: string; folderId?: string; title?: string } = {}): AppWindow {
    // Re-use a window that already shows this file (or the singleton app).
    const existing = windows.value.find(
      (w) => w.app === app && (opts.fileId ? w.fileId === opts.fileId : !w.fileId && ['terminal', 'settings', 'wallet', 'browser'].includes(app)),
    )
    if (existing) {
      if (opts.folderId) existing.folderId = opts.folderId
      focus(existing.id)
      return existing
    }
    const meta = APP_META[app]
    const offset = (windows.value.length % 6) * 28
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800
    const w: AppWindow = {
      id: ++seq,
      app,
      title: opts.title ?? meta.name,
      fileId: opts.fileId,
      folderId: opts.folderId,
      w: Math.min(meta.w, vw - 40),
      h: Math.min(meta.h, vh - 140),
      x: Math.max(12, Math.min(80 + offset, vw - meta.w - 20)),
      y: Math.max(12, 40 + offset),
      z: ++topZ.value,
      minimized: false,
      maximized: false,
    }
    windows.value.push(w)
    return w
  }

  function find(id: number) {
    return windows.value.find((w) => w.id === id)
  }
  function focus(id: number) {
    const w = find(id)
    if (!w) return
    w.minimized = false
    w.z = ++topZ.value
  }
  function close(id: number) {
    windows.value = windows.value.filter((w) => w.id !== id)
  }
  function minimize(id: number) {
    const w = find(id)
    if (w) w.minimized = true
  }
  function toggleMaximize(id: number) {
    const w = find(id)
    if (w) {
      w.maximized = !w.maximized
      focus(id)
    }
  }
  /** Taskbar click: focus, or minimise if already focused. */
  function toggleFromTaskbar(id: number) {
    const w = find(id)
    if (!w) return
    if (!w.minimized && focusedId.value === id) w.minimized = true
    else focus(id)
  }
  function move(id: number, x: number, y: number) {
    const w = find(id)
    if (!w) return
    w.x = x
    w.y = y
  }
  function setTitle(id: number, title: string, fileId?: string) {
    const w = find(id)
    if (!w) return
    w.title = title
    if (fileId) w.fileId = fileId
  }
  function closeAll() {
    windows.value = []
  }

  return { windows, focusedId, open, focus, close, minimize, toggleMaximize, toggleFromTaskbar, move, setTitle, closeAll }
})
