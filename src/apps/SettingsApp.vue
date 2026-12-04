<script setup lang="ts">
import { computed } from 'vue'
import { Image, Cpu, Wifi, Clock } from 'lucide-vue-next'
import { usePrefs, WALLPAPERS } from '@/stores/prefs'
import { useWorkspace } from '@/stores/workspace'
import { useAuth } from '@/stores/auth'
import { useFiles } from '@/stores/files'

const prefs = usePrefs()
const ws = useWorkspace()
const auth = useAuth()
const files = useFiles()
const specs = computed(() => [
  ['Operating system', 'Ubuntu-style Linux (simulated)'],
  ['Computer size', `${ws.plan.name} · ${ws.plan.vcpu} vCPU · ${ws.plan.ramGb} GB RAM`],
  ['Storage', `${(files.usedBytes / 1024).toFixed(1)} KB used of 4 MB demo quota (${ws.plan.storageGb} GB in production plan)`],
  ['Hostname', 'clouddesk'],
  ['User', auth.user?.username ?? ''],
  ['Region', 'af-east-1 (simulated)'],
  ['Session ID', ws.sessionId ?? '—'],
])
</script>

<template>
  <div class="scrollbar-thin h-full space-y-6 overflow-auto bg-slate-50 p-4 text-sm sm:p-6">
    <section>
      <h3 class="flex items-center gap-2 font-semibold text-navy-900"><Image class="h-4 w-4 text-brand-500" /> Wallpaper</h3>
      <div class="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button
          v-for="w in WALLPAPERS"
          :key="w.id"
          class="overflow-hidden rounded-lg border-2 text-left"
          :class="prefs.wallpaper === w.id ? 'border-brand-500' : 'border-transparent hover:border-slate-300'"
          :aria-pressed="prefs.wallpaper === w.id"
          :data-testid="`wallpaper-${w.id}`"
          @click="prefs.setWallpaper(w.id)"
        >
          <span class="block h-16" :style="{ background: w.css }" />
          <span class="block bg-white px-2 py-1 text-xs text-slate-700">{{ w.name }}</span>
        </button>
      </div>
    </section>
    <section>
      <h3 class="flex items-center gap-2 font-semibold text-navy-900"><Clock class="h-4 w-4 text-brand-500" /> Clock</h3>
      <label class="mt-3 flex items-center gap-3">
        <input type="checkbox" class="h-4 w-4 accent-brand-500" :checked="prefs.use24h" @change="prefs.setUse24h(($event.target as HTMLInputElement).checked)" />
        Use 24-hour time
      </label>
    </section>
    <section>
      <h3 class="flex items-center gap-2 font-semibold text-navy-900"><Wifi class="h-4 w-4 text-brand-500" /> Connection</h3>
      <p class="mt-1 text-slate-600">Test what happens when your phone loses internet. The computer keeps running in the cloud.</p>
      <button class="btn-outline btn-sm mt-3" data-testid="settings-disconnect" @click="ws.simulateDisconnect()">Simulate connection drop</button>
    </section>
    <section>
      <h3 class="flex items-center gap-2 font-semibold text-navy-900"><Cpu class="h-4 w-4 text-brand-500" /> About this computer <span class="sim-badge ml-1">Simulated</span></h3>
      <dl class="mt-3 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
        <div v-for="[k, v] in specs" :key="k" class="flex flex-col gap-0.5 px-3 py-2 sm:flex-row sm:justify-between">
          <dt class="text-slate-500">{{ k }}</dt>
          <dd class="font-medium text-navy-900 sm:text-right">{{ v }}</dd>
        </div>
      </dl>
    </section>
  </div>
</template>
