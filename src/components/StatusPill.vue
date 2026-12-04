<script setup lang="ts">
import { computed } from 'vue'
import type { WorkspaceStatus } from '@/stores/workspace'
const props = defineProps<{ status: WorkspaceStatus; dark?: boolean }>()
const map: Record<WorkspaceStatus, { label: string; dot: string; text: string }> = {
  stopped: { label: 'Stopped', dot: 'bg-slate-400', text: 'text-slate-600' },
  provisioning: { label: 'Provisioning', dot: 'bg-amber-400 animate-pulse', text: 'text-amber-600' },
  running: { label: 'Running', dot: 'bg-emerald-400', text: 'text-emerald-600' },
  stopping: { label: 'Stopping', dot: 'bg-amber-400 animate-pulse', text: 'text-amber-600' },
  error: { label: 'Error', dot: 'bg-rose-500', text: 'text-rose-600' },
}
const m = computed(() => map[props.status])
</script>

<template>
  <span
    class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold"
    :class="dark ? 'bg-white/10 text-white' : ['bg-navy-900/5', m.text]"
    data-testid="status-pill"
  >
    <span class="relative flex h-2 w-2">
      <span v-if="status === 'running'" class="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
      <span class="relative inline-flex h-2 w-2 rounded-full" :class="m.dot" />
    </span>
    {{ m.label }}
  </span>
</template>
