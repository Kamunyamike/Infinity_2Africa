<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { PlayCircle, Loader2 } from 'lucide-vue-next'
import AuthLayout from '@/components/AuthLayout.vue'
import { useAuth } from '@/stores/auth'
import { mountUser } from '@/stores/session'

const auth = useAuth()
const router = useRouter()
const route = useRoute()
const email = ref('')
const password = ref('')
const error = ref<string | null>(null)
const busy = ref(false)

function safeNext(): string {
  const n = route.query.next
  return typeof n === 'string' && n.startsWith('/app') ? n : '/app'
}

async function submit() {
  error.value = null
  busy.value = true
  try {
    const u = await auth.login(email.value, password.value)
    mountUser(u)
    router.push(safeNext())
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <AuthLayout title="Welcome back" subtitle="Log in to reach your cloud computer.">
    <form class="space-y-4" novalidate @submit.prevent="submit">
      <div>
        <label class="label" for="email">Email</label>
        <input id="email" v-model="email" type="email" class="input" autocomplete="email" required />
      </div>
      <div>
        <label class="label" for="password">Password</label>
        <input id="password" v-model="password" type="password" class="input" autocomplete="current-password" required />
      </div>
      <p v-if="error" class="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">{{ error }}</p>
      <button type="submit" class="btn-primary w-full py-3" :disabled="busy">
        <Loader2 v-if="busy" class="h-4 w-4 animate-spin" /> Log in
      </button>
    </form>
    <div class="my-6 flex items-center gap-3 text-xs text-slate-400"><span class="h-px flex-1 bg-slate-200" />or<span class="h-px flex-1 bg-slate-200" /></div>
    <RouterLink to="/demo" class="btn-outline w-full py-3"><PlayCircle class="h-4 w-4" /> Continue with demo access</RouterLink>
    <p class="mt-6 text-center text-sm text-slate-600">New to CloudDesk? <RouterLink to="/register" class="font-semibold text-brand-500 hover:underline">Create an account</RouterLink></p>
  </AuthLayout>
</template>
