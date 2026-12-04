<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { LayoutGrid, Power, WifiOff, Wifi, LayoutDashboard, Loader2, Search, MoreVertical, Wallet } from 'lucide-vue-next'
import AppWindow from './AppWindow.vue'
import ModalDialog from '@/components/ModalDialog.vue'
import { APPS, appById } from '@/apps/registry'
import { useWindows, type AppId } from '@/stores/windows'
import { useWorkspace } from '@/stores/workspace'
import { useWallet } from '@/stores/wallet'
import { usePrefs, WALLPAPERS } from '@/stores/prefs'
import { useDemo } from '@/stores/demo'
import { balanceLevel, formatCredits, formatDuration } from '@/lib/billing'

const wm = useWindows()
const ws = useWorkspace()
const wallet = useWallet()
const prefs = usePrefs()
const demo = useDemo()

const width = ref(window.innerWidth)
const mobile = computed(() => width.value < 768)
const onResize = () => (width.value = window.innerWidth)
onMounted(() => window.addEventListener('resize', onResize))
onBeforeUnmount(() => window.removeEventListener('resize', onResize))

const wallpaper = computed(() => WALLPAPERS.find((w) => w.id === prefs.wallpaper)?.css ?? WALLPAPERS[0].css)
const clock = computed(() =>
  new Date(ws.now).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: !prefs.use24h }),
)
const dateLabel = computed(() => new Date(ws.now).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }))
const level = computed(() => balanceLevel(wallet.balance, ws.plan.hourlyRate))

const launcherOpen = ref(false)
const menuOpen = ref(false)
const query = ref('')
const confirmStop = ref(false)
const filteredApps = computed(() => APPS.filter((a) => a.name.toLowerCase().includes(query.value.toLowerCase())))

function openApp(id: AppId) {
  launcherOpen.value = false
  menuOpen.value = false
  wm.open(id)
}
function dockClick(id: AppId) {
  const wins = wm.windows.filter((w) => w.app === id)
  if (!wins.length) return openApp(id)
  if (wins.length === 1) return wm.toggleFromTaskbar(wins[0].id)
  // cycle through this app's windows
  const sorted = [...wins].sort((a, b) => a.z - b.z)
  wm.focus(sorted[0].id)
}
function confirmAndStop() {
  confirmStop.value = false
  demo.mark('stop')
  ws.stop('user')
}
function disconnect() {
  menuOpen.value = false
  ws.simulateDisconnect()
}

// Auto-reconnect a few seconds after a simulated drop, like a real client would.
let reconnectTimer: ReturnType<typeof setTimeout> | null = null
watch(
  () => ws.connection,
  (c) => {
    if (reconnectTimer) clearTimeout(reconnectTimer)
    if (c === 'disconnected') reconnectTimer = setTimeout(() => ws.reconnect(), 8000)
  },
)
onBeforeUnmount(() => reconnectTimer && clearTimeout(reconnectTimer))

const desktopIcons: AppId[] = ['files', 'editor', 'sheet', 'terminal', 'browser', 'wallet']
</script>

