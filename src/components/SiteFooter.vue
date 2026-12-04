<script setup lang="ts">
import BrandLogo from './BrandLogo.vue'
</script>

<template>
  <footer class="bg-navy-950 text-slate-400">
    <div class="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-3 sm:px-6">
      <div>
        <BrandLogo dark />
        <p class="mt-3 max-w-xs text-sm leading-relaxed">Your computer, anywhere. No laptop required. Built in Africa for the world.</p>
      </div>
      <div class="text-sm">
        <p class="font-semibold text-white">Product</p>
        <ul class="mt-3 space-y-2">
          <li><RouterLink to="/demo" class="hover:text-white">Try the demo</RouterLink></li>
          <li><RouterLink to="/how-it-works" class="hover:text-white">How CloudDesk works</RouterLink></li>
          <li><RouterLink to="/#pricing" class="hover:text-white">Pricing concept</RouterLink></li>
        </ul>
      </div>
      <div class="text-sm">
        <p class="font-semibold text-white">About this prototype</p>
        <p class="mt-3 leading-relaxed">Hackathon edition. Cloud infrastructure, billing and authentication are <span class="text-amber-300">simulated in your browser</span>. No real payments are taken and no remote servers are started.</p>
      </div>
    </div>
    <div class="border-t border-white/5 py-5 text-center text-xs">© {{ new Date().getFullYear() }} CloudDesk · Infinity 2 Africa</div>
  </footer>
</template>
