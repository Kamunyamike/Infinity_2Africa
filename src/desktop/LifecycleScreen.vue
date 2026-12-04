<script setup lang="ts">
import { computed } from 'vue'
import { Check, Loader2, Power, ServerCrash, ArrowLeft, Cpu, MemoryStick, HardDrive } from 'lucide-vue-next'
import BrandLogo from '@/components/BrandLogo.vue'
import { useWorkspace, PROVISIONING_STAGES } from '@/stores/workspace'
import { useWallet } from '@/stores/wallet'
import { useDemo } from '@/stores/demo'
import { PLANS, formatCredits, formatHoursMinutes, remainingRuntimeMs } from '@/lib/billing'

const ws = useWorkspace()
const wallet = useWallet()
const demo = useDemo()
const blocker = computed(() => ws.launchBlocker())
function launch() {
  if (ws.launch()) demo.mark('launch')
}
</script>

<template>
  <div class="relative flex min-h-full items-center justify-center overflow-hidden bg-navy-900 px-4 py-10 text-white">
    <div class="pointer-events-none absolute inset-0" style="background: radial-gradient(700px 400px at 50% 120%, rgba(14,116,144,.5), transparent 60%), radial-gradient(500px 300px at 0% 0%, rgba(37,99,235,.3), transparent 60%)" />
    <div class="relative w-full max-w-lg">
      <div class="mb-8 flex items-center justify-between">
        <BrandLogo dark />
        <span class="sim-badge-dark">Simulated infrastructure</span>
      </div>

      <!-- STOPPED -->
      <div v-if="ws.status === 'stopped'" class="card-dark p-6" data-testid="screen-stopped">
        <span class="grid h-12 w-12 place-items-center rounded-2xl bg-white/10"><Power class="h-6 w-6 text-accent-300" /></span>
        <h1 class="mt-4 text-2xl font-bold">Your computer is off</h1>
        <p class="mt-1 text-sm text-slate-300">Choose a size and launch. Billing starts only once it is running.</p>
        <div class="mt-5 grid grid-cols-3 gap-2">
          <button
            v-for="p in PLANS"
            :key="p.id"
            class="rounded-xl border p-3 text-left text-xs transition-colors"
            :class="ws.planId === p.id ? 'border-accent-400 bg-accent-400/10' : 'border-white/10 hover:border-white/30'"
            @click="ws.setPlan(p.id)"
          >
            <p class="text-sm font-semibold">{{ p.name }}</p>
            <p class="mt-1 text-slate-400">{{ p.vcpu }} vCPU · {{ p.ramGb }} GB</p>
            <p class="mt-1 font-semibold text-accent-300">{{ p.hourlyRate }} cr/h</p>
          </button>
        </div>
        <p class="mt-4 text-sm text-slate-300">Balance <b class="text-white">{{ formatCredits(wallet.balance) }}</b> · ≈ {{ formatHoursMinutes(remainingRuntimeMs(wallet.balance, ws.plan.hourlyRate)) }} of runtime</p>
        <p v-if="blocker" class="mt-2 text-sm text-amber-300">{{ blocker }} <RouterLink to="/app/wallet" class="underline">Open wallet</RouterLink></p>
        <div class="mt-6 flex flex-col gap-2 sm:flex-row">
          <button class="btn-accent flex-1 py-3 text-base" :disabled="!!blocker" data-testid="launch-from-workspace" @click="launch"><Power class="h-5 w-5" /> Launch My Computer</button>
          <RouterLink to="/app" class="btn-dark-ghost py-3"><ArrowLeft class="h-4 w-4" /> Dashboard</RouterLink>
        </div>
      </div>

      <!-- PROVISIONING -->
      <div v-else-if="ws.status === 'provisioning'" class="card-dark p-6" data-testid="screen-provisioning">
        <div class="flex items-center gap-3">
          <Loader2 class="h-6 w-6 animate-spin text-accent-300" />
          <h1 class="text-2xl font-bold">Starting your computer</h1>
        </div>
        <div class="mt-5 h-2 overflow-hidden rounded-full bg-white/10">
          <div class="h-full rounded-full bg-gradient-to-r from-brand-400 to-accent-400 transition-all duration-500" :style="{ width: Math.max(6, ws.progress) + '%' }" />
        </div>
        <p class="mt-2 text-right text-xs text-slate-400">{{ ws.progress }}%</p>
        <ol class="mt-3 space-y-3">
          <li v-for="(s, i) in PROVISIONING_STAGES" :key="s.key" class="flex gap-3">
            <span class="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full" :class="i < ws.stageIndex ? 'bg-emerald-400 text-navy-900' : i === ws.stageIndex ? 'bg-accent-400/20 text-accent-300' : 'bg-white/5 text-slate-500'">
              <Check v-if="i < ws.stageIndex" class="h-3 w-3" />
              <Loader2 v-else-if="i === ws.stageIndex" class="h-3 w-3 animate-spin" />
              <span v-else class="h-1.5 w-1.5 rounded-full bg-current" />
            </span>
            <div>
              <p class="text-sm font-medium" :class="i > ws.stageIndex && 'text-slate-500'">{{ s.label }}</p>
              <p v-if="i === ws.stageIndex" class="text-xs text-slate-400">{{ s.detail }}</p>
            </div>
          </li>
        </ol>
        <div class="mt-5 flex flex-wrap gap-3 border-t border-white/10 pt-4 text-xs text-slate-300">
          <span class="flex items-center gap-1"><Cpu class="h-3.5 w-3.5" /> {{ ws.plan.vcpu }} vCPU</span>
          <span class="flex items-center gap-1"><MemoryStick class="h-3.5 w-3.5" /> {{ ws.plan.ramGb }} GB RAM</span>
          <span class="flex items-center gap-1"><HardDrive class="h-3.5 w-3.5" /> {{ ws.plan.storageGb }} GB</span>
          <span class="ml-auto text-slate-400">Not billed until running</span>
        </div>
      </div>

      <!-- STOPPING -->
      <div v-else-if="ws.status === 'stopping'" class="card-dark p-6 text-center" data-testid="screen-stopping">
        <Loader2 class="mx-auto h-8 w-8 animate-spin text-accent-300" />
        <h1 class="mt-4 text-2xl font-bold">Shutting down…</h1>
        <p class="mt-1 text-sm text-slate-300">Saving state, releasing CPU and memory, and closing your session. Your files stay in persistent storage.</p>
        <p class="mt-4 font-mono text-sm text-slate-400">Session so far: {{ formatCredits(ws.sessionCost) }}</p>
      </div>

      <!-- ERROR -->
      <div v-else-if="ws.status === 'error'" class="card-dark border-rose-400/30 p-6" data-testid="screen-error">
        <span class="grid h-12 w-12 place-items-center rounded-2xl bg-rose-500/15"><ServerCrash class="h-6 w-6 text-rose-300" /></span>
        <h1 class="mt-4 text-2xl font-bold">We couldn’t start your computer</h1>
        <p class="mt-2 text-sm leading-relaxed text-slate-300">{{ ws.errorMessage }}</p>
        <p v-if="ws.faults.capacity" class="mt-3 rounded-lg bg-amber-400/10 px-3 py-2 text-xs text-amber-200">
          A “capacity shortage” fault is switched on in the architecture simulator’s demo controls.
          <button class="underline" @click="ws.setCapacityFault(false)">Turn it off</button>
        </p>
        <div class="mt-6 flex flex-col gap-2 sm:flex-row">
          <button class="btn-accent flex-1" @click="ws.dismissError(); launch()">Try again</button>
          <RouterLink to="/app" class="btn-dark-ghost" @click="ws.dismissError()">Back to dashboard</RouterLink>
        </div>
      </div>
    </div>
  </div>
</template>
