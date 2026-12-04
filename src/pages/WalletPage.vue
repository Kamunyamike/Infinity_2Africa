<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Wallet, Plus, Gauge, ShieldCheck, TrendingDown, AlertTriangle, RotateCcw, FlaskConical } from 'lucide-vue-next'
import { useWallet, MAX_DEMO_TOPUP } from '@/stores/wallet'
import { useWorkspace } from '@/stores/workspace'
import { useToasts } from '@/stores/toasts'
import { useDemo } from '@/stores/demo'
import { STARTING_CREDITS, TIME_MULTIPLIER, balanceLevel, formatCredits, formatDuration, formatHoursMinutes, remainingRuntimeMs } from '@/lib/billing'
import ModalDialog from '@/components/ModalDialog.vue'

const wallet = useWallet()
const ws = useWorkspace()
const toasts = useToasts()
const demo = useDemo()

onMounted(() => {
  demo.mark('wallet')
  if (ws.status === 'running' || ws.sessions.length) demo.mark('charges')
})

const level = computed(() => balanceLevel(wallet.balance, ws.plan.hourlyRate))
const levelStyle = computed(() => ({
  healthy: { text: 'Healthy', cls: 'bg-emerald-100 text-emerald-700' },
  low: { text: 'Low balance', cls: 'bg-amber-100 text-amber-700' },
  critical: { text: 'Critically low', cls: 'bg-rose-100 text-rose-700' },
  empty: { text: 'Empty', cls: 'bg-rose-100 text-rose-700' },
})[level.value])
const pct = computed(() => Math.min(100, (wallet.balance / Math.max(STARTING_CREDITS, wallet.balance)) * 100))

const topUpAmount = ref(25)
const limitInput = ref<number | ''>(wallet.spendingLimit ?? '')
const confirmReset = ref(false)

