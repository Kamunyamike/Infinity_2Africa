<script setup lang="ts">
import { useToasts } from '@/stores/toasts'
import { CheckCircle2, Info, TriangleAlert, XCircle, X } from 'lucide-vue-next'
const toasts = useToasts()
const icon = { success: CheckCircle2, info: Info, warning: TriangleAlert, error: XCircle }
const tone = {
  success: 'text-emerald-500',
  info: 'text-brand-400',
  warning: 'text-amber-500',
  error: 'text-rose-500',
}
</script>

<template>
  <div class="pointer-events-none fixed inset-x-0 top-[4.5rem] z-[1000] flex flex-col items-center gap-2 px-3 sm:items-end sm:pr-5" aria-live="polite">
    <TransitionGroup name="pop">
      <div
        v-for="t in toasts.items"
        :key="t.id"
        class="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-navy-900/10 bg-white/95 p-3.5 shadow-xl shadow-navy-900/10 backdrop-blur"
        role="status"
      >
        <component :is="icon[t.kind]" class="mt-0.5 h-5 w-5 shrink-0" :class="tone[t.kind]" />
        <div class="min-w-0 flex-1">
          <p class="text-sm font-semibold text-navy-900">{{ t.title }}</p>
          <p v-if="t.message" class="mt-0.5 text-xs leading-relaxed text-slate-600">{{ t.message }}</p>
        </div>
        <button class="rounded p-0.5 text-slate-400 hover:text-slate-700" aria-label="Dismiss" @click="toasts.dismiss(t.id)">
          <X class="h-4 w-4" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>
