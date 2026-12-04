<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { Save, Download, Sigma } from 'lucide-vue-next'
import PromptDialog from '@/components/PromptDialog.vue'
import { useFiles } from '@/stores/files'
import { useWindows, type AppWindow } from '@/stores/windows'
import { useToasts } from '@/stores/toasts'
import { COLS, ROWS, Sheet, colName, parseSheetFile, refName, serializeSheet, toCsv, type Cells } from '@/lib/spreadsheet'
import { triggerDownload } from '@/lib/download'
import { validateFileName } from '@/lib/validation'

const props = defineProps<{ win: AppWindow }>()
const files = useFiles()
const wm = useWindows()
const toasts = useToasts()

const fileId = ref(props.win.fileId)
const file = computed(() => (fileId.value ? files.get(fileId.value) : undefined))
const cells = ref<Cells>(file.value ? parseSheetFile(file.value.content) : {})
const sel = ref({ c: 0, r: 0 })
const editing = ref(false)
const draft = ref('')
const dirty = ref(false)
const askName = ref(false)
const gridEl = ref<HTMLDivElement>()
const cellInput = ref<HTMLInputElement | null>(null)
function setCellInput(el: unknown) {
  cellInput.value = (el as HTMLInputElement | null) ?? null
}

const sheet = computed(() => new Sheet(cells.value))
const selRef = computed(() => refName(sel.value.c, sel.value.r))
const formulaBar = computed({
  get: () => (editing.value ? draft.value : cells.value[selRef.value] ?? ''),
  set: (v: string) => {
    editing.value = true
    draft.value = v
  },
})

function select(c: number, r: number) {
  if (editing.value) commit()
  sel.value = { c: Math.max(0, Math.min(COLS - 1, c)), r: Math.max(0, Math.min(ROWS - 1, r)) }
}
async function startEdit(initial?: string) {
  editing.value = true
  draft.value = initial ?? cells.value[selRef.value] ?? ''
  await nextTick()
  cellInput.value?.focus()
}
function commit() {
  if (!editing.value) return
  const v = draft.value.slice(0, 500)
  if ((cells.value[selRef.value] ?? '') !== v) {
    cells.value = { ...cells.value, [selRef.value]: v }
    dirty.value = true
  }
  editing.value = false
}
function cancel() {
  editing.value = false
  gridEl.value?.focus()
}
function onGridKey(e: KeyboardEvent) {
  if (editing.value) return
  const { c, r } = sel.value
  const moves: Record<string, [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], Tab: [1, 0] }
  if (moves[e.key]) {
    e.preventDefault()
    select(c + moves[e.key][0], r + moves[e.key][1])
  } else if (e.key === 'Enter' || e.key === 'F2') {
    e.preventDefault()
    startEdit()
  } else if (e.key === 'Delete' || e.key === 'Backspace') {
    cells.value = { ...cells.value, [selRef.value]: '' }
    dirty.value = true
  } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
    e.preventDefault()
    startEdit(e.key)
  } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault()
    save()
  }
}
function onCellInputKey(e: KeyboardEvent) {
  if (e.key === 'Enter') {
    e.preventDefault()
    commit()
    select(sel.value.c, sel.value.r + 1)
    gridEl.value?.focus()
  } else if (e.key === 'Tab') {
    e.preventDefault()
    commit()
    select(sel.value.c + 1, sel.value.r)
    gridEl.value?.focus()
  } else if (e.key === 'Escape') cancel()
}

function save() {
  commit()
  if (!file.value) {
    askName.value = true
    return
  }
  try {
    files.write(file.value.id, serializeSheet(cells.value))
    dirty.value = false
    toasts.push('success', 'Saved', `${file.value.name} saved.`, 2500)
  } catch (e) {
    toasts.push('error', 'Save failed', (e as Error).message)
  }
}
function saveAs(name: string) {
  askName.value = false
  const finalName = /\.sheet$/i.test(name) ? name : `${name}.sheet`
  const docs = files.resolve(files.state!.homeId, 'Documents') ?? files.state!.homeId
  try {
    const node = files.create(docs, files.uniqueName(docs, finalName), 'file', serializeSheet(cells.value))
    fileId.value = node.id
    wm.setTitle(props.win.id, node.name, node.id)
    dirty.value = false
    toasts.push('success', 'Saved', `${node.name} saved in Documents.`, 2500)
  } catch (e) {
    toasts.push('error', 'Save failed', (e as Error).message)
  }
}
function insertSum() {
  // Sum the contiguous numbers above the selected cell.
  let top = sel.value.r - 1
  while (top >= 0 && typeof sheet.value.value(refName(sel.value.c, top)) === 'number') top--
  if (top + 1 > sel.value.r - 1) {
    toasts.push('info', 'Nothing to sum', 'Select an empty cell directly below a column of numbers.')
    return
  }
  cells.value = { ...cells.value, [selRef.value]: `=SUM(${refName(sel.value.c, top + 1)}:${refName(sel.value.c, sel.value.r - 1)})` }
  dirty.value = true
}
function validate(v: string) {
  const r = validateFileName(v)
  return r.ok ? null : r.error
}
function isNumber(c: number, r: number) {
  return typeof sheet.value.value(refName(c, r)) === 'number'
}
function isError(c: number, r: number) {
  const v = sheet.value.value(refName(c, r))
  return typeof v === 'string' && v.startsWith('#')
}
</script>

