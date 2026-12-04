<script setup lang="ts">
import BrandLogo from '@/components/BrandLogo.vue'
</script>

<template>
  <div class="grid min-h-screen place-items-center bg-navy-900 px-6 text-center text-white">
    <div>
      <BrandLogo dark />
      <p class="mt-10 font-display text-7xl font-bold text-accent-400">404</p>
      <p class="mt-3 text-slate-300">This page isn’t on any of our servers.</p>
      <RouterLink to="/" class="btn-accent mt-8">Back to CloudDesk</RouterLink>
    </div>
  </div>
</template>
