<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
const props = defineProps<{ title: string; dark?: boolean; wide?: boolean }>()
const emit = defineEmits<{ close: [] }>()
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') emit('close')
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
void props
</script>

<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[900] flex items-end justify-center bg-navy-950/60 p-3 backdrop-blur-sm sm:items-center" @mousedown.self="emit('close')">
      <div
        role="dialog"
        aria-modal="true"
        :aria-label="title"
        class="w-full rounded-2xl p-5 shadow-2xl"
        :class="[wide ? 'max-w-2xl' : 'max-w-md', dark ? 'bg-navy-800 text-white border border-white/10' : 'bg-white text-ink']"
      >
        <h2 class="text-lg font-semibold">{{ title }}</h2>
        <div class="mt-3"><slot /></div>
        <div v-if="$slots.actions" class="mt-5 flex flex-wrap justify-end gap-2"><slot name="actions" /></div>
      </div>
    </div>
  </Teleport>
</template>
