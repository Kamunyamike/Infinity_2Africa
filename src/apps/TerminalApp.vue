<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { useFiles } from '@/stores/files'
import { useAuth } from '@/stores/auth'
import { useDemo } from '@/stores/demo'
import { execute, promptFor } from '@/lib/terminal'

const files = useFiles()
const auth = useAuth()
const demo = useDemo()

interface Line { text: string; kind: 'out' | 'err' | 'cmd' }
const HOST = 'clouddesk'
const cwdId = ref(files.state!.homeId)
const lines = ref<Line[]>([
  { text: 'CloudDesk Linux (simulated) — Ubuntu-style shell, sandboxed in your browser.', kind: 'out' },
  { text: 'Commands never reach a real operating system. Type "help" to begin.', kind: 'out' },
  { text: '', kind: 'out' },
])
const input = ref('')
const history = ref<string[]>([])
const hIndex = ref(-1)
const inputEl = ref<HTMLInputElement>()
const scroller = ref<HTMLDivElement>()
const user = computed(() => auth.user?.username ?? 'user')
const prompt = computed(() => (files.state ? promptFor({ vfs: files.state, cwdId: cwdId.value, user: user.value, host: HOST }) : '$'))

onMounted(() => {
  demo.mark('terminal')
  inputEl.value?.focus()
})

async function run() {
  const cmd = input.value
  input.value = ''
  hIndex.value = -1
  if (!files.state) return
  // If the folder we were in was deleted elsewhere, fall back home.
  if (!files.get(cwdId.value)) cwdId.value = files.state.homeId
  lines.value.push({ text: `${prompt.value} ${cmd}`, kind: 'cmd' })
  if (cmd.trim()) {
    history.value.push(cmd.trim())
    if (history.value.length > 200) history.value.shift()
  }
  let changed = false
  const result = execute(cmd, {
    vfs: files.state,
    cwdId: cwdId.value,
    user: user.value,
    host: HOST,
    history: history.value,
    onChange: () => (changed = true),
  })
  if (changed && !files.persist()) result.output.push('warning: could not save to persistent storage (browser storage full?)')
  if (result.clear) lines.value = []
  else result.output.forEach((t) => lines.value.push({ text: t, kind: result.error ? 'err' : 'out' }))
  if (lines.value.length > 1000) lines.value.splice(0, lines.value.length - 1000)
  cwdId.value = result.cwdId
  if (cmd.trim() && !result.error) demo.mark('command')
  await nextTick()
  scroller.value?.scrollTo({ top: scroller.value.scrollHeight })
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'ArrowUp') {
    e.preventDefault()
    if (!history.value.length) return
    hIndex.value = hIndex.value === -1 ? history.value.length - 1 : Math.max(0, hIndex.value - 1)
    input.value = history.value[hIndex.value]
  } else if (e.key === 'ArrowDown') {
    e.preventDefault()
    if (hIndex.value === -1) return
    hIndex.value++
    if (hIndex.value >= history.value.length) {
      hIndex.value = -1
      input.value = ''
    } else input.value = history.value[hIndex.value]
  } else if (e.key === 'l' && e.ctrlKey) {
    e.preventDefault()
    lines.value = []
  }
}
const quick = ['help', 'ls', 'pwd', 'whoami', 'date', 'cat notes.txt']
</script>

<template>
  <div class="flex h-full flex-col bg-[#0b1020] font-mono text-[13px] text-slate-200" @click="inputEl?.focus()">
    <div ref="scroller" class="scrollbar-thin min-h-0 flex-1 overflow-auto p-3 leading-relaxed" data-testid="terminal-output" aria-live="polite">
      <div v-for="(l, i) in lines" :key="i" class="whitespace-pre-wrap break-words" :class="{ 'text-rose-300': l.kind === 'err', 'text-slate-100': l.kind === 'cmd' }">
        <template v-if="l.kind === 'cmd'"><span class="text-accent-300">{{ l.text.split('$')[0] }}$</span>{{ l.text.slice(l.text.indexOf('$') + 1) }}</template>
        <template v-else>{{ l.text || ' ' }}</template>
      </div>
      <form class="flex items-center gap-2" @submit.prevent="run">
        <label for="term-input" class="shrink-0 text-accent-300">{{ prompt }}</label>
        <input
          id="term-input"
          ref="inputEl"
          v-model="input"
          class="min-w-0 flex-1 bg-transparent text-slate-100 caret-accent-300 outline-none"
          autocomplete="off"
          autocapitalize="off"
          autocorrect="off"
          spellcheck="false"
          maxlength="1000"
          data-testid="terminal-input"
          @keydown="onKey"
        />
      </form>
    </div>
    <div class="flex gap-1.5 overflow-x-auto border-t border-white/10 px-2 py-1.5">
      <button v-for="q in quick" :key="q" class="shrink-0 rounded-md bg-white/5 px-2 py-1 text-[11px] text-slate-300 hover:bg-white/10" @click.stop="input = q; run()">{{ q }}</button>
    </div>
  </div>
</template>
