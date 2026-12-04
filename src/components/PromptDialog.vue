<script setup lang="ts">
import { onMounted, ref } from 'vue'
import ModalDialog from './ModalDialog.vue'
const props = defineProps<{ title: string; label: string; initial?: string; confirmText?: string; validate?: (v: string) => string | null }>()
const emit = defineEmits<{ close: []; submit: [value: string] }>()
const value = ref(props.initial ?? '')
const error = ref<string | null>(null)
const input = ref<HTMLInputElement>()
onMounted(() => {
  input.value?.focus()
  const dot = value.value.lastIndexOf('.')
  input.value?.setSelectionRange(0, dot > 0 ? dot : value.value.length)
})
function submit() {
  error.value = props.validate?.(value.value) ?? null
  if (!error.value) emit('submit', value.value.trim())
}
</script>

<template>
  <ModalDialog :title="title" @close="emit('close')">
    <form @submit.prevent="submit">
      <label class="label" for="prompt-input">{{ label }}</label>
      <input id="prompt-input" ref="input" v-model="value" class="input" maxlength="80" autocomplete="off" />
      <p v-if="error" class="mt-2 text-sm text-rose-600">{{ error }}</p>
      <div class="mt-5 flex justify-end gap-2">
        <button type="button" class="btn-ghost" @click="emit('close')">Cancel</button>
        <button type="submit" class="btn-primary">{{ confirmText ?? 'OK' }}</button>
      </div>
    </form>
  </ModalDialog>
</template>
