<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Loader2 } from 'lucide-vue-next'
import AuthLayout from '@/components/AuthLayout.vue'
import { useAuth } from '@/stores/auth'
import { mountUser } from '@/stores/session'
import { validateDisplayName, validateEmail, validatePassword } from '@/lib/validation'

const auth = useAuth()
const router = useRouter()
const name = ref('')
const email = ref('')
const password = ref('')
const touched = ref(false)
const error = ref<string | null>(null)
const busy = ref(false)

const errors = computed(() => {
  const n = validateDisplayName(name.value)
  const e = validateEmail(email.value)
  const p = validatePassword(password.value)
  return { name: n.ok ? null : n.error, email: e.ok ? null : e.error, password: p.ok ? null : p.error }
})

async function submit() {
  touched.value = true
  error.value = null
  if (errors.value.name || errors.value.email || errors.value.password) return
  busy.value = true
  try {
    const u = await auth.register(name.value, email.value, password.value)
    mountUser(u)
    router.push('/app')
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <AuthLayout title="Create your account" :subtitle="`You’ll get demo credits to try your cloud computer.`">
    <form class="space-y-4" novalidate @submit.prevent="submit">
      <div>
        <label class="label" for="name">Full name</label>
        <input id="name" v-model="name" class="input" autocomplete="name" maxlength="60" />
        <p v-if="touched && errors.name" class="mt-1 text-xs text-rose-600">{{ errors.name }}</p>
      </div>
      <div>
        <label class="label" for="email">Email</label>
        <input id="email" v-model="email" type="email" class="input" autocomplete="email" />
        <p v-if="touched && errors.email" class="mt-1 text-xs text-rose-600">{{ errors.email }}</p>
      </div>
      <div>
        <label class="label" for="password">Password</label>
        <input id="password" v-model="password" type="password" class="input" autocomplete="new-password" />
        <p class="mt-1 text-xs" :class="touched && errors.password ? 'text-rose-600' : 'text-slate-500'">{{ touched && errors.password ? errors.password : 'At least 8 characters with a letter and a number.' }}</p>
      </div>
      <p v-if="error" class="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">{{ error }}</p>
      <button type="submit" class="btn-primary w-full py-3" :disabled="busy"><Loader2 v-if="busy" class="h-4 w-4 animate-spin" /> Create account</button>
    </form>
    <p class="mt-6 text-center text-sm text-slate-600">Already have an account? <RouterLink to="/login" class="font-semibold text-brand-500 hover:underline">Log in</RouterLink></p>
  </AuthLayout>
</template>
