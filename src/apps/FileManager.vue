<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  Home, FileText, Download, FolderKanban, Folder, File, Table2, FolderPlus, FilePlus2, Upload, Pencil, Trash2, ExternalLink, ChevronRight, Sheet as SheetIcon, FileType2, ArrowUp,
} from 'lucide-vue-next'
import PromptDialog from '@/components/PromptDialog.vue'
import ModalDialog from '@/components/ModalDialog.vue'
import { useFiles } from '@/stores/files'
import { useWindows, type AppWindow } from '@/stores/windows'
import { useToasts } from '@/stores/toasts'
import { useDemo } from '@/stores/demo'
import { fileKind, MAX_FILE_BYTES, type VfsNode } from '@/lib/vfs'
import { validateFileName } from '@/lib/validation'
import { exportFile } from '@/lib/download'
import { serializeSheet } from '@/lib/spreadsheet'
import { openFileInApp } from './open'

const props = defineProps<{ win: AppWindow }>()
const files = useFiles()
const wm = useWindows()
const toasts = useToasts()
const demo = useDemo()

const home = computed(() => files.state!.homeId)
const folderId = ref(props.win.folderId ?? home.value)
const selectedId = ref<string | null>(null)
const renaming = ref<VfsNode | null>(null)
const deleting = ref<VfsNode | null>(null)
const creatingFolder = ref(false)
const uploadInput = ref<HTMLInputElement>()

onMounted(() => demo.mark('files'))

const places = computed(() => [
  { label: 'Home', icon: Home, id: home.value },
  { label: 'Documents', icon: FileText, id: files.resolve(home.value, 'Documents') },
  { label: 'Downloads', icon: Download, id: files.resolve(home.value, 'Downloads') },
  { label: 'Projects', icon: FolderKanban, id: files.resolve(home.value, 'Projects') },
].filter((p) => p.id))

const items = computed(() => files.list(folderId.value))
const selected = computed(() => (selectedId.value ? files.get(selectedId.value) : undefined))
const crumbs = computed(() => {
  const list: VfsNode[] = []
  let cur = files.get(folderId.value)
  while (cur && cur.parentId) {
    list.unshift(cur)
    cur = files.get(cur.parentId)
  }
  return list
})
const parentId = computed(() => files.get(folderId.value)?.parentId ?? null)

function go(id: string | null | undefined) {
  if (!id) return
  folderId.value = id
  selectedId.value = null
}

function iconFor(n: VfsNode) {
  if (n.type === 'folder') return Folder
  return ({ document: FileText, spreadsheet: Table2, text: File, other: File } as const)[fileKind(n.name)]
}

function open(n: VfsNode) {
  if (n.type === 'folder') return go(n.id)
  openFileInApp(n)
}

function onItemClick(n: VfsNode) {
  if (selectedId.value === n.id) open(n)
  else selectedId.value = n.id
}

function guard<T>(fn: () => T): T | undefined {
  try {
    return fn()
  } catch (e) {
    toasts.push('error', 'Action failed', (e as Error).message)
    return undefined
  }
}

function newFile(kind: 'document' | 'spreadsheet' | 'text') {
  const base = kind === 'document' ? 'Untitled document.doc' : kind === 'spreadsheet' ? 'Untitled spreadsheet.sheet' : 'untitled.txt'
  const content = kind === 'spreadsheet' ? serializeSheet({}) : ''
  const node = guard(() => files.create(folderId.value, files.uniqueName(folderId.value, base), 'file', content))
  if (!node) return
  selectedId.value = node.id
  if (kind === 'document') demo.mark('create-doc')
  toasts.push('success', `Created ${node.name}`)
  openFileInApp(node)
}

function createFolder(name: string) {
  const node = guard(() => files.create(folderId.value, name, 'folder'))
  creatingFolder.value = false
  if (node) selectedId.value = node.id
}

function doRename(name: string) {
  const target = renaming.value
  renaming.value = null
  if (!target) return
  const node = guard(() => files.rename(target.id, name))
  if (node) {
    wm.windows.filter((w) => w.fileId === node.id).forEach((w) => wm.setTitle(w.id, node.name))
  }
}

