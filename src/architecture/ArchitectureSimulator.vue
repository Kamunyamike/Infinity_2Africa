<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import {
  Play, Pause, StepForward, RotateCcw, Smartphone, AppWindow as AppIcon, MonitorPlay, KeyRound, Server as ServerIcon, Wallet,
  CalendarClock, Workflow, Gauge, HardDrive, Box, Cloud, Cpu, MemoryStick, Clock3, Coins, Wifi, WifiOff, X,
} from 'lucide-vue-next'
import { EDGES, NODES, NODE_H, NODE_W, SCENARIOS, edgeKey, edgePath, nodeById, type NodeId, type NodeStatus } from './model'
import { usePlayer } from './usePlayer'
import { formatDuration } from '@/lib/billing'

const p = usePlayer()
const selected = ref<NodeId | null>(null)
const selectedNode = computed(() => (selected.value ? nodeById(selected.value) : null))

const icons: Record<NodeId, unknown> = {
  user: Smartphone, webapp: AppIcon, delivery: MonitorPlay, auth: KeyRound, api: ServerIcon, billing: Wallet,
  scheduler: CalendarClock, orchestrator: Workflow, monitoring: Gauge, server: Cloud, workspace: Box, storage: HardDrive,
}
const statusColor: Record<NodeStatus, { stroke: string; fill: string; dot: string; label: string }> = {
  idle: { stroke: '#2a3f6b', fill: '#0f2147', dot: '#64748b', label: 'Idle' },
  active: { stroke: '#22d3ee', fill: '#0e2f55', dot: '#22d3ee', label: 'Active' },
  ok: { stroke: '#10b981', fill: '#0f2a3f', dot: '#34d399', label: 'Healthy' },
  warn: { stroke: '#f59e0b', fill: '#2a2a2a', dot: '#fbbf24', label: 'Warning' },
  error: { stroke: '#f43f5e', fill: '#2e1a2a', dot: '#fb7185', label: 'Error' },
  offline: { stroke: '#475569', fill: '#111827', dot: '#475569', label: 'Offline' },
}

const activeEdge = computed(() => (p.packet.value ? edgeKey(p.packet.value.from, p.packet.value.to) : null))
const packetPath = computed(() => (p.packet.value ? edgePath(p.packet.value.from, p.packet.value.to) : ''))
const zones = [
  { label: 'CLIENT', x: 15, y: 30, w: 360, h: 470 },
  { label: 'CONTROL PLANE', x: 415, y: 30, w: 380, h: 290 },
  { label: 'COMPUTE', x: 820, y: 30, w: 170, h: 290 },
  { label: 'DATA & BILLING', x: 415, y: 340, w: 575, h: 120 },
]
const cpuPct = computed(() => ((p.metrics.vcpuUsedOthers + p.metrics.vcpu) / p.metrics.clusterVcpu) * 100)
const ramPct = computed(() => ((p.metrics.ramUsedOthers + p.metrics.ramGb) / p.metrics.clusterRamGb) * 100)
const levelColor = { info: 'text-slate-300', ok: 'text-emerald-300', warn: 'text-amber-300', error: 'text-rose-300' }
function fmtT(t: number) {
  return `T+${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`
}
// Animate the request "packet" along the active edge (JS rather than SMIL so it restarts reliably).
const pathEl = ref<SVGPathElement | null>(null)
const dot = ref<{ x: number; y: number } | null>(null)
let raf = 0
watch(
  () => p.packet.value?.key,
  () => {
    cancelAnimationFrame(raf)
    if (!p.packet.value) {
      dot.value = null
      return
    }
    const start = performance.now()
    const dur = 750 / p.speed.value
    const frame = (now: number) => {
      const el = pathEl.value
      if (!el) return
      const t = Math.min(1, (now - start) / dur)
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
      const pt = el.getPointAtLength(eased * el.getTotalLength())
      dot.value = { x: pt.x, y: pt.y }
      if (t < 1) raf = requestAnimationFrame(frame)
      else setTimeout(() => (dot.value = null), 200)
    }
    raf = requestAnimationFrame(frame)
  },
  { flush: 'post' },
)
onBeforeUnmount(() => cancelAnimationFrame(raf))

function choose(id: string) {
  const s = SCENARIOS.find((x) => x.id === id)
  if (s) p.reset(s)
}
</script>

