<script setup lang="ts">
import { ShieldAlert } from 'lucide-vue-next'
import BrandLogo from './BrandLogo.vue'
defineProps<{ title: string; subtitle: string }>()
</script>

<template>
  <div class="grid min-h-screen lg:grid-cols-2">
    <div class="relative hidden overflow-hidden bg-navy-900 p-12 text-white lg:flex lg:flex-col lg:justify-between">
      <div class="pointer-events-none absolute inset-0" style="background: radial-gradient(600px 400px at 100% 100%, rgba(14,116,144,.6), transparent 60%), radial-gradient(500px 300px at 0% 0%, rgba(37,99,235,.35), transparent 60%)" />
      <RouterLink to="/" class="relative"><BrandLogo dark /></RouterLink>
      <div class="relative">
        <p class="font-display text-4xl font-bold leading-tight">Your computer,<br />anywhere.</p>
        <p class="mt-4 max-w-sm text-slate-300">Launch a full Linux desktop from your phone, keep your files in the cloud and pay only for the hours you use.</p>
      </div>
      <p class="relative text-xs text-slate-400">Hackathon edition · infrastructure simulated in your browser</p>
    </div>
    <div class="flex flex-col justify-center px-5 py-10 sm:px-12">
      <div class="mx-auto w-full max-w-sm">
        <RouterLink to="/" class="lg:hidden"><BrandLogo /></RouterLink>
        <h1 class="mt-8 text-3xl font-bold text-navy-900 lg:mt-0">{{ title }}</h1>
        <p class="mt-2 text-sm text-slate-600">{{ subtitle }}</p>
        <div class="mt-8"><slot /></div>
        <div class="mt-8 flex gap-3 rounded-xl border border-amber-400/30 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-800">
          <ShieldAlert class="h-4 w-4 shrink-0" />
          <p><b>Prototype authentication.</b> Accounts are stored only in this browser (passwords salted and hashed). This is not production security — don’t reuse a real password.</p>
        </div>
      </div>
    </div>
  </div>
</template>
