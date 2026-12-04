<script setup lang="ts">
defineProps<{ dark?: boolean; compact?: boolean }>()
</script>

<template>
  <span class="inline-flex items-center gap-2.5 select-none">
    <svg viewBox="0 0 40 40" class="h-8 w-8 shrink-0" aria-hidden="true">
      <rect width="40" height="40" rx="10" :fill="dark ? '#ffffff14' : '#0a1630'" />
      <path d="M12.5 25.5a5.6 5.6 0 0 1 1-11.1 7.5 7.5 0 0 1 14.4 1.8 5 5 0 0 1-.4 9.3H12.5z" fill="none" stroke="#22d3ee" stroke-width="2.4" stroke-linejoin="round" />
      <rect x="15.5" y="19" width="9" height="5" rx="1" fill="#3b82f6" />
    </svg>
    <span v-if="!compact" class="font-display text-lg font-bold tracking-tight" :class="dark ? 'text-white' : 'text-navy-900'">
      Cloud<span class="text-brand-500" :class="dark && 'text-accent-400'">Desk</span>
    </span>
  </span>
</template>