function doDelete() {
  const target = deleting.value
  deleting.value = null
  if (!target) return
  const count = guard(() => files.remove(target.id))
  if (count) {
    wm.windows.filter((w) => w.fileId && !files.get(w.fileId)).forEach((w) => wm.close(w.id))
    selectedId.value = null
    toasts.push('success', `Deleted ${target.name}`)
  }
}

async function onUpload(e: Event) {
  const input = e.target as HTMLInputElement
  const list = Array.from(input.files ?? [])
  input.value = ''
  for (const f of list) {
    if (f.size > MAX_FILE_BYTES) {
      toasts.push('error', `${f.name} is too large`, 'The demo workspace accepts text files up to 512 KB.')
      continue
    }
    const v = validateFileName(f.name)
    if (!v.ok) {
      toasts.push('error', 'Invalid file name', v.error)
      continue
    }
    const text = await f.text()
    if (/[\u0000-\u0008\u000E-\u001F]/.test(text.slice(0, 2000))) {
      toasts.push('error', `${f.name} looks like a binary file`, 'Only text-based files (txt, csv, md, code, .doc exports) can be opened in this demo.')
      continue
    }
    const node = guard(() => files.create(folderId.value, files.uniqueName(folderId.value, f.name), 'file', text))
    if (node) toasts.push('success', `Uploaded ${node.name}`)
  }
}

function validateName(v: string) {
  const r = validateFileName(v)
  return r.ok ? null : r.error
}
</script>

