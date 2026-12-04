<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { Bold, Italic, Underline, Heading1, Heading2, List, ListOrdered, Quote, Save, Download, Undo2, Redo2, Pilcrow } from 'lucide-vue-next'
import PromptDialog from '@/components/PromptDialog.vue'
import { useFiles } from '@/stores/files'
import { useWindows, type AppWindow } from '@/stores/windows'
import { useToasts } from '@/stores/toasts'
import { useDemo } from '@/stores/demo'
import { fileKind } from '@/lib/vfs'
import { htmlToText, sanitizeDocHtml, validateFileName } from '@/lib/validation'
import { exportFile } from '@/lib/download'

const props = defineProps<{ win: AppWindow }>()
const files = useFiles()
const wm = useWindows()
const toasts = useToasts()
const demo = useDemo()

const fileId = ref<string | undefined>(props.win.fileId)
const file = computed(() => (fileId.value ? files.get(fileId.value) : undefined))
const rich = computed(() => !file.value || fileKind(file.value.name) === 'document')
const editor = ref<HTMLDivElement>()
const plain = ref('')
const dirty = ref(false)
const askName = ref(false)
const words = ref(0)
const savedAt = ref<number | null>(file.value?.updatedAt ?? null)

onMounted(async () => {
  await nextTick()
  if (rich.value && editor.value) {
    editor.value.innerHTML = file.value ? sanitizeDocHtml(file.value.content) || '<p><br></p>' : '<h1>Untitled document</h1><p>Start typing…</p>'
    countWords()
    editor.value.focus()
  } else {
    plain.value = file.value?.content ?? ''
    countWords()
  }
})

function countWords() {
  const text = rich.value ? htmlToText(editor.value?.innerHTML ?? '') : plain.value
  words.value = text.trim() ? text.trim().split(/\s+/).length : 0
}
function onInput() {
  dirty.value = true
  countWords()
}

function cmd(command: string, value?: string) {
  editor.value?.focus()
  // execCommand is deprecated but universally supported and adequate for a prototype editor.
  document.execCommand(command, false, value)
  onInput()
}

function currentContent(): string {
  return rich.value ? sanitizeDocHtml(editor.value?.innerHTML ?? '') : plain.value
}

function save() {
  if (!file.value) {
    askName.value = true
    return
  }
  try {
    files.write(file.value.id, currentContent())
    dirty.value = false
    savedAt.value = Date.now()
    demo.mark('save-doc')
    toasts.push('success', 'Saved', `${file.value.name} saved to persistent storage.`, 2500)
  } catch (e) {
    toasts.push('error', 'Save failed', (e as Error).message)
  }
}

function saveAs(name: string) {
  askName.value = false
  const finalName = /\.doc$/i.test(name) ? name : `${name}.doc`
  const docs = files.resolve(files.state!.homeId, 'Documents') ?? files.state!.homeId
  try {
    const node = files.create(docs, files.uniqueName(docs, finalName), 'file', currentContent())
    fileId.value = node.id
    wm.setTitle(props.win.id, node.name, node.id)
    dirty.value = false
    savedAt.value = Date.now()
    demo.mark('create-doc')
    demo.mark('save-doc')
    toasts.push('success', 'Saved', `${node.name} saved in Documents.`, 2500)
  } catch (e) {
    toasts.push('error', 'Save failed', (e as Error).message)
  }
}

function download() {
  exportFile(file.value?.name ?? 'Untitled document.doc', currentContent())
}

function onKey(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault()
    save()
  }
}
function validate(v: string) {
  const r = validateFileName(v)
  return r.ok ? null : r.error
}
const tools = [
  { icon: Undo2, label: 'Undo', run: () => cmd('undo') },
  { icon: Redo2, label: 'Redo', run: () => cmd('redo') },
  { sep: true },
  { icon: Bold, label: 'Bold', run: () => cmd('bold') },
  { icon: Italic, label: 'Italic', run: () => cmd('italic') },
  { icon: Underline, label: 'Underline', run: () => cmd('underline') },
  { sep: true },
  { icon: Heading1, label: 'Heading 1', run: () => cmd('formatBlock', 'H1') },
  { icon: Heading2, label: 'Heading 2', run: () => cmd('formatBlock', 'H2') },
  { icon: Pilcrow, label: 'Paragraph', run: () => cmd('formatBlock', 'P') },
  { icon: Quote, label: 'Quote', run: () => cmd('formatBlock', 'BLOCKQUOTE') },
  { icon: List, label: 'Bulleted list', run: () => cmd('insertUnorderedList') },
  { icon: ListOrdered, label: 'Numbered list', run: () => cmd('insertOrderedList') },
] as const
</script>

<template>
  <div class="flex h-full flex-col bg-slate-100" @keydown="onKey">
    <div class="flex flex-wrap items-center gap-0.5 border-b border-slate-200 bg-white px-2 py-1">
      <template v-if="rich">
        <template v-for="(t, i) in tools" :key="i">
          <span v-if="'sep' in t" class="mx-1 h-5 w-px bg-slate-200" />
          <button v-else class="grid h-8 w-8 place-items-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-navy-900" :title="t.label" :aria-label="t.label" @mousedown.prevent @click="t.run()">
            <component :is="t.icon" class="h-4 w-4" />
          </button>
        </template>
      </template>
      <span v-else class="px-2 text-xs text-slate-500">Plain text</span>
      <div class="ml-auto flex items-center gap-1">
        <button class="btn-ghost btn-sm" title="Download" @click="download"><Download class="h-4 w-4" /><span class="hidden sm:inline">Download</span></button>
        <button class="btn-primary btn-sm" data-testid="editor-save" @click="save"><Save class="h-4 w-4" /> Save</button>
      </div>
    </div>
    <div class="scrollbar-thin min-h-0 flex-1 overflow-auto p-3 sm:p-6">
      <div
        v-if="rich"
        ref="editor"
        contenteditable="true"
        spellcheck="true"
        class="doc-content mx-auto min-h-full max-w-[720px] rounded-md bg-white px-6 py-8 text-[15px] leading-relaxed text-slate-800 shadow-sm outline-none sm:px-12"
        data-testid="doc-editor"
        @input="onInput"
      />
      <textarea v-else v-model="plain" class="mx-auto block h-full min-h-[300px] w-full max-w-[720px] resize-none rounded-md bg-white p-4 font-mono text-sm text-slate-800 shadow-sm outline-none" spellcheck="false" aria-label="File contents" @input="onInput" />
    </div>
    <footer class="flex items-center justify-between border-t border-slate-200 bg-white px-3 py-1 text-[11px] text-slate-500">
      <span>{{ words }} words</span>
      <span :class="dirty && 'text-amber-600'" data-testid="editor-status">{{ dirty ? 'Unsaved changes' : savedAt ? `Saved ${new Date(savedAt).toLocaleTimeString()}` : 'Not saved yet' }}</span>
    </footer>
    <PromptDialog v-if="askName" title="Save document" label="File name (saved in Documents)" initial="My document.doc" confirm-text="Save" :validate="validate" @close="askName = false" @submit="saveAs" />
  </div>
</template>
