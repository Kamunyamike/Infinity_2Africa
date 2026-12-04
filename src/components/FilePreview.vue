<script setup lang="ts">
import { computed } from 'vue'
import { Download } from 'lucide-vue-next'
import ModalDialog from './ModalDialog.vue'
import type { VfsNode } from '@/lib/vfs'
import { fileKind } from '@/lib/vfs'
import { sanitizeDocHtml } from '@/lib/validation'
import { Sheet, parseSheetFile, parseRef, refName } from '@/lib/spreadsheet'
import { exportFile } from '@/lib/download'

const props = defineProps<{ file: VfsNode; path: string }>()
const emit = defineEmits<{ close: [] }>()
const kind = computed(() => fileKind(props.file.name))
const html = computed(() => sanitizeDocHtml(props.file.content))
const grid = computed(() => {
  const cells = parseSheetFile(props.file.content)
  const sheet = new Sheet(cells)
  let rows = 0, cols = 0
  for (const k of Object.keys(cells)) {
    const p = parseRef(k)
    if (p) { rows = Math.max(rows, p.row + 1); cols = Math.max(cols, p.col + 1) }
  }
  return Array.from({ length: Math.min(rows, 30) }, (_, r) => Array.from({ length: Math.min(cols, 8) }, (_, c) => sheet.display(refName(c, r))))
})
</script>

<template>
  <ModalDialog :title="file.name" wide @close="emit('close')">
    <p class="-mt-2 mb-3 text-xs text-slate-500">{{ path }} · from persistent storage · last saved {{ new Date(file.updatedAt).toLocaleString() }}</p>
    <div class="max-h-[55vh] overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-4" data-testid="file-preview">
      <div v-if="kind === 'document'" class="doc-content prose-sm text-sm leading-relaxed text-slate-800" v-html="html" />
      <table v-else-if="kind === 'spreadsheet'" class="w-full border-collapse text-xs">
        <tr v-for="(row, r) in grid" :key="r">
          <td v-for="(v, c) in row" :key="c" class="border border-slate-200 bg-white px-2 py-1">{{ v }}</td>
        </tr>
      </table>
      <pre v-else class="whitespace-pre-wrap font-mono text-xs text-slate-800">{{ file.content || '(empty file)' }}</pre>
    </div>
    <template #actions>
      <button class="btn-ghost" @click="emit('close')">Close</button>
      <button class="btn-primary" @click="exportFile(file.name, file.content)"><Download class="h-4 w-4" /> Download</button>
    </template>
  </ModalDialog>
</template>
