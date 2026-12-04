<script setup lang="ts">
import { ref } from 'vue'
import { Menu, X } from 'lucide-vue-next'
import BrandLogo from './BrandLogo.vue'
import { useAuth } from '@/stores/auth'
defineProps<{ dark?: boolean }>()
const auth = useAuth()
const open = ref(false)
const links = [
  { to: '/#problem', label: 'Why CloudDesk' },
  { to: '/#how', label: 'How it works' },
  { to: '/how-it-works', label: 'Architecture' },
  { to: '/#pricing', label: 'Pricing' },
  { to: '/#faq', label: 'FAQ' },
]
</script>

<template>
  <header class="sticky top-0 z-50 border-b border-white/10 bg-navy-900/85 text-white backdrop-blur-md">
    <div class="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
      <RouterLink to="/" aria-label="CloudDesk home"><BrandLogo dark /></RouterLink>
      <nav class="hidden items-center gap-1 md:flex" aria-label="Main">
        <RouterLink v-for="l in links" :key="l.to" :to="l.to" class="rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/5 hover:text-white">{{ l.label }}</RouterLink>
      </nav>
      <div class="hidden items-center gap-2 md:flex">
        <template v-if="auth.isAuthenticated">
          <RouterLink to="/app" class="btn-accent btn-sm">Open dashboard</RouterLink>
        </template>
        <template v-else>
          <RouterLink to="/login" class="btn-dark-ghost btn-sm">Log in</RouterLink>
          <RouterLink to="/demo" class="btn-accent btn-sm" data-testid="header-try-demo">Try Demo</RouterLink>
        </template>
      </div>
      <button class="rounded-lg p-2 md:hidden" :aria-expanded="open" aria-label="Toggle menu" @click="open = !open">
        <component :is="open ? X : Menu" class="h-6 w-6" />
      </button>
    </div>
    <Transition name="fade">
      <div v-if="open" class="border-t border-white/10 px-4 pb-4 md:hidden" @click="open = false">
        <RouterLink v-for="l in links" :key="l.to" :to="l.to" class="block rounded-lg px-3 py-3 text-slate-200 hover:bg-white/5">{{ l.label }}</RouterLink>
        <div class="mt-2 grid grid-cols-2 gap-2">
          <RouterLink v-if="!auth.isAuthenticated" to="/login" class="btn-dark-ghost">Log in</RouterLink>
          <RouterLink :to="auth.isAuthenticated ? '/app' : '/demo'" class="btn-accent" :class="auth.isAuthenticated && 'col-span-2'">{{ auth.isAuthenticated ? 'Dashboard' : 'Try Demo' }}</RouterLink>
        </div>
      </div>
    </Transition>
  </header>
</template>
