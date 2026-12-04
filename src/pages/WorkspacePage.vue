<script setup lang="ts">
import { watch } from 'vue'
import { useRouter } from 'vue-router'
import DesktopEnvironment from '@/desktop/DesktopEnvironment.vue'
import LifecycleScreen from '@/desktop/LifecycleScreen.vue'
import { useWorkspace } from '@/stores/workspace'

const ws = useWorkspace()
const router = useRouter()

// After a confirmed shutdown, return the user to the dashboard.
watch(
  () => ws.status,
  (now, before) => {
    if (before === 'stopping' && now === 'stopped') router.push('/app')
  },
)
</script>

<template>
  <div class="h-dvh">
    <DesktopEnvironment v-if="ws.status === 'running'" />
    <LifecycleScreen v-else class="h-full" />
  </div>
</template>
