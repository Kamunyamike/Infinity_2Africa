<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { Folder, FileText, Terminal, Table2, Globe, Wifi, BatteryFull } from 'lucide-vue-next'

/** Live, code-rendered miniature of the CloudDesk desktop (not a screenshot). */
defineProps<{ phone?: boolean }>()
const lines = ['$ whoami', 'amani', '$ ls Documents', 'Proposal.doc  Invoice-May.sheet', '$ echo "Ready to work" ', 'Ready to work']
const shown = ref(1)
let t: ReturnType<typeof setInterval>
onMounted(() => {
  t = setInterval(() => (shown.value = shown.value >= lines.length ? 1 : shown.value + 1), 900)
})
onBeforeUnmount(() => clearInterval(t))
</script>

<template>
  <div v-if="phone" class="relative mx-auto w-[260px] rounded-[2.6rem] border border-white/15 bg-navy-950 p-2.5 shadow-2xl shadow-accent-400/10 sm:w-[290px]">
    <div class="absolute left-1/2 top-4 z-10 h-5 w-20 -translate-x-1/2 rounded-full bg-navy-950" />
    <div class="overflow-hidden rounded-[2.1rem]">
      <div class="flex items-center justify-between bg-navy-950 px-6 pb-1 pt-3 text-[10px] text-white/80">
        <span>9:41</span>
        <span class="flex items-center gap-1"><Wifi class="h-3 w-3" /><BatteryFull class="h-3 w-3" /></span>
      </div>
      <div class="relative h-[480px] sm:h-[530px]" style="background: radial-gradient(400px 300px at 80% 110%, #0e7490 0%, transparent 60%), linear-gradient(160deg, #0a1630, #0b1d3f)">
        <div class="flex items-center justify-between bg-navy-950/70 px-3 py-1.5 text-[9px] text-white/80">
          <span class="flex items-center gap-1"><span class="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Running · 2 vCPU</span>
          <span class="font-mono">00:14:32</span>
        </div>
        <div class="grid grid-cols-4 gap-3 p-4 text-center text-[9px] text-white/90">
          <div v-for="a in [{ i: Folder, n: 'Files' }, { i: FileText, n: 'Docs' }, { i: Table2, n: 'Sheets' }, { i: Terminal, n: 'Terminal' }]" :key="a.n" class="flex flex-col items-center gap-1">
            <span class="grid h-10 w-10 place-items-center rounded-xl bg-white/10 ring-1 ring-white/10"><component :is="a.i" class="h-5 w-5 text-accent-300" /></span>
            {{ a.n }}
          </div>
        </div>
        <div class="mx-3 overflow-hidden rounded-xl border border-white/10 bg-navy-950/90 shadow-xl">
          <div class="flex items-center gap-1.5 border-b border-white/10 px-2.5 py-1.5">
            <span class="h-2 w-2 rounded-full bg-rose-400" /><span class="h-2 w-2 rounded-full bg-amber-400" /><span class="h-2 w-2 rounded-full bg-emerald-400" />
            <span class="ml-1 text-[9px] text-white/60">Terminal</span>
          </div>
          <div class="h-28 p-2.5 font-mono text-[9.5px] leading-relaxed text-emerald-300">
            <div v-for="(l, i) in lines.slice(0, shown)" :key="i" :class="l.startsWith('$') ? 'text-accent-300' : 'text-slate-300'">{{ l }}</div>
            <span class="inline-block h-3 w-1.5 animate-pulse bg-accent-300 align-middle" />
          </div>
        </div>
        <div class="mx-3 mt-3 rounded-xl border border-white/10 bg-white p-3 shadow-xl">
          <p class="text-[10px] font-bold text-navy-900">Proposal.doc</p>
          <div class="mt-2 space-y-1.5">
            <div class="h-1.5 w-11/12 rounded bg-slate-200" /><div class="h-1.5 w-9/12 rounded bg-slate-200" /><div class="h-1.5 w-10/12 rounded bg-slate-200" />
          </div>
        </div>
        <div class="absolute inset-x-3 bottom-3 flex items-center justify-around rounded-2xl bg-navy-950/80 px-2 py-2 ring-1 ring-white/10">
          <component :is="i" v-for="(i, k) in [Folder, FileText, Table2, Terminal, Globe]" :key="k" class="h-4 w-4 text-white/80" />
        </div>
      </div>
    </div>
  </div>

  <div v-else class="overflow-hidden rounded-2xl border border-navy-900/10 shadow-2xl shadow-navy-900/20">
    <div class="flex items-center gap-2 bg-navy-950 px-3 py-2">
      <span class="h-2.5 w-2.5 rounded-full bg-rose-400" /><span class="h-2.5 w-2.5 rounded-full bg-amber-400" /><span class="h-2.5 w-2.5 rounded-full bg-emerald-400" />
      <span class="ml-3 flex-1 truncate rounded-md bg-white/5 px-3 py-1 text-[11px] text-slate-400">clouddesk.africa/app/computer</span>
    </div>
    <div class="relative aspect-[16/9] min-h-[260px]" style="background: radial-gradient(700px 400px at 85% 110%, #0e7490 0%, transparent 60%), radial-gradient(600px 300px at 10% -10%, #1d4ed8 0%, transparent 55%), linear-gradient(160deg, #0a1630, #0b1d3f)">
      <div class="absolute left-[4%] top-[8%] w-[46%] overflow-hidden rounded-lg border border-white/10 bg-white shadow-2xl">
        <div class="flex items-center gap-1.5 border-b bg-slate-50 px-2 py-1 text-[10px] text-slate-500"><FileText class="h-3 w-3" /> Client proposal.doc</div>
        <div class="space-y-2 p-3">
          <p class="font-display text-[13px] font-bold text-navy-900">Website redesign proposal</p>
          <div class="h-1.5 w-full rounded bg-slate-200" /><div class="h-1.5 w-11/12 rounded bg-slate-200" /><div class="h-1.5 w-10/12 rounded bg-slate-200" /><div class="h-1.5 w-8/12 rounded bg-slate-200" />
        </div>
      </div>
      <div class="absolute right-[4%] top-[18%] w-[44%] overflow-hidden rounded-lg border border-white/10 bg-navy-950/95 shadow-2xl">
        <div class="border-b border-white/10 px-2 py-1 text-[10px] text-slate-400">Terminal</div>
        <div class="h-24 p-2 font-mono text-[10px] leading-relaxed sm:h-28">
          <div v-for="(l, i) in lines.slice(0, shown)" :key="i" :class="l.startsWith('$') ? 'text-accent-300' : 'text-slate-300'">{{ l }}</div>
        </div>
      </div>
      <div class="absolute bottom-[14%] left-[22%] w-[40%] overflow-hidden rounded-lg border border-white/10 bg-white shadow-2xl">
        <div class="border-b bg-slate-50 px-2 py-1 text-[10px] text-slate-500">Invoice-May.sheet</div>
        <div class="grid grid-cols-3 text-[9px]">
          <div v-for="(c, i) in ['Item', 'Hours', 'KES', 'Design', '12', '36,000', 'Build', '20', '60,000', 'Total', '32', '96,000']" :key="i" class="border-b border-r border-slate-100 px-1.5 py-1" :class="i < 3 || i > 8 ? 'font-bold text-navy-900' : 'text-slate-600'">{{ c }}</div>
        </div>
      </div>
      <div class="absolute inset-x-0 bottom-0 flex items-center justify-between bg-navy-950/80 px-3 py-1.5 text-[10px] text-white/80 backdrop-blur">
        <span class="flex items-center gap-3"><Folder class="h-3.5 w-3.5" /><FileText class="h-3.5 w-3.5" /><Table2 class="h-3.5 w-3.5" /><Terminal class="h-3.5 w-3.5" /><Globe class="h-3.5 w-3.5" /></span>
        <span class="flex items-center gap-2"><span class="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Running · 18.40 cr left</span>
      </div>
    </div>
  </div>
</template>
