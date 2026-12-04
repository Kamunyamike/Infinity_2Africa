<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Check, ChevronDown, ChevronUp, X, Sparkles, RotateCcw } from 'lucide-vue-next'
import { DEMO_STEPS, useDemo } from '@/stores/demo'
import { useAuth } from '@/stores/auth'

const demo = useDemo()
const auth = useAuth()
const route = useRoute()
const show = computed(() => demo.active && auth.isAuthenticated && route.name !== 'not-found')
const onDesktop = computed(() => route.name === 'workspace')
const done = computed(() => demo.progress === DEMO_STEPS.length)
// Tuck the guide away a few seconds after the journey is complete.
watch(done, (d) => {
  if (d) setTimeout(() => (demo.minimized = true), 8000)
})
</script>

<template>
  <Transition name="pop">
    <aside
      v-if="show"
      class="fixed z-[800] w-[calc(100%-1.5rem)] max-w-xs rounded-2xl border border-white/10 bg-navy-900/95 text-white shadow-2xl backdrop-blur"
      :class="onDesktop ? 'bottom-20 right-3' : 'bottom-20 right-3 md:bottom-4'"
      aria-label="Guided demo"
      data-testid="demo-guide"
    >
      <header class="flex items-center gap-2 px-3.5 py-2.5">
        <Sparkles class="h-4 w-4 text-accent-300" />
        <p class="min-w-0 flex-1 truncate text-sm font-semibold">
          Guided demo <span class="font-normal text-slate-400">{{ demo.progress }}/{{ DEMO_STEPS.length }}</span>
          <span v-if="demo.minimized && demo.nextStep" class="block truncate text-xs font-normal text-accent-300">Next: {{ demo.nextStep.title }}</span>
        </p>
        <button class="rounded p-1 text-slate-400 hover:text-white" :aria-label="demo.minimized ? 'Expand' : 'Collapse'" @click="demo.minimized = !demo.minimized">
          <component :is="demo.minimized ? ChevronUp : ChevronDown" class="h-4 w-4" />
        </button>
        <button class="rounded p-1 text-slate-400 hover:text-white" aria-label="Close guide" @click="demo.close()"><X class="h-4 w-4" /></button>
      </header>
      <div class="h-1 bg-white/10"><div class="h-full bg-accent-400 transition-all" :style="{ width: (demo.progress / DEMO_STEPS.length) * 100 + '%' }" /></div>
      <div v-if="!demo.minimized" class="px-3.5 py-3">
        <div v-if="done" class="text-sm">
          <p class="font-semibold text-emerald-300">Journey complete 🎉</p>
          <p class="mt-1 text-slate-300">You launched a cloud computer, worked in it, paid for usage and got your files back after shutdown.</p>
          <div class="mt-3 flex gap-2">
            <RouterLink to="/how-it-works" class="btn-accent btn-sm">See the architecture</RouterLink>
            <button class="btn-dark-ghost btn-sm" @click="demo.restart()"><RotateCcw class="h-3.5 w-3.5" /> Restart</button>
          </div>
        </div>
        <template v-else-if="demo.nextStep">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-accent-300">Next step</p>
          <p class="mt-0.5 font-semibold" data-testid="demo-next">{{ demo.nextStep.title }}</p>
          <p class="mt-0.5 text-xs text-slate-300">{{ demo.nextStep.hint }}</p>
        </template>
        <ol class="scrollbar-thin mt-3 max-h-40 space-y-1 overflow-auto text-xs sm:max-h-56">
          <li v-for="(s, i) in DEMO_STEPS" :key="s.id" class="flex items-center gap-2" :class="demo.completed.has(s.id) ? 'text-slate-400' : s.id === demo.nextStep?.id ? 'text-white' : 'text-slate-500'">
            <span class="grid h-4 w-4 shrink-0 place-items-center rounded-full text-[9px]" :class="demo.completed.has(s.id) ? 'bg-emerald-400 text-navy-900' : s.id === demo.nextStep?.id ? 'bg-accent-400 text-navy-900' : 'bg-white/10'">
              <Check v-if="demo.completed.has(s.id)" class="h-2.5 w-2.5" /><template v-else>{{ i + 1 }}</template>
            </span>
            <span :class="demo.completed.has(s.id) && 'line-through'">{{ s.title }}</span>
          </li>
        </ol>
      </div>
    </aside>
  </Transition>
</template>
