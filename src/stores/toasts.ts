import { defineStore } from 'pinia'
import { ref } from 'vue'

export type ToastKind = 'info' | 'success' | 'warning' | 'error'
export interface Toast {
  id: number
  kind: ToastKind
  title: string
  message?: string
}

let seq = 0

export const useToasts = defineStore('toasts', () => {
  const items = ref<Toast[]>([])

  function push(kind: ToastKind, title: string, message?: string, timeout = 4500) {
    const id = ++seq
    items.value.push({ id, kind, title, message })
    if (items.value.length > 4) items.value.shift()
    if (timeout > 0) setTimeout(() => dismiss(id), timeout)
    return id
  }
  function dismiss(id: number) {
    items.value = items.value.filter((t) => t.id !== id)
  }
  return { items, push, dismiss }
})
