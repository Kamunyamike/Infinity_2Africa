<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { LayoutDashboard, Monitor, Wallet, Network, Settings, LogOut } from 'lucide-vue-next'
import BrandLogo from '@/components/BrandLogo.vue'
import StatusPill from '@/components/StatusPill.vue'
import ModalDialog from '@/components/ModalDialog.vue'
import { useAuth } from '@/stores/auth'
import { useWallet } from '@/stores/wallet'
import { useWorkspace } from '@/stores/workspace'
import { unmountUser } from '@/stores/session'
import { useDemo } from '@/stores/demo'
import { formatCredits } from '@/lib/billing'

const auth = useAuth()
const wallet = useWallet()
const ws = useWorkspace()
const router = useRouter()
const demo = useDemo()

const nav = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { to: '/app/computer', label: 'Computer', icon: Monitor },
  { to: '/app/wallet', label: 'Wallet', icon: Wallet },
  { to: '/how-it-works', label: 'How it works', icon: Network },
  { to: '/app/settings', label: 'Settings', icon: Settings },
]
const initials = computed(() => (auth.user?.name ?? '?').split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase())

const confirmLogout = ref(false)
function logout(force = false) {
  if (!force && ws.status === 'running') {
    confirmLogout.value = true
    return
  }
  confirmLogout.value = false
  ws.stopNow()
  unmountUser()
  auth.logout()
  router.push('/')
}
</script>

<template>
  <div class="min-h-screen bg-mist pb-20 md:pb-0">
    <header class="sticky top-0 z-40 border-b border-navy-900/8 bg-white/85 backdrop-blur-md">
      <div class="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <RouterLink to="/" aria-label="CloudDesk home"><BrandLogo /></RouterLink>
        <nav class="ml-4 hidden items-center gap-1 md:flex" aria-label="App">
          <RouterLink
            v-for="n in nav"
            :key="n.to"
            :to="n.to"
            class="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-navy-900/5 hover:text-navy-900"
            :exact-active-class="n.exact ? '!text-brand-500 bg-brand-500/8' : ''"
            :active-class="n.exact ? '' : '!text-brand-500 bg-brand-500/8'"
          >{{ n.label }}</RouterLink>
        </nav>
        <div class="ml-auto flex items-center gap-2 sm:gap-3">
          <span class="hidden sm:block"><StatusPill :status="ws.status" /></span>
          <RouterLink to="/app/wallet" class="flex items-center gap-1.5 whitespace-nowrap rounded-full border border-navy-900/10 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 hover:border-brand-400" data-testid="header-balance">
            <Wallet class="h-3.5 w-3.5 text-brand-500" /> {{ formatCredits(wallet.balance) }}
          </RouterLink>
          <span class="hidden h-9 w-9 place-items-center rounded-full bg-navy-900 text-xs font-bold text-accent-300 sm:grid" :title="auth.user?.name">{{ initials }}</span>
          <button class="rounded-lg p-2 text-slate-500 hover:bg-navy-900/5 hover:text-navy-900" aria-label="Log out" title="Log out" data-testid="logout" @click="logout()"><LogOut class="h-5 w-5" /></button>
        </div>
      </div>
      <div v-if="auth.user?.isDemo" class="border-t border-amber-400/20 bg-amber-50 px-4 py-1.5 text-center text-xs text-amber-800">
        You’re using <b>demo access</b>. Infrastructure, billing and storage are simulated in this browser.
        <RouterLink to="/register" class="font-semibold underline" @click="unmountUser(); auth.logout()">Create an account</RouterLink>
      </div>
    </header>

    <main class="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8" :class="demo.active && !demo.minimized && 'pb-80 md:pb-72'">
      <RouterView />
    </main>

    <nav class="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-navy-900/10 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" aria-label="Mobile">
      <RouterLink
        v-for="n in nav"
        :key="n.to"
        :to="n.to"
        class="flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-medium text-slate-500"
        :exact-active-class="n.exact ? '!text-brand-500' : ''"
        :active-class="n.exact ? '' : '!text-brand-500'"
      >
        <component :is="n.icon" class="h-5 w-5" />
        {{ n.label === 'How it works' ? 'Simulator' : n.label }}
      </RouterLink>
    </nav>
    <ModalDialog v-if="confirmLogout" title="Stop your computer and log out?" @close="confirmLogout = false">
      <p class="text-sm text-slate-600">Your computer is still running. Logging out will stop it so it doesn’t keep using demo credits. Your files stay saved.</p>
      <template #actions>
        <button class="btn-ghost" @click="confirmLogout = false">Cancel</button>
        <button class="btn-danger" @click="logout(true)">Stop &amp; log out</button>
      </template>
    </ModalDialog>
  </div>
</template>
