<script setup lang="ts">
import { FlaskConical, ArrowRight } from 'lucide-vue-next'
import PublicHeader from '@/components/PublicHeader.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import ArchitectureSimulator from '@/architecture/ArchitectureSimulator.vue'
import { useAuth } from '@/stores/auth'
import { useWorkspace } from '@/stores/workspace'

const auth = useAuth()
const ws = useWorkspace()
</script>

<template>
  <div class="min-h-screen bg-navy-950 text-white">
    <PublicHeader />
    <section class="relative overflow-hidden">
      <div class="pointer-events-none absolute inset-0" style="background: radial-gradient(700px 300px at 80% 0%, rgba(34,211,238,.15), transparent 60%), radial-gradient(600px 300px at 0% 30%, rgba(37,99,235,.18), transparent 60%)" />
      <div class="relative mx-auto max-w-7xl px-4 pb-6 pt-10 sm:px-6">
        <div class="flex flex-wrap items-center gap-3">
          <span class="sim-badge-dark">Interactive engineering simulation</span>
          <span class="text-xs text-slate-400">No real servers are contacted</span>
        </div>
        <h1 class="mt-4 text-3xl font-bold uppercase tracking-wide sm:text-5xl">How CloudDesk works</h1>
        <p class="mt-3 max-w-3xl text-slate-300">Welcome to the control room. Pick a scenario, press play and follow each request through the twelve services that turn a phone into a computer. Tap any component to see its job, the production technology behind it, and what stands in for it in this prototype.</p>
      </div>
    </section>

    <main class="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
      <ArchitectureSimulator />

      <div class="mt-8 grid gap-4 md:grid-cols-2">
        <div class="card-dark p-5">
          <h2 class="flex items-center gap-2 font-semibold"><FlaskConical class="h-4 w-4 text-amber-300" /> Fault injection for the live demo</h2>
          <template v-if="auth.isAuthenticated">
            <p class="mt-2 text-sm text-slate-300">Make the next real launch in your demo account fail the capacity check, exactly like Simulation 6.</p>
            <label class="mt-4 flex items-center gap-3 text-sm">
              <input type="checkbox" class="h-4 w-4 accent-cyan-400" :checked="ws.faults.capacity" data-testid="capacity-fault" @change="ws.setCapacityFault(($event.target as HTMLInputElement).checked)" />
              Simulate “no server capacity” on launch
            </label>
            <RouterLink to="/app" class="btn-dark-ghost btn-sm mt-4">Go to dashboard <ArrowRight class="h-3.5 w-3.5" /></RouterLink>
          </template>
          <template v-else>
            <p class="mt-2 text-sm text-slate-300">Start the demo to try fault injection against your own simulated computer.</p>
            <RouterLink to="/demo" class="btn-accent btn-sm mt-4">Try Demo</RouterLink>
          </template>
        </div>
        <div class="card-dark p-5">
          <h2 class="font-semibold">Simulated vs. real in this edition</h2>
          <ul class="mt-2 space-y-1.5 text-sm text-slate-300">
            <li><span class="text-emerald-300">Real:</span> the web app, desktop UI, window manager, editors, spreadsheet formulas, file storage in your browser, billing maths.</li>
            <li><span class="text-amber-300">Simulated:</span> cloud servers, Linux workspace, desktop streaming, capacity, authentication backend and payments.</li>
          </ul>
        </div>
      </div>
    </main>
    <SiteFooter />
  </div>
</template>
