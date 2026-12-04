<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  Power, Monitor, FileText, Table2, File, Cpu, MemoryStick, HardDrive, Clock3, Wallet, ArrowRight, Settings, History, AlertTriangle,
} from 'lucide-vue-next'
import StatusPill from '@/components/StatusPill.vue'
import FilePreview from '@/components/FilePreview.vue'
import { useAuth } from '@/stores/auth'
import { useWorkspace, describeEndReason } from '@/stores/workspace'
import { useWallet } from '@/stores/wallet'
import { useFiles } from '@/stores/files'
import { useDemo } from '@/stores/demo'
import { PLANS, balanceLevel, formatCredits, formatHoursMinutes, remainingRuntimeMs, formatDuration, TIME_MULTIPLIER } from '@/lib/billing'
import { fileKind, type VfsNode } from '@/lib/vfs'

const auth = useAuth()
const ws = useWorkspace()
const wallet = useWallet()
const files = useFiles()
const demo = useDemo()
const router = useRouter()

const preview = ref<VfsNode | null>(null)
const firstName = computed(() => (auth.user?.name ?? '').split(' ')[0])
const greeting = computed(() => {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
})
const level = computed(() => balanceLevel(wallet.balance, ws.plan.hourlyRate))
const runtimeLeft = computed(() => formatHoursMinutes(remainingRuntimeMs(wallet.balance, ws.plan.hourlyRate)))
const recent = computed(() => files.recentFiles.slice(0, 6))

const last7 = computed(() => {
  const days: { label: string; hours: number }[] = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    d.setDate(d.getDate() - i)
    const end = d.getTime() + 86_400_000
    const ms = ws.sessions.filter((s) => s.startedAt >= d.getTime() && s.startedAt < end).reduce((a, s) => a + s.simDurationMs, 0)
    days.push({ label: d.toLocaleDateString(undefined, { weekday: 'short' }), hours: ms / 3_600_000 })
  }
  // include the current session today
  days[6].hours += ws.simElapsedMs / 3_600_000
  return days
})
const maxHours = computed(() => Math.max(1, ...last7.value.map((d) => d.hours)))

