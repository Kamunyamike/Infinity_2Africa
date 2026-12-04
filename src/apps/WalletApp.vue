<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useWallet } from '@/stores/wallet'
import { useWorkspace } from '@/stores/workspace'
import { useDemo } from '@/stores/demo'
import { balanceLevel, formatCredits, formatDuration, formatHoursMinutes, remainingRuntimeMs, TIME_MULTIPLIER } from '@/lib/billing'

const wallet = useWallet()
const ws = useWorkspace()
const demo = useDemo()
onMounted(() => {
  demo.mark('wallet')
  demo.mark('charges')
})
const level = computed(() => balanceLevel(wallet.balance, ws.plan.hourlyRate))
const perMinuteReal = computed(() => (ws.plan.hourlyRate * TIME_MULTIPLIER) / 60)
</script>

<template>
  <div class="scrollbar-thin h-full overflow-auto bg-slate-50 p-4 text-sm">
    <div class="rounded-xl bg-navy-900 p-4 text-white">
      <div class="flex items-center justify-between">
        <span class="text-xs text-slate-300">Demo balance</span>
        <span class="rounded bg-accent-400/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent-300">Demo credits</span>
      </div>
      <p class="mt-1 font-display text-3xl font-bold" data-testid="wallet-app-balance">{{ formatCredits(wallet.balance) }}</p>
      <p class="text-xs" :class="level === 'healthy' ? 'text-slate-400' : 'text-amber-300'">≈ {{ formatHoursMinutes(remainingRuntimeMs(wallet.balance, ws.plan.hourlyRate)) }} runtime left</p>
    </div>
    <div class="mt-3 grid grid-cols-2 gap-3">
      <div class="rounded-xl border border-slate-200 bg-white p-3">
        <p class="text-xs text-slate-500">This session</p>
        <p class="mt-1 font-display text-xl font-bold text-navy-900" data-testid="wallet-app-session-cost">{{ formatCredits(ws.sessionCost) }}</p>
        <p class="text-[11px] text-slate-500">estimated charge</p>
      </div>
      <div class="rounded-xl border border-slate-200 bg-white p-3">
        <p class="text-xs text-slate-500">Duration</p>
        <p class="mt-1 font-mono text-xl font-bold text-navy-900">{{ formatDuration(ws.simElapsedMs) }}</p>
        <p class="text-[11px] text-slate-500">simulated time</p>
      </div>
    </div>
    <div class="mt-3 rounded-xl border border-slate-200 bg-white p-3">
      <p class="font-semibold text-navy-900">How you’re billed</p>
      <ul class="mt-2 space-y-1 text-xs text-slate-600">
        <li>• {{ ws.plan.name }} computer: <b>{{ ws.plan.hourlyRate }} cr per hour</b>, metered every second</li>
        <li>• Demo clock runs {{ TIME_MULTIPLIER }}× faster → ≈ {{ perMinuteReal.toFixed(2) }} cr per real minute</li>
        <li>• Billing stops once shutdown is confirmed</li>
        <li>• Auto-stop when credit runs out{{ wallet.spendingLimit ? ` or this session reaches ${formatCredits(wallet.spendingLimit)}` : '' }}</li>
      </ul>
    </div>
    <RouterLink to="/app/wallet" class="btn-outline btn-sm mt-3 w-full">Open full wallet &amp; history</RouterLink>
  </div>
</template>