<template>
  <div class="fixed inset-0 flex flex-col overflow-hidden text-white" :style="{ background: wallpaper }" data-testid="desktop">
    <!-- TOP BAR -->
    <header class="relative z-[200] flex h-11 shrink-0 items-center gap-2 border-b border-white/10 bg-navy-950/75 px-2 text-xs backdrop-blur-md sm:px-3">
      <button class="flex items-center gap-1.5 rounded-md px-2 py-1.5 font-semibold hover:bg-white/10" :aria-expanded="launcherOpen" data-testid="launcher-button" @click="launcherOpen = !launcherOpen; menuOpen = false">
        <LayoutGrid class="h-4 w-4 text-accent-300" /> <span class="hidden sm:inline">Apps</span>
      </button>
      <span class="hidden items-center gap-1.5 rounded-full bg-emerald-400/15 px-2 py-0.5 font-semibold text-emerald-300 sm:inline-flex" data-testid="desktop-status">
        <span class="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Running
      </span>
      <span class="sim-badge-dark hidden md:inline-flex">Simulated</span>

      <div class="absolute left-1/2 hidden -translate-x-1/2 items-center gap-2 font-medium text-white/90 md:flex">
        <span>{{ dateLabel }}</span><span class="font-semibold" data-testid="desktop-clock">{{ clock }}</span>
      </div>

      <div class="ml-auto flex items-center gap-1 sm:gap-2">
        <span class="rounded-md bg-white/5 px-2 py-1 font-mono" title="Session time (simulated)" data-testid="session-timer">{{ formatDuration(ws.simElapsedMs) }}</span>
        <button
          class="flex items-center gap-1 rounded-md px-2 py-1 font-semibold hover:bg-white/10"
          :class="level === 'healthy' ? 'text-accent-300' : 'text-amber-300'"
          title="Demo credits — open wallet"
          data-testid="desktop-credits"
          @click="openApp('wallet')"
        >
          <Wallet class="h-3.5 w-3.5" /> {{ formatCredits(wallet.balance) }}
        </button>
        <span class="md:hidden font-semibold">{{ clock }}</span>
        <div class="relative">
          <button class="rounded-md p-1.5 hover:bg-white/10" aria-label="More" :aria-expanded="menuOpen" data-testid="desktop-menu" @click="menuOpen = !menuOpen; launcherOpen = false"><MoreVertical class="h-4 w-4" /></button>
          <Transition name="pop">
            <div v-if="menuOpen" class="absolute right-0 top-9 w-60 overflow-hidden rounded-xl border border-white/10 bg-navy-800 py-1 shadow-2xl">
              <RouterLink to="/app" class="flex items-center gap-2 px-3 py-2.5 hover:bg-white/5" @click="menuOpen = false"><LayoutDashboard class="h-4 w-4" /> Back to dashboard <span class="ml-auto text-[10px] text-slate-400">keeps running</span></RouterLink>
              <button class="flex w-full items-center gap-2 px-3 py-2.5 text-left hover:bg-white/5" data-testid="simulate-disconnect" @click="disconnect"><WifiOff class="h-4 w-4" /> Simulate connection drop</button>
              <button class="flex w-full items-center gap-2 px-3 py-2.5 text-left text-rose-300 hover:bg-white/5" @click="menuOpen = false; confirmStop = true"><Power class="h-4 w-4" /> Stop computer</button>
            </div>
          </Transition>
        </div>
        <button class="flex items-center gap-1 rounded-md bg-rose-500/90 px-2.5 py-1.5 font-semibold hover:bg-rose-500" data-testid="stop-button" @click="confirmStop = true">
          <Power class="h-3.5 w-3.5" /> <span class="hidden sm:inline">Stop</span>
        </button>
      </div>
    </header>

    <!-- DESKTOP SURFACE -->
    <main class="relative z-0 min-h-0 flex-1" @pointerdown.self="launcherOpen = false; menuOpen = false">
      <div class="grid w-fit grid-cols-3 gap-1 p-3 sm:grid-cols-1 sm:p-4" @pointerdown.self="launcherOpen = false">
        <button
          v-for="id in desktopIcons"
          :key="id"
          class="flex w-20 flex-col items-center gap-1.5 rounded-lg p-2 text-[11px] font-medium text-white/90 hover:bg-white/10 focus:bg-white/15"
          :data-testid="`desktop-icon-${id}`"
          @dblclick="openApp(id)"
          @click="mobile && openApp(id)"
          @keydown.enter="openApp(id)"
        >
          <span class="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br shadow-lg" :class="appById(id).tint"><component :is="appById(id).icon" class="h-5 w-5 text-white" /></span>
          <span class="drop-shadow">{{ appById(id).name }}</span>
        </button>
      </div>
      <p v-if="!wm.windows.length" class="pointer-events-none absolute inset-x-0 bottom-24 text-center text-xs text-white/50">{{ mobile ? 'Tap an icon' : 'Double-click an icon' }} or use the dock to open an app</p>

      <div class="pointer-events-none absolute inset-0">
        <AppWindow v-for="w in wm.windows" :key="w.id" :win="w" :mobile="mobile" :focused="wm.focusedId === w.id">
          <template #icon><component :is="appById(w.app).icon" class="h-4 w-4 text-brand-500" /></template>
          <component :is="appById(w.app).component" :win="w" />
        </AppWindow>
      </div>

      <!-- LAUNCHER -->
      <Transition name="pop">
        <div v-if="launcherOpen" class="absolute left-2 top-2 z-[150] w-[calc(100%-1rem)] max-w-sm rounded-2xl border border-white/10 bg-navy-800/95 p-3 shadow-2xl backdrop-blur" data-testid="launcher">
          <label class="flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2">
            <Search class="h-4 w-4 text-slate-400" />
            <input v-model="query" class="flex-1 bg-transparent text-sm outline-none placeholder:text-slate-500" placeholder="Search apps" aria-label="Search apps" />
          </label>
          <div class="mt-3 grid grid-cols-3 gap-1">
            <button v-for="a in filteredApps" :key="a.id" class="flex flex-col items-center gap-1.5 rounded-xl p-2.5 text-xs hover:bg-white/10" :title="a.description" :data-testid="`launcher-${a.id}`" @click="openApp(a.id)">
              <span class="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br" :class="a.tint"><component :is="a.icon" class="h-5 w-5" /></span>
              {{ a.name }}
            </button>
          </div>
        </div>
      </Transition>
    </main>

    <!-- DOCK -->
    <nav class="relative z-[200] flex shrink-0 justify-center px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5" aria-label="Dock">
      <div class="flex max-w-full items-end gap-1 overflow-x-auto rounded-2xl border border-white/10 bg-navy-950/70 px-2 py-1.5 backdrop-blur-md">
        <button
          v-for="a in APPS"
          :key="a.id"
          class="group relative flex shrink-0 flex-col items-center rounded-xl p-1.5 hover:bg-white/10"
          :title="a.name"
          :aria-label="a.name"
          :data-testid="`dock-${a.id}`"
          @click="dockClick(a.id)"
        >
          <span class="grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br transition-transform group-hover:-translate-y-0.5" :class="a.tint"><component :is="a.icon" class="h-[18px] w-[18px]" /></span>
          <span class="mt-1 h-1 w-1 rounded-full" :class="wm.windows.some((w) => w.app === a.id) ? (wm.windows.some((w) => w.app === a.id && w.id === wm.focusedId) ? 'bg-accent-300' : 'bg-white/60') : 'bg-transparent'" />
        </button>
      </div>
    </nav>

    <!-- CONNECTION OVERLAYS -->
    <Transition name="fade">
      <div v-if="ws.connection !== 'connected'" class="absolute inset-0 z-[500] grid place-items-center bg-navy-950/80 p-4 backdrop-blur-sm" data-testid="connection-overlay">
        <div class="w-full max-w-sm rounded-2xl border border-white/10 bg-navy-800 p-6 text-center">
          <template v-if="ws.connection === 'disconnected'">
            <WifiOff class="mx-auto h-10 w-10 text-amber-300" />
            <h2 class="mt-3 text-xl font-bold">Connection lost</h2>
            <p class="mt-2 text-sm text-slate-300">Your phone lost its connection, but your computer is <b class="text-white">still running in the cloud</b>. Your open apps are safe.</p>
            <div class="mt-4 grid grid-cols-2 gap-2 rounded-lg bg-white/5 p-3 text-xs">
              <div><p class="text-slate-400">Workspace</p><p class="font-semibold text-emerald-300">Running</p></div>
              <div><p class="text-slate-400">Session</p><p class="font-mono font-semibold">{{ formatDuration(ws.simElapsedMs) }}</p></div>
            </div>
            <button class="btn-accent mt-5 w-full" data-testid="reconnect" @click="ws.reconnect()"><Wifi class="h-4 w-4" /> Reconnect now</button>
            <p class="mt-2 text-[11px] text-slate-400">Retrying automatically in a few seconds…</p>
          </template>
          <template v-else>
            <Loader2 class="mx-auto h-10 w-10 animate-spin text-accent-300" />
            <h2 class="mt-3 text-xl font-bold">Reconnecting to your desktop…</h2>
            <p class="mt-2 text-sm text-slate-300">Re-establishing the secure stream. Your session resumes exactly where you left it.</p>
          </template>
        </div>
      </div>
    </Transition>

    <ModalDialog v-if="confirmStop" title="Stop your computer?" dark @close="confirmStop = false">
      <p class="text-sm text-slate-300">Open apps will close. Your saved files stay in persistent storage and billing stops once shutdown is confirmed.</p>
      <dl class="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-white/5 p-3 text-sm">
        <div><dt class="text-xs text-slate-400">Session time (sim.)</dt><dd class="font-mono font-semibold">{{ formatDuration(ws.simElapsedMs) }}</dd></div>
        <div><dt class="text-xs text-slate-400">Charges so far</dt><dd class="font-semibold">{{ formatCredits(ws.sessionCost) }}</dd></div>
      </dl>
      <p class="mt-3 text-xs text-amber-300">Unsaved changes in open documents will be lost.</p>
      <template #actions>
        <button class="btn-dark-ghost" @click="confirmStop = false">Keep working</button>
        <button class="btn-danger" data-testid="confirm-stop" @click="confirmAndStop"><Power class="h-4 w-4" /> Stop computer</button>
      </template>
    </ModalDialog>
  </div>
</template>