<template>
  <div class="space-y-4">
    <!-- Scenario tabs -->
    <div class="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Scenarios">
      <button
        v-for="(s, i) in SCENARIOS"
        :key="s.id"
        role="tab"
        :aria-selected="p.scenario.value.id === s.id"
        class="shrink-0 rounded-xl border px-3.5 py-2 text-left text-sm transition-colors"
        :class="p.scenario.value.id === s.id ? 'border-accent-400 bg-accent-400/10 text-white' : 'border-white/10 text-slate-300 hover:border-white/30'"
        :data-testid="`scenario-${s.id}`"
        @click="choose(s.id)"
      >
        <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Simulation {{ i + 1 }}</span>
        <span class="block font-semibold">{{ s.title }}</span>
      </button>
    </div>

    <div class="grid gap-4 xl:grid-cols-[1fr_320px]">
      <div class="card-dark overflow-hidden">
        <!-- Controls -->
        <div class="flex flex-wrap items-center gap-2 border-b border-white/10 p-3">
          <button v-if="!p.playing.value" class="btn-accent btn-sm" data-testid="sim-play" @click="p.play()"><Play class="h-4 w-4" /> {{ p.finished.value ? 'Replay' : p.stepIndex.value >= 0 ? 'Resume' : p.scenario.value.id === 'launch' ? 'Simulate Launch' : 'Play' }}</button>
          <button v-else class="btn-accent btn-sm" @click="p.pause()"><Pause class="h-4 w-4" /> Pause</button>
          <button class="btn-dark-ghost btn-sm" :disabled="p.finished.value || p.playing.value" data-testid="sim-step" @click="p.step()"><StepForward class="h-4 w-4" /> Step</button>
          <button class="btn-dark-ghost btn-sm" @click="p.reset()"><RotateCcw class="h-4 w-4" /> Reset</button>
          <div class="ml-auto flex items-center gap-1 rounded-lg bg-white/5 p-0.5 text-xs">
            <button v-for="s in [0.5, 1, 2]" :key="s" class="rounded-md px-2 py-1" :class="p.speed.value === s ? 'bg-white/15 text-white' : 'text-slate-400'" @click="p.setSpeed(s)">{{ s }}×</button>
          </div>
          <span class="w-full text-xs text-slate-400 sm:w-auto">Step {{ Math.max(0, p.stepIndex.value + 1) }} / {{ p.scenario.value.steps.length }}</span>
        </div>
        <p class="border-b border-white/10 px-4 py-2 text-sm text-slate-300">{{ p.scenario.value.summary }}</p>

        <!-- Diagram -->
        <div class="overflow-x-auto">
          <svg viewBox="0 0 1040 540" class="block min-w-[760px]" role="img" aria-label="CloudDesk architecture diagram" data-testid="arch-diagram">
            <defs>
              <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
            </defs>
            <g v-for="z in zones" :key="z.label">
              <rect :x="z.x" :y="z.y" :width="z.w" :height="z.h" rx="14" fill="#ffffff05" stroke="#ffffff12" stroke-dasharray="4 4" />
              <text :x="z.x + 12" :y="z.y + 18" fill="#64748b" font-size="10" font-weight="700" letter-spacing="1.5">{{ z.label }}</text>
            </g>
            <g>
              <path
                v-for="e in EDGES"
                :key="edgeKey(e.a, e.b)"
                :d="e.d ?? edgePath(e.a, e.b)"
                fill="none"
                :stroke="activeEdge === edgeKey(e.a, e.b) ? '#22d3ee' : '#2a3f6b'"
                :stroke-width="activeEdge === edgeKey(e.a, e.b) ? 2.5 : 1.5"
                :class="activeEdge === edgeKey(e.a, e.b) && 'flow-line'"
              />
            </g>
            <g
              v-for="n in NODES"
              :key="n.id"
              class="cursor-pointer"
              role="button"
              :aria-label="`${n.label}: ${statusColor[p.status[n.id]].label}`"
              tabindex="0"
              :data-testid="`node-${n.id}`"
              :data-status="p.status[n.id]"
              @click="selected = n.id"
              @keydown.enter="selected = n.id"
            >
              <circle v-if="p.active.value.includes(n.id)" :cx="n.x" :cy="n.y" r="46" fill="none" stroke="#22d3ee" stroke-width="2" class="pulse-ring" />
              <rect
                :x="n.x - NODE_W / 2"
                :y="n.y - NODE_H / 2"
                :width="NODE_W"
                :height="NODE_H"
                rx="12"
                :fill="statusColor[p.status[n.id]].fill"
                :stroke="selected === n.id ? '#ffffff' : statusColor[p.status[n.id]].stroke"
                :stroke-width="p.active.value.includes(n.id) || selected === n.id ? 2.5 : 1.5"
                :filter="p.active.value.includes(n.id) ? 'url(#glow)' : undefined"
                style="transition: fill .3s, stroke .3s"
              />
              <foreignObject :x="n.x - NODE_W / 2 + 10" :y="n.y - 13" width="26" height="26">
                <component :is="icons[n.id]" class="h-[22px] w-[22px]" :style="{ color: statusColor[p.status[n.id]].dot }" />
              </foreignObject>
              <text :x="n.x - NODE_W / 2 + 42" :y="n.y - 3" fill="#fff" font-size="11.5" font-weight="600">{{ n.short ?? n.label }}</text>
              <text :x="n.x - NODE_W / 2 + 42" :y="n.y + 13" fill="#94a3b8" font-size="10">{{ n.sub }}</text>
              <circle :cx="n.x + NODE_W / 2 - 10" :cy="n.y - NODE_H / 2 + 10" r="4" :fill="statusColor[p.status[n.id]].dot" />
            </g>
            <path ref="pathEl" :d="packetPath || 'M 0 0'" fill="none" stroke="none" />
            <circle v-if="dot" :cx="dot.x" :cy="dot.y" r="6" fill="#67e8f9" filter="url(#glow)" data-testid="sim-packet" />
          </svg>
        </div>
        <div class="flex flex-wrap gap-x-4 gap-y-1 border-t border-white/10 px-4 py-2 text-[11px] text-slate-400">
          <span v-for="(c, k) in statusColor" :key="k" class="flex items-center gap-1.5"><span class="h-2 w-2 rounded-full" :style="{ background: c.dot }" />{{ c.label }}</span>
          <span class="ml-auto">Tap any component to learn what it does</span>
        </div>
      </div>

      <!-- Side panel -->
      <div class="space-y-4">
        <div class="card-dark p-4" data-testid="sim-metrics">
          <h3 class="flex items-center justify-between text-sm font-semibold text-white">Live metrics <span class="sim-badge-dark">Simulated</span></h3>
          <div class="mt-3 space-y-3 text-xs">
            <div>
              <div class="flex justify-between text-slate-300"><span class="flex items-center gap-1.5"><Cpu class="h-3.5 w-3.5" /> Cluster CPU</span><span>{{ p.metrics.vcpuUsedOthers + p.metrics.vcpu }} / {{ p.metrics.clusterVcpu }} vCPU</span></div>
              <div class="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10"><div class="h-full rounded-full transition-all duration-500" :class="cpuPct >= 100 ? 'bg-rose-500' : 'bg-accent-400'" :style="{ width: cpuPct + '%' }" /></div>
              <p class="mt-0.5 text-slate-500">This workspace: {{ p.metrics.vcpu }} vCPU</p>
            </div>
            <div>
              <div class="flex justify-between text-slate-300"><span class="flex items-center gap-1.5"><MemoryStick class="h-3.5 w-3.5" /> Cluster RAM</span><span>{{ p.metrics.ramUsedOthers + p.metrics.ramGb }} / {{ p.metrics.clusterRamGb }} GB</span></div>
              <div class="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10"><div class="h-full rounded-full bg-brand-400 transition-all duration-500" :class="ramPct >= 100 && '!bg-rose-500'" :style="{ width: ramPct + '%' }" /></div>
              <p class="mt-0.5 text-slate-500">This workspace: {{ p.metrics.ramGb }} GB</p>
            </div>
            <dl class="grid grid-cols-2 gap-2 pt-1">
              <div class="rounded-lg bg-white/5 p-2"><dt class="flex items-center gap-1 text-slate-400"><HardDrive class="h-3 w-3" /> Storage</dt><dd class="mt-0.5 font-semibold text-white">{{ p.metrics.storageMb.toFixed(2) }} MB</dd></div>
              <div class="rounded-lg bg-white/5 p-2"><dt class="flex items-center gap-1 text-slate-400"><Box class="h-3 w-3" /> Workspace</dt><dd class="mt-0.5 font-semibold capitalize text-white" data-testid="sim-ws-state">{{ p.metrics.workspaceState }}</dd></div>
              <div class="rounded-lg bg-white/5 p-2"><dt class="flex items-center gap-1 text-slate-400"><Clock3 class="h-3 w-3" /> Session</dt><dd class="mt-0.5 font-mono font-semibold text-white">{{ formatDuration(p.metrics.sessionSimSec * 1000) }}</dd></div>
              <div class="rounded-lg bg-white/5 p-2"><dt class="flex items-center gap-1 text-slate-400"><Coins class="h-3 w-3" /> Est. cost</dt><dd class="mt-0.5 font-semibold text-white">{{ p.metrics.cost.toFixed(2) }} cr</dd></div>
              <div class="rounded-lg bg-white/5 p-2"><dt class="flex items-center gap-1 text-slate-400"><Wallet class="h-3 w-3" /> Wallet</dt><dd class="mt-0.5 font-semibold" :class="p.metrics.wallet < 5 ? 'text-amber-300' : 'text-white'">{{ p.metrics.wallet.toFixed(2) }} cr</dd></div>
              <div class="rounded-lg bg-white/5 p-2"><dt class="flex items-center gap-1 text-slate-400"><component :is="p.metrics.connection === 'lost' ? WifiOff : Wifi" class="h-3 w-3" /> Stream</dt><dd class="mt-0.5 font-semibold capitalize" :class="p.metrics.connection === 'lost' ? 'text-amber-300' : 'text-white'">{{ p.metrics.connection }}</dd></div>
            </dl>
            <p class="flex items-center gap-1.5 text-slate-400"><span class="h-1.5 w-1.5 rounded-full" :class="p.metrics.billing ? 'animate-pulse bg-emerald-400' : 'bg-slate-500'" /> Billing {{ p.metrics.billing ? 'running · 12 cr/h' : 'stopped' }}</p>
          </div>
        </div>

        <div class="card-dark p-4">
          <h3 class="text-sm font-semibold text-white">Event log</h3>
          <ol class="scrollbar-thin mt-2 max-h-64 space-y-1.5 overflow-auto font-mono text-[11px]" data-testid="sim-log" aria-live="polite">
            <li v-for="e in p.log.value" :key="e.id" class="flex gap-2">
              <span class="shrink-0 text-slate-500">{{ fmtT(e.t) }}</span>
              <span :class="levelColor[e.level]">{{ e.text }}</span>
            </li>
          </ol>
        </div>
      </div>
    </div>

    <!-- Component detail -->
    <Transition name="pop">
      <div v-if="selectedNode" class="card-dark relative p-5" data-testid="node-detail">
        <button class="absolute right-3 top-3 rounded p-1 text-slate-400 hover:text-white" aria-label="Close details" @click="selected = null"><X class="h-4 w-4" /></button>
        <div class="flex items-center gap-3">
          <span class="grid h-10 w-10 place-items-center rounded-xl bg-white/10"><component :is="icons[selectedNode.id]" class="h-5 w-5 text-accent-300" /></span>
          <div>
            <h3 class="text-lg font-semibold text-white">{{ selectedNode.label }}</h3>
            <p class="text-xs text-slate-400">{{ selectedNode.sub }} · status: <span :style="{ color: statusColor[p.status[selectedNode.id]].dot }">{{ statusColor[p.status[selectedNode.id]].label }}</span></p>
          </div>
        </div>
        <div class="mt-4 grid gap-4 text-sm md:grid-cols-3">
          <div><p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Responsibility</p><p class="mt-1 text-slate-200">{{ selectedNode.responsibility }}</p></div>
          <div><p class="text-xs font-semibold uppercase tracking-wider text-slate-400">In production</p><p class="mt-1 text-slate-200">{{ selectedNode.production }}</p></div>
          <div><p class="text-xs font-semibold uppercase tracking-wider text-amber-300">In this prototype</p><p class="mt-1 text-slate-200">{{ selectedNode.prototype }}</p></div>
        </div>
      </div>
    </Transition>
  </div>
</template>
