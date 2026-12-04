<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { User, Trash2, ShieldAlert } from 'lucide-vue-next'
import ModalDialog from '@/components/ModalDialog.vue'
import { useAuth } from '@/stores/auth'
import { useWorkspace } from '@/stores/workspace'
import { useToasts } from '@/stores/toasts'
import { unmountUser } from '@/stores/session'
import { clearAll } from '@/lib/storage'

const auth = useAuth()
const ws = useWorkspace()
const toasts = useToasts()
const router = useRouter()
const name = ref(auth.user?.name ?? '')
const confirmWipe = ref(false)

function saveName() {
  try {
    auth.updateName(name.value)
    toasts.push('success', 'Profile updated')
  } catch (e) {
    toasts.push('error', 'Could not update', (e as Error).message)
  }
}
function wipe() {
  ws.stopNow()
  unmountUser()
  auth.logout()
  clearAll()
  confirmWipe.value = false
  router.push('/')
}
</script>

<template>
  <div class="max-w-2xl space-y-6">
    <h1 class="text-2xl font-bold text-navy-900 sm:text-3xl">Account settings</h1>

    <section class="card p-5">
      <h2 class="flex items-center gap-2 font-semibold text-navy-900"><User class="h-4 w-4 text-brand-500" /> Profile</h2>
      <form class="mt-4 space-y-4" @submit.prevent="saveName">
        <div>
          <label class="label" for="display-name">Display name</label>
          <input id="display-name" v-model="name" class="input" maxlength="60" />
        </div>
        <div>
          <span class="label">Email</span>
          <p class="text-sm text-slate-600">{{ auth.user?.email }}</p>
        </div>
        <div>
          <span class="label">Linux username</span>
          <p class="font-mono text-sm text-slate-600">{{ auth.user?.username }}</p>
        </div>
        <button class="btn-primary" type="submit">Save changes</button>
      </form>
    </section>

    <section class="card p-5">
      <h2 class="flex items-center gap-2 font-semibold text-navy-900"><ShieldAlert class="h-4 w-4 text-amber-500" /> Security in this prototype</h2>
      <ul class="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-600">
        <li>Accounts, files and wallet data are stored only in this browser’s local storage.</li>
        <li>Passwords are salted and SHA-256 hashed, but local storage is not a secure credential store.</li>
        <li>The production design uses a server-side identity service, HTTPS-only sessions and per-user encrypted volumes.</li>
      </ul>
    </section>

    <section class="card border-rose-200 p-5">
      <h2 class="flex items-center gap-2 font-semibold text-rose-700"><Trash2 class="h-4 w-4" /> Reset all demo data</h2>
      <p class="mt-1 text-sm text-slate-600">Removes every CloudDesk account, file, wallet and session from this browser.</p>
      <button class="btn-danger mt-4" @click="confirmWipe = true">Reset everything</button>
    </section>

    <ModalDialog v-if="confirmWipe" title="Delete all CloudDesk data in this browser?" @close="confirmWipe = false">
      <p class="text-sm text-slate-600">This cannot be undone. All local accounts, files and demo wallets will be erased.</p>
      <template #actions>
        <button class="btn-ghost" @click="confirmWipe = false">Cancel</button>
        <button class="btn-danger" @click="wipe">Erase all data</button>
      </template>
    </ModalDialog>
  </div>
</template>