function launch() {
  if (ws.launch()) {
    demo.mark('launch')
    router.push('/app/computer')
  }
}
function openFile(f: VfsNode) {
  preview.value = f
  if (fileKind(f.name) === 'document') demo.mark('retrieve')
}
const icon = (n: string) => ({ document: FileText, spreadsheet: Table2, text: File, other: File })[fileKind(n)]
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p class="text-sm text-slate-500">{{ greeting }},</p>
        <h1 class="text-2xl font-bold text-navy-900 sm:text-3xl" data-testid="welcome">Welcome, {{ firstName }} 👋</h1>
      </div>
      <span class="sim-badge">Simulated infrastructure</span>
    </div>

    <!-- LAUNCH CARD -->
    <section class="relative overflow-hidden rounded-3xl bg-navy-900 p-6 text-white sm:p-8">
      <div class="pointer-events-none absolute inset-0" style="background: radial-gradient(500px 300px at 100% 100%, rgba(14,116,144,.55), transparent 60%), radial-gradient(400px 200px at 0% 0%, rgba(37,99,235,.35), transparent 60%)" />
      <div class="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div class="flex items-center gap-3">
            <StatusPill :status="ws.status" dark />
            <span class="text-xs text-slate-400">{{ ws.plan.name }} · {{ ws.plan.vcpu }} vCPU · {{ ws.plan.ramGb }} GB RAM</span>
          </div>
          <h2 class="mt-3 text-2xl font-bold sm:text-3xl">
            {{ ws.status === 'running' ? 'Your computer is running' : ws.status === 'provisioning' ? 'Your computer is starting…' : ws.status === 'stopping' ? 'Shutting down…' : ws.status === 'error' ? 'Launch failed' : 'Your computer is off' }}
          </h2>
          <p class="mt-1 text-sm text-slate-300">
            <template v-if="ws.status === 'running'">Session {{ formatDuration(ws.simElapsedMs) }} (simulated) · {{ formatCredits(ws.sessionCost) }} so far</template>
            <template v-else-if="ws.status === 'error'">{{ ws.errorMessage }}</template>
            <template v-else>Launch it to open your Linux desktop. Billing starts only once it’s running.</template>
          </p>
        </div>
        <div class="flex flex-col gap-2 sm:flex-row">
          <RouterLink v-if="ws.status === 'running' || ws.status === 'provisioning'" to="/app/computer" class="btn-accent px-6 py-3.5 text-base" data-testid="open-computer"><Monitor class="h-5 w-5" /> Open my computer</RouterLink>
          <button v-else class="btn-accent px-6 py-3.5 text-base" :disabled="ws.status === 'stopping' || level === 'empty'" data-testid="launch" @click="launch"><Power class="h-5 w-5" /> Launch My Computer</button>
        </div>
      </div>
      <p v-if="level === 'empty' && ws.status === 'stopped'" class="relative mt-4 flex items-center gap-2 text-sm text-amber-300"><AlertTriangle class="h-4 w-4" /> Your demo wallet is empty. <RouterLink to="/app/wallet" class="underline">Add demo credits</RouterLink></p>
    </section>

    <div class="grid gap-6 lg:grid-cols-3">
      <!-- STATUS -->
      <section class="card p-5">
        <h3 class="flex items-center gap-2 font-semibold text-navy-900"><Monitor class="h-4 w-4 text-brand-500" /> Workspace status</h3>
        <dl class="mt-4 space-y-3 text-sm">
          <div class="flex justify-between"><dt class="text-slate-500">State</dt><dd><StatusPill :status="ws.status" /></dd></div>
          <div class="flex justify-between"><dt class="text-slate-500">Connection</dt><dd class="font-medium capitalize">{{ ws.status === 'running' ? ws.connection : '—' }}</dd></div>
          <div class="flex justify-between"><dt class="text-slate-500">Region</dt><dd class="font-medium">af-east-1 (simulated)</dd></div>
          <div class="flex justify-between"><dt class="text-slate-500">Rate</dt><dd class="font-medium">{{ ws.plan.hourlyRate }} cr / hour</dd></div>
          <div class="flex justify-between"><dt class="text-slate-500">Demo clock</dt><dd class="font-medium">{{ TIME_MULTIPLIER }}× real time</dd></div>
        </dl>
      </section>

      <!-- WALLET -->
      <section class="card p-5">
        <div class="flex items-center justify-between">
          <h3 class="flex items-center gap-2 font-semibold text-navy-900"><Wallet class="h-4 w-4 text-brand-500" /> Demo wallet</h3>
          <span class="demo-credits">Demo credits</span>
        </div>
        <p class="mt-4 font-display text-4xl font-bold text-navy-900" data-testid="dash-balance">{{ formatCredits(wallet.balance) }}</p>
        <p class="mt-1 text-sm" :class="level === 'healthy' ? 'text-slate-500' : 'text-amber-600'">≈ {{ runtimeLeft }} of {{ ws.plan.name }} runtime left</p>
        <div class="mt-4 flex gap-2">
          <RouterLink to="/app/wallet" class="btn-outline btn-sm">View usage <ArrowRight class="h-3.5 w-3.5" /></RouterLink>
        </div>
      </section>

      <!-- USAGE -->
      <section class="card p-5">
        <h3 class="flex items-center gap-2 font-semibold text-navy-900"><Clock3 class="h-4 w-4 text-brand-500" /> Usage overview</h3>
        <div class="mt-4 flex h-24 items-end gap-2" aria-label="Simulated hours used in the last 7 days">
          <div v-for="d in last7" :key="d.label" class="flex flex-1 flex-col items-center gap-1">
            <div class="w-full rounded-t-md bg-brand-500/80" :style="{ height: Math.max(3, (d.hours / maxHours) * 80) + 'px' }" :title="d.hours.toFixed(2) + ' h'" />
            <span class="text-[10px] text-slate-500">{{ d.label }}</span>
          </div>
        </div>
        <div class="mt-3 grid grid-cols-2 gap-2 text-sm">
          <div><p class="text-slate-500">Total time</p><p class="font-semibold">{{ formatHoursMinutes(ws.totalSimMs) }}</p></div>
          <div><p class="text-slate-500">Total spent</p><p class="font-semibold">{{ formatCredits(wallet.totalSpent) }}</p></div>
        </div>
      </section>
    </div>

    <div class="grid gap-6 lg:grid-cols-2">
      <!-- SAVED FILES -->
      <section class="card p-5">
        <div class="flex items-center justify-between">
          <h3 class="flex items-center gap-2 font-semibold text-navy-900"><HardDrive class="h-4 w-4 text-brand-500" /> Saved files</h3>
          <span class="text-xs text-slate-500">Available even when your computer is off</span>
        </div>
        <ul class="mt-3 divide-y divide-slate-100" data-testid="saved-files">
          <li v-for="f in recent" :key="f.id">
            <button class="flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left hover:bg-slate-50" @click="openFile(f)">
              <component :is="icon(f.name)" class="h-5 w-5 shrink-0 text-brand-500" />
              <span class="min-w-0 flex-1">
                <span class="block truncate text-sm font-medium text-navy-900">{{ f.name }}</span>
                <span class="block truncate text-xs text-slate-500">{{ files.path(f.parentId!) }} · {{ new Date(f.updatedAt).toLocaleString() }}</span>
              </span>
              <ArrowRight class="h-4 w-4 text-slate-300" />
            </button>
          </li>
          <li v-if="!recent.length" class="py-6 text-center text-sm text-slate-500">No files yet.</li>
        </ul>
      </section>

      <!-- RECENT SESSIONS -->
      <section class="card p-5">
        <h3 class="flex items-center gap-2 font-semibold text-navy-900"><History class="h-4 w-4 text-brand-500" /> Recent sessions</h3>
        <ul class="mt-3 divide-y divide-slate-100 text-sm">
          <li v-for="s in ws.sessions.slice(0, 5)" :key="s.id" class="flex items-center justify-between gap-3 py-2.5">
            <div class="min-w-0">
              <p class="font-medium text-navy-900">{{ new Date(s.startedAt).toLocaleString() }}</p>
              <p class="truncate text-xs text-slate-500">{{ formatHoursMinutes(s.simDurationMs) }} simulated · {{ describeEndReason(s.endReason) }}</p>
            </div>
            <span class="shrink-0 font-semibold text-navy-900">−{{ formatCredits(s.cost) }}</span>
          </li>
          <li v-if="!ws.sessions.length" class="py-6 text-center text-slate-500">No sessions yet — launch your computer to start one.</li>
        </ul>
      </section>
    </div>

    <div class="grid gap-6 lg:grid-cols-[2fr_1fr]">
      <!-- RESOURCES -->
      <section class="card p-5">
        <div class="flex items-center justify-between">
          <h3 class="flex items-center gap-2 font-semibold text-navy-900"><Cpu class="h-4 w-4 text-brand-500" /> Available demo resources</h3>
          <span class="text-xs text-slate-500">Choose before launching</span>
        </div>
        <div class="mt-4 grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Computer size">
          <button
            v-for="p in PLANS"
            :key="p.id"
            role="radio"
            :aria-checked="ws.planId === p.id"
            class="rounded-xl border p-4 text-left transition-colors disabled:cursor-not-allowed"
            :class="ws.planId === p.id ? 'border-brand-500 bg-brand-500/5 ring-1 ring-brand-500' : 'border-slate-200 hover:border-brand-300'"
            :disabled="ws.status !== 'stopped' && ws.status !== 'error'"
            :data-testid="`plan-${p.id}`"
            @click="ws.setPlan(p.id)"
          >
            <p class="font-semibold text-navy-900">{{ p.name }}</p>
            <p class="mt-2 flex items-center gap-1.5 text-xs text-slate-600"><Cpu class="h-3.5 w-3.5" /> {{ p.vcpu }} vCPU</p>
            <p class="flex items-center gap-1.5 text-xs text-slate-600"><MemoryStick class="h-3.5 w-3.5" /> {{ p.ramGb }} GB RAM</p>
            <p class="flex items-center gap-1.5 text-xs text-slate-600"><HardDrive class="h-3.5 w-3.5" /> {{ p.storageGb }} GB</p>
            <p class="mt-2 text-sm font-semibold text-brand-500">{{ p.hourlyRate }} cr/h</p>
          </button>
        </div>
      </section>

      <!-- ACCOUNT -->
      <section class="card p-5">
        <h3 class="flex items-center gap-2 font-semibold text-navy-900"><Settings class="h-4 w-4 text-brand-500" /> Account settings</h3>
        <p class="mt-3 text-sm font-medium text-navy-900">{{ auth.user?.name }}</p>
        <p class="text-sm text-slate-500">{{ auth.user?.email }}</p>
        <p class="mt-1 text-xs text-slate-500">{{ auth.user?.isDemo ? 'Demo account' : 'Local prototype account' }}</p>
        <RouterLink to="/app/settings" class="btn-outline btn-sm mt-4">Manage account</RouterLink>
      </section>
    </div>

    <FilePreview v-if="preview" :file="preview" :path="files.path(preview.parentId!)" @close="preview = null" />
  </div>
</template>
