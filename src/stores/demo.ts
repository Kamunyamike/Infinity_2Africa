/** Guided hackathon demonstration — tracks the judge's progress through the journey. */
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { loadJSON, saveJSON } from '@/lib/storage'

export const DEMO_STEPS = [
  { id: 'landing', title: 'Open the landing page', hint: 'You are here — CloudDesk’s home page.' },
  { id: 'try', title: 'Click Try Demo', hint: 'No sign-up needed. You get a demo account with demo credits.' },
  { id: 'dashboard', title: 'Enter the dashboard', hint: 'Your control centre: computer status, files and wallet.' },
  { id: 'launch', title: 'Launch your computer', hint: 'Press “Launch My Computer” and watch it provision.' },
  { id: 'files', title: 'Open the file manager', hint: 'Tap the Files icon on the desktop or in the dock.' },
  { id: 'create-doc', title: 'Create a document', hint: 'In Files, press “New document”.' },
  { id: 'terminal', title: 'Open the terminal', hint: 'Tap Terminal in the dock.' },
  { id: 'command', title: 'Run commands', hint: 'Try: ls, pwd, whoami, echo hi > hi.txt, cat hi.txt' },
  { id: 'save-doc', title: 'Save a document', hint: 'Type something in your document and press Save.' },
  { id: 'wallet', title: 'Open the wallet', hint: 'Tap Wallet in the dock or the credits chip.' },
  { id: 'charges', title: 'View simulated charges', hint: 'See the live session cost tick up in demo credits.' },
  { id: 'stop', title: 'Stop the computer', hint: 'Press Stop and confirm. Billing ends after shutdown.' },
  { id: 'back', title: 'Return to the dashboard', hint: 'You land back on the dashboard automatically.' },
  { id: 'retrieve', title: 'Retrieve your saved document', hint: 'Open it from “Saved files” — no computer needed.' },
] as const

export type DemoStepId = (typeof DEMO_STEPS)[number]['id']

export const useDemo = defineStore('demo', () => {
  const active = ref(loadJSON<boolean>('demo:active', false, (v): v is boolean => typeof v === 'boolean'))
  const minimized = ref(false)
  const done = ref<string[]>(loadJSON<string[]>('demo:done', [], (v): v is string[] => Array.isArray(v)))

  const completed = computed(() => new Set(done.value))
  const nextStep = computed(() => DEMO_STEPS.find((s) => !completed.value.has(s.id)) ?? null)
  const progress = computed(() => DEMO_STEPS.filter((s) => completed.value.has(s.id)).length)

  function save() {
    saveJSON('demo:active', active.value)
    saveJSON('demo:done', done.value)
  }
  function start() {
    active.value = true
    // On phones start collapsed so the guide doesn't cover the screen.
    minimized.value = typeof window !== 'undefined' && window.innerWidth < 768
    done.value = ['landing', 'try']
    save()
  }
  function mark(id: DemoStepId) {
    if (!active.value || completed.value.has(id)) return
    done.value = [...done.value, id]
    save()
  }
  function close() {
    active.value = false
    save()
  }
  function restart() {
    start()
  }

  return { active, minimized, done, completed, nextStep, progress, start, mark, close, restart }
})
