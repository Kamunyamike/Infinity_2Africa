<script setup lang="ts">
import ToastHost from '@/components/ToastHost.vue'
import DemoGuide from '@/demo/DemoGuide.vue'
</script>

<template>
  <RouterView />
  <DemoGuide />
  <ToastHost />
</template>
