<script setup lang="ts">
import { computed } from 'vue'
import { Minus, Square, Copy, X } from 'lucide-vue-next'
import { useWindows, type AppWindow } from '@/stores/windows'

const props = defineProps<{ win: AppWindow; mobile: boolean; focused: boolean }>()
const wm = useWindows()

const style = computed(() => {
  if (props.mobile || props.win.maximized) return { zIndex: props.win.z }
  return { left: props.win.x + 'px', top: props.win.y + 'px', width: props.win.w + 'px', height: props.win.h + 'px', zIndex: props.win.z }
})

let drag: { dx: number; dy: number; id: number } | null = null
function onPointerDown(e: PointerEvent) {
  wm.focus(props.win.id)
  if (props.mobile || props.win.maximized || (e.target as HTMLElement).closest('button')) return
  drag = { dx: e.clientX - props.win.x, dy: e.clientY - props.win.y, id: e.pointerId }
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}
function onPointerMove(e: PointerEvent) {
  if (!drag) return
  const maxX = window.innerWidth - 80
  const maxY = window.innerHeight - 120
  wm.move(props.win.id, Math.min(maxX, Math.max(-props.win.w + 120, e.clientX - drag.dx)), Math.min(maxY, Math.max(0, e.clientY - drag.dy)))
}
function onPointerUp() {
  drag = null
}
</script>

<template>
  <section
    v-show="!win.minimized"
    class="pointer-events-auto flex flex-col overflow-hidden bg-white shadow-2xl transition-shadow"
    :class="[
      mobile || win.maximized ? 'absolute inset-0' : 'absolute rounded-xl',
      focused ? 'shadow-navy-950/50 ring-1 ring-accent-400/40' : 'shadow-navy-950/30 ring-1 ring-white/10',
    ]"
    :style="style"
    role="dialog"
    :aria-label="win.title"
    :data-testid="`window-${win.app}`"
    @pointerdown="wm.focus(win.id)"
  >
    <header
      class="flex h-10 shrink-0 select-none items-center gap-2 border-b border-slate-200 px-3"
      :class="[focused ? 'bg-slate-100' : 'bg-slate-50', !mobile && !win.maximized && 'cursor-grab active:cursor-grabbing']"
      style="touch-action: none"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @dblclick="!mobile && wm.toggleMaximize(win.id)"
    >
      <slot name="icon" />
      <h2 class="min-w-0 flex-1 truncate text-[13px] font-semibold text-navy-900">{{ win.title }}</h2>
      <button class="grid h-7 w-7 place-items-center rounded-md text-slate-500 hover:bg-slate-200 hover:text-navy-900" aria-label="Minimise" data-testid="win-minimize" @click="wm.minimize(win.id)"><Minus class="h-4 w-4" /></button>
      <button v-if="!mobile" class="grid h-7 w-7 place-items-center rounded-md text-slate-500 hover:bg-slate-200 hover:text-navy-900" :aria-label="win.maximized ? 'Restore' : 'Maximise'" @click="wm.toggleMaximize(win.id)">
        <component :is="win.maximized ? Copy : Square" class="h-3.5 w-3.5" />
      </button>
      <button class="grid h-7 w-7 place-items-center rounded-md text-slate-500 hover:bg-rose-500 hover:text-white" aria-label="Close" data-testid="win-close" @click="wm.close(win.id)"><X class="h-4 w-4" /></button>
    </header>
    <div class="relative min-h-0 flex-1">
      <slot />
    </div>
  </section>
</template>