<template>
  <div class="flex h-full text-sm">
    <aside class="hidden w-40 shrink-0 border-r border-slate-200 bg-slate-50 p-2 sm:block">
      <p class="px-2 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">Places</p>
      <button
        v-for="p in places"
        :key="p.label"
        class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left"
        :class="folderId === p.id ? 'bg-brand-500/10 font-semibold text-brand-500' : 'text-slate-700 hover:bg-slate-200/60'"
        @click="go(p.id)"
      >
        <component :is="p.icon" class="h-4 w-4" /> {{ p.label }}
      </button>
      <p class="mt-4 px-2 text-[10px] leading-snug text-slate-400">Used {{ (files.usedBytes / 1024).toFixed(1) }} KB of 4 MB demo storage</p>
    </aside>

    <div class="flex min-w-0 flex-1 flex-col">
      <div class="scrollbar-thin flex items-center gap-1 overflow-x-auto border-b border-slate-200 p-1.5 [&>*]:shrink-0">
        <button class="btn-ghost btn-sm" title="New document" data-testid="fm-new-doc" @click="newFile('document')"><FileType2 class="h-4 w-4" /> <span class="hidden md:inline">Document</span></button>
        <button class="btn-ghost btn-sm" title="New spreadsheet" @click="newFile('spreadsheet')"><SheetIcon class="h-4 w-4" /> <span class="hidden md:inline">Sheet</span></button>
        <button class="btn-ghost btn-sm" title="New text file" @click="newFile('text')"><FilePlus2 class="h-4 w-4" /> <span class="hidden md:inline">Text</span></button>
        <button class="btn-ghost btn-sm" title="New folder" data-testid="fm-new-folder" @click="creatingFolder = true"><FolderPlus class="h-4 w-4" /> <span class="hidden md:inline">Folder</span></button>
        <button class="btn-ghost btn-sm" title="Upload" @click="uploadInput?.click()"><Upload class="h-4 w-4" /> <span class="hidden md:inline">Upload</span></button>
        <input ref="uploadInput" type="file" multiple class="hidden" accept=".txt,.md,.csv,.json,.doc,.sheet,.html,.css,.js,.ts,.py,.sh,.log,text/*" @change="onUpload" />
        <span class="mx-1 h-5 w-px bg-slate-200" />
        <button class="btn-ghost btn-sm" :disabled="!selected" title="Open" @click="selected && open(selected)"><ExternalLink class="h-4 w-4" /></button>
        <button class="btn-ghost btn-sm" :disabled="!selected || selected.type !== 'file'" title="Download" @click="selected && exportFile(selected.name, selected.content)"><Download class="h-4 w-4" /></button>
        <button class="btn-ghost btn-sm" :disabled="!selected || files.isProtected(selected.id)" title="Rename" data-testid="fm-rename" @click="renaming = selected ?? null"><Pencil class="h-4 w-4" /></button>
        <button class="btn-ghost btn-sm text-rose-600" :disabled="!selected || files.isProtected(selected.id)" title="Delete" data-testid="fm-delete" @click="deleting = selected ?? null"><Trash2 class="h-4 w-4" /></button>
      </div>

      <nav class="flex items-center gap-1 overflow-x-auto border-b border-slate-100 px-3 py-1.5 text-xs text-slate-500" aria-label="Path">
        <button class="rounded p-0.5 hover:bg-slate-100 disabled:opacity-30" :disabled="!parentId" aria-label="Up one level" @click="go(parentId)"><ArrowUp class="h-3.5 w-3.5" /></button>
        <span>/</span>
        <template v-for="(c, i) in crumbs" :key="c.id">
          <button class="whitespace-nowrap rounded px-1 hover:bg-slate-100 hover:text-navy-900" :class="i === crumbs.length - 1 && 'font-semibold text-navy-900'" @click="go(c.id)">{{ c.name }}</button>
          <ChevronRight v-if="i < crumbs.length - 1" class="h-3 w-3 shrink-0" />
        </template>
      </nav>

      <div class="flex gap-1 overflow-x-auto border-b border-slate-100 px-2 py-1.5 sm:hidden">
        <button v-for="p in places" :key="p.label" class="whitespace-nowrap rounded-full px-3 py-1 text-xs" :class="folderId === p.id ? 'bg-brand-500 text-white' : 'bg-slate-100 text-slate-700'" @click="go(p.id)">{{ p.label }}</button>
      </div>

      <div class="scrollbar-thin min-h-0 flex-1 overflow-auto p-2" @click.self="selectedId = null">
        <ul class="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-1" data-testid="fm-items">
          <li v-for="n in items" :key="n.id">
            <button
              class="flex w-full flex-col items-center gap-1 rounded-lg p-2 text-center"
              :class="selectedId === n.id ? 'bg-brand-500/10 ring-1 ring-brand-400' : 'hover:bg-slate-100'"
              :title="n.name"
              :data-name="n.name"
              @click="onItemClick(n)"
              @dblclick="open(n)"
            >
              <component :is="iconFor(n)" class="h-9 w-9" :class="n.type === 'folder' ? 'fill-brand-300/40 text-brand-500' : fileKind(n.name) === 'spreadsheet' ? 'text-emerald-600' : fileKind(n.name) === 'document' ? 'text-brand-500' : 'text-slate-500'" stroke-width="1.5" />
              <span class="line-clamp-2 w-full break-words text-xs text-slate-700">{{ n.name }}</span>
            </button>
          </li>
        </ul>
        <p v-if="!items.length" class="py-10 text-center text-xs text-slate-400">This folder is empty. Create a document or upload a file.</p>
      </div>
      <p class="border-t border-slate-100 px-3 py-1 text-[11px] text-slate-400">{{ items.length }} items · tap once to select, again to open</p>
    </div>

    <PromptDialog v-if="creatingFolder" title="New folder" label="Folder name" initial="New folder" confirm-text="Create" :validate="validateName" @close="creatingFolder = false" @submit="createFolder" />
    <PromptDialog v-if="renaming" title="Rename" label="New name" :initial="renaming.name" confirm-text="Rename" :validate="validateName" @close="renaming = null" @submit="doRename" />
    <ModalDialog v-if="deleting" :title="`Delete ${deleting.name}?`" @close="deleting = null">
      <p class="text-sm text-slate-600">{{ deleting.type === 'folder' ? 'This folder and everything inside it will be permanently deleted.' : 'This file will be permanently deleted.' }}</p>
      <template #actions>
        <button class="btn-ghost" @click="deleting = null">Cancel</button>
        <button class="btn-danger" data-testid="confirm-delete" @click="doDelete">Delete</button>
      </template>
    </ModalDialog>
  </div>
</template>