function topUp() {
  try {
    wallet.topUp(Number(topUpAmount.value))
    toasts.push('success', 'Demo credits added', `${topUpAmount.value} demo credits added. No payment was taken.`)
  } catch (e) {
    toasts.push('error', 'Top-up failed', (e as Error).message)
  }
}
function saveLimit() {
  try {
    wallet.setSpendingLimit(limitInput.value === '' ? null : Number(limitInput.value))
    toasts.push('success', wallet.spendingLimit ? `Session limit set to ${formatCredits(wallet.spendingLimit)}` : 'Session limit turned off')
  } catch (e) {
    toasts.push('error', 'Invalid limit', (e as Error).message)
  }
}
function drain() {
  // Leave roughly 20 simulated minutes of runtime.
  wallet.setDemoBalance(Math.max(0.5, ws.plan.hourlyRate / 3))
  toasts.push('info', 'Balance lowered for the demo', 'Launch or keep your computer running to watch the low-balance warning and automatic shutdown.')
}
function reset() {
  if (ws.status !== 'stopped') {
    toasts.push('warning', 'Stop your computer first', 'The wallet can only be reset while the computer is off.')
    confirmReset.value = false
    return
  }
  wallet.reset()
  confirmReset.value = false
  toasts.push('success', 'Wallet reset', `Balance restored to ${STARTING_CREDITS} demo credits.`)
}
const txLabel = { grant: 'Grant', usage: 'Usage', topup: 'Top-up', adjust: 'Adjustment' }
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold text-navy-900 sm:text-3xl">Wallet &amp; usage</h1>
        <p class="mt-1 text-sm text-slate-500">Usage-based billing, simulated. All values are <b>DEMO CREDITS</b> — no real money.</p>
      </div>
      <span class="demo-credits !text-xs">Demo credits</span>
    </div>

    <div class="grid gap-6 lg:grid-cols-3">
      <section class="relative overflow-hidden rounded-3xl bg-navy-900 p-6 text-white lg:col-span-2">
        <div class="pointer-events-none absolute inset-0" style="background: radial-gradient(500px 260px at 100% 0%, rgba(34,211,238,.25), transparent 60%)" />
        <div class="relative">
          <div class="flex items-center justify-between">
            <span class="flex items-center gap-2 text-sm text-slate-300"><Wallet class="h-4 w-4" /> Demo balance</span>
            <span class="rounded-full px-2.5 py-0.5 text-xs font-semibold" :class="levelStyle.cls" data-testid="balance-level">{{ levelStyle.text }}</span>
          </div>
          <p class="mt-3 font-display text-5xl font-bold" data-testid="wallet-balance">{{ wallet.balance.toFixed(2) }} <span class="text-xl text-slate-400">cr</span></p>
          <div class="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
            <div class="h-full rounded-full transition-all" :class="level === 'healthy' ? 'bg-accent-400' : level === 'low' ? 'bg-amber-400' : 'bg-rose-500'" :style="{ width: pct + '%' }" />
          </div>
          <div class="mt-5 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
            <div><p class="text-slate-400">Rate ({{ ws.plan.name }})</p><p class="font-semibold">{{ ws.plan.hourlyRate }} cr / h</p></div>
            <div><p class="text-slate-400">Runtime left</p><p class="font-semibold">{{ formatHoursMinutes(remainingRuntimeMs(wallet.balance, ws.plan.hourlyRate)) }}</p></div>
            <div><p class="text-slate-400">Total spent</p><p class="font-semibold">{{ formatCredits(wallet.totalSpent) }}</p></div>
            <div><p class="text-slate-400">Demo clock</p><p class="font-semibold">{{ TIME_MULTIPLIER }}× faster</p></div>
          </div>
          <p v-if="level !== 'healthy'" class="mt-4 flex items-center gap-2 rounded-lg bg-amber-400/15 px-3 py-2 text-sm text-amber-200">
            <AlertTriangle class="h-4 w-4 shrink-0" /> Low balance — your computer will shut down automatically when demo credit runs out.
          </p>
        </div>
      </section>

      <section class="card p-5">
        <h2 class="flex items-center gap-2 font-semibold text-navy-900"><Gauge class="h-4 w-4 text-brand-500" /> Current session</h2>
        <template v-if="ws.status === 'running' || ws.status === 'stopping'">
          <p class="mt-4 font-display text-3xl font-bold text-navy-900" data-testid="session-cost">{{ formatCredits(ws.sessionCost) }}</p>
          <p class="text-sm text-slate-500">estimated charge so far</p>
          <dl class="mt-4 space-y-2 text-sm">
            <div class="flex justify-between"><dt class="text-slate-500">Duration (simulated)</dt><dd class="font-mono">{{ formatDuration(ws.simElapsedMs) }}</dd></div>
            <div class="flex justify-between"><dt class="text-slate-500">Real time</dt><dd class="font-mono">{{ formatDuration(ws.sessionRealMs) }}</dd></div>
            <div class="flex justify-between"><dt class="text-slate-500">Projected per hour</dt><dd>{{ ws.plan.hourlyRate }} cr</dd></div>
          </dl>
          <RouterLink to="/app/computer" class="btn-primary btn-sm mt-4 w-full">Open computer</RouterLink>
        </template>
        <p v-else class="mt-4 text-sm text-slate-500">Your computer is off, so nothing is being charged. Billing starts when it is running and stops once shutdown is confirmed.</p>
      </section>
    </div>

    <div class="grid gap-6 lg:grid-cols-3">
      <section class="card p-5">
        <h2 class="flex items-center gap-2 font-semibold text-navy-900"><Plus class="h-4 w-4 text-brand-500" /> Add demo credits</h2>
        <p class="mt-1 text-xs text-slate-500">Simulated top-up. In production this would be mobile money or card.</p>
        <div class="mt-4 grid grid-cols-3 gap-2">
          <button v-for="a in [10, 25, 50]" :key="a" class="rounded-lg border py-2 text-sm font-semibold" :class="topUpAmount === a ? 'border-brand-500 bg-brand-500/5 text-brand-500' : 'border-slate-200'" @click="topUpAmount = a">{{ a }}</button>
        </div>
        <button class="btn-primary mt-3 w-full" :disabled="topUpAmount > MAX_DEMO_TOPUP" data-testid="topup" @click="topUp">Add {{ topUpAmount }} demo credits</button>
      </section>

      <section class="card p-5">
        <h2 class="flex items-center gap-2 font-semibold text-navy-900"><ShieldCheck class="h-4 w-4 text-brand-500" /> Session spending limit</h2>
        <p class="mt-1 text-xs text-slate-500">Automatically stop the computer when a single session costs this much.</p>
        <form class="mt-4 flex gap-2" @submit.prevent="saveLimit">
          <input v-model.number="limitInput" type="number" min="1" max="10000" step="0.5" class="input" placeholder="No limit" aria-label="Spending limit in demo credits" />
          <button class="btn-outline shrink-0" type="submit">Save</button>
        </form>
        <p class="mt-2 text-xs text-slate-500">Current: {{ wallet.spendingLimit ? formatCredits(wallet.spendingLimit) + ' per session' : 'no limit' }}</p>
      </section>

      <section class="card border-dashed p-5">
        <h2 class="flex items-center gap-2 font-semibold text-navy-900"><FlaskConical class="h-4 w-4 text-amber-500" /> Demo controls</h2>
        <p class="mt-1 text-xs text-slate-500">For judges: trigger edge cases without waiting.</p>
        <div class="mt-4 space-y-2">
          <button class="btn-outline w-full" data-testid="drain" @click="drain"><TrendingDown class="h-4 w-4" /> Simulate low balance</button>
          <button class="btn-ghost w-full text-rose-600" @click="confirmReset = true"><RotateCcw class="h-4 w-4" /> Reset wallet</button>
        </div>
      </section>
    </div>

    <section class="card overflow-hidden">
      <div class="flex items-center justify-between p-5 pb-3">
        <h2 class="font-semibold text-navy-900">Usage history</h2>
        <span class="text-xs text-slate-500">{{ wallet.transactions.length }} entries</span>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full min-w-[520px] text-sm" data-testid="usage-history">
          <thead class="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr><th class="px-5 py-2.5">Date</th><th class="px-5 py-2.5">Type</th><th class="px-5 py-2.5">Details</th><th class="px-5 py-2.5 text-right">Amount</th></tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-if="ws.status === 'running'" class="bg-brand-500/5">
              <td class="px-5 py-3 text-slate-600">Now</td>
              <td class="px-5 py-3"><span class="rounded-full bg-brand-500/10 px-2 py-0.5 text-xs font-semibold text-brand-500">Pending</span></td>
              <td class="px-5 py-3 text-slate-600">Running {{ ws.plan.name }} session · {{ formatHoursMinutes(ws.simElapsedMs) }}</td>
              <td class="px-5 py-3 text-right font-semibold text-navy-900">−{{ ws.sessionCost.toFixed(2) }}</td>
            </tr>
            <tr v-for="t in wallet.transactions" :key="t.id">
              <td class="whitespace-nowrap px-5 py-3 text-slate-600">{{ new Date(t.at).toLocaleString() }}</td>
              <td class="px-5 py-3"><span class="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">{{ txLabel[t.type] }}</span></td>
              <td class="px-5 py-3 text-slate-600">{{ t.note }}</td>
              <td class="px-5 py-3 text-right font-semibold" :class="t.amount >= 0 ? 'text-emerald-600' : 'text-navy-900'">{{ t.amount >= 0 ? '+' : '−' }}{{ Math.abs(t.amount).toFixed(2) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <ModalDialog v-if="confirmReset" title="Reset demo wallet?" @close="confirmReset = false">
      <p class="text-sm text-slate-600">This clears your usage history and restores {{ STARTING_CREDITS }} demo credits. Your files are not affected.</p>
      <template #actions>
        <button class="btn-ghost" @click="confirmReset = false">Cancel</button>
        <button class="btn-danger" @click="reset">Reset wallet</button>
      </template>
    </ModalDialog>
  </div>
</template>