<template>
  <div class="flex h-full flex-col bg-white text-sm">
    <div class="flex items-center gap-2 border-b border-slate-200 px-2 py-1.5">
      <span class="w-12 shrink-0 rounded bg-slate-100 px-2 py-1 text-center font-mono text-xs font-semibold text-navy-900" data-testid="sheet-ref">{{ selRef }}</span>
      <span class="font-mono text-xs italic text-slate-400">fx</span>
      <input
        v-model="formulaBar"
        class="min-w-0 flex-1 rounded border border-slate-200 px-2 py-1 font-mono text-xs focus:border-brand-400 focus:outline-none"
        aria-label="Formula bar"
        placeholder="Value or formula, e.g. =SUM(B2:B5)"
        data-testid="formula-bar"
        @keydown.enter.prevent="commit(); gridEl?.focus()"
        @keydown.esc="cancel"
      />
      <button class="btn-ghost btn-sm" title="AutoSum" @click="insertSum"><Sigma class="h-4 w-4" /></button>
      <button class="btn-ghost btn-sm" title="Download CSV" @click="triggerDownload((file?.name ?? 'sheet.sheet').replace(/\.sheet$/, '.csv'), toCsv(cells), 'text/csv')"><Download class="h-4 w-4" /></button>
      <button class="btn-primary btn-sm" data-testid="sheet-save" @click="save"><Save class="h-4 w-4" /> Save</button>
    </div>
    <div ref="gridEl" tabindex="0" class="scrollbar-thin min-h-0 flex-1 overflow-auto outline-none" @keydown="onGridKey" data-testid="sheet-grid">
      <table class="border-separate border-spacing-0 font-mono text-xs">
        <thead>
          <tr>
            <th class="sticky left-0 top-0 z-20 h-7 w-10 border-b border-r border-slate-200 bg-slate-100" />
            <th v-for="c in COLS" :key="c" class="sticky top-0 z-10 h-7 min-w-24 border-b border-r border-slate-200 bg-slate-100 font-semibold text-slate-500" :class="sel.c === c - 1 && 'bg-brand-500/15 text-brand-500'">{{ colName(c - 1) }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in ROWS" :key="r">
            <th class="sticky left-0 z-10 h-7 border-b border-r border-slate-200 bg-slate-100 px-1 font-semibold text-slate-500" :class="sel.r === r - 1 && 'bg-brand-500/15 text-brand-500'">{{ r }}</th>
            <td
              v-for="c in COLS"
              :key="c"
              class="relative h-7 min-w-24 max-w-40 cursor-cell truncate border-b border-r border-slate-100 px-1.5"
              :class="[
                sel.c === c - 1 && sel.r === r - 1 ? 'outline outline-2 -outline-offset-1 outline-brand-500' : '',
                isNumber(c - 1, r - 1) ? 'text-right' : '',
                isError(c - 1, r - 1) ? 'text-rose-600' : 'text-slate-800',
              ]"
              :data-cell="refName(c - 1, r - 1)"
              @click="select(c - 1, r - 1)"
              @dblclick="startEdit()"
            >
              <input
                v-if="editing && sel.c === c - 1 && sel.r === r - 1"
                :ref="setCellInput"
                v-model="draft"
                class="absolute inset-0 w-full bg-white px-1.5 font-mono text-xs outline-none"
                @keydown="onCellInputKey"
                @blur="commit"
              />
              <template v-else>{{ sheet.display(refName(c - 1, r - 1)) }}</template>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <footer class="flex items-center justify-between border-t border-slate-200 px-3 py-1 text-[11px] text-slate-500">
      <span>Functions: SUM · AVERAGE · MIN · MAX · COUNT · ROUND</span>
      <span :class="dirty && 'text-amber-600'">{{ dirty ? 'Unsaved changes' : 'All changes saved' }}</span>
    </footer>
    <PromptDialog v-if="askName" title="Save spreadsheet" label="File name (saved in Documents)" initial="My spreadsheet.sheet" confirm-text="Save" :validate="validate" @close="askName = false" @submit="saveAs" />
  </div>
</template>
