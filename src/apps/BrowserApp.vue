<script setup lang="ts">
import { computed, ref } from 'vue'
import { ArrowLeft, ArrowRight, RotateCw, Home, Lock, Info, ExternalLink, Search } from 'lucide-vue-next'

/**
 * SIMULATED BROWSER. It only renders built-in offline pages.
 * It never fetches remote content and never pretends to be on the internet.
 */
const HOME = 'clouddesk://start'
const historyStack = ref<string[]>([HOME])
const index = ref(0)
const address = ref(HOME)
const current = computed(() => historyStack.value[index.value])

const INTERNAL: Record<string, string> = {
  'clouddesk://start': 'start',
  'clouddesk://bulletin': 'bulletin',
  'clouddesk://shortcuts': 'shortcuts',
  'clouddesk://about-browser': 'about',
}

const page = computed(() => INTERNAL[current.value] ?? 'external')
const externalUrl = computed(() => {
  const raw = current.value
  if (/^https?:\/\//i.test(raw)) return raw
  if (/^[\w-]+(\.[\w-]+)+(\/.*)?$/.test(raw)) return 'https://' + raw
  return null
})
const searchQuery = computed(() => (externalUrl.value ? null : current.value))

function normalize(input: string): string {
  const v = input.trim()
  if (!v) return HOME
  if (INTERNAL[v.toLowerCase()]) return v.toLowerCase()
  return v.slice(0, 300)
}
function navigate(target: string) {
  const url = normalize(target)
  historyStack.value = [...historyStack.value.slice(0, index.value + 1), url]
  index.value = historyStack.value.length - 1
  address.value = url
}
function back() {
  if (index.value > 0) address.value = historyStack.value[--index.value]
}
function forward() {
  if (index.value < historyStack.value.length - 1) address.value = historyStack.value[++index.value]
}
const bookmarks = [
  { label: 'Start', url: 'clouddesk://start' },
  { label: 'Bulletin', url: 'clouddesk://bulletin' },
  { label: 'Shortcuts', url: 'clouddesk://shortcuts' },
  { label: 'About this browser', url: 'clouddesk://about-browser' },
]
</script>

<template>
  <div class="flex h-full flex-col bg-white text-sm">
    <div class="flex items-center gap-1 border-b border-slate-200 bg-slate-50 px-2 py-1.5">
      <button class="rounded p-1.5 text-slate-500 hover:bg-slate-200 disabled:opacity-30" :disabled="index === 0" aria-label="Back" @click="back"><ArrowLeft class="h-4 w-4" /></button>
      <button class="rounded p-1.5 text-slate-500 hover:bg-slate-200 disabled:opacity-30" :disabled="index >= historyStack.length - 1" aria-label="Forward" @click="forward"><ArrowRight class="h-4 w-4" /></button>
      <button class="rounded p-1.5 text-slate-500 hover:bg-slate-200" aria-label="Reload" @click="navigate(current)"><RotateCw class="h-4 w-4" /></button>
      <button class="rounded p-1.5 text-slate-500 hover:bg-slate-200" aria-label="Home" @click="navigate(HOME)"><Home class="h-4 w-4" /></button>
      <form class="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1" @submit.prevent="navigate(address)">
        <Lock class="h-3.5 w-3.5 shrink-0 text-slate-400" />
        <input v-model="address" class="min-w-0 flex-1 bg-transparent text-xs outline-none" aria-label="Address" data-testid="browser-address" @focus="($event.target as HTMLInputElement).select()" />
      </form>
    </div>
    <div class="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] text-amber-800" data-testid="browser-banner">
      <Info class="h-3.5 w-3.5 shrink-0" /> Simulated browser — shows built-in offline pages only. It is <b>not</b> connected to the live internet.
    </div>
    <div class="flex gap-1 overflow-x-auto border-b border-slate-100 px-2 py-1">
      <button v-for="b in bookmarks" :key="b.url" class="whitespace-nowrap rounded px-2 py-0.5 text-xs text-slate-600 hover:bg-slate-100" @click="navigate(b.url)">{{ b.label }}</button>
    </div>

    <div class="scrollbar-thin min-h-0 flex-1 overflow-auto">
      <div v-if="page === 'start'" class="mx-auto max-w-xl px-6 py-10 text-center">
        <p class="font-display text-3xl font-bold text-navy-900">Cloud<span class="text-brand-500">Desk</span> Start</p>
        <form class="mx-auto mt-6 flex max-w-md items-center gap-2 rounded-full border border-slate-200 px-4 py-2 shadow-sm" @submit.prevent="navigate(($event.target as HTMLFormElement).q.value)">
          <Search class="h-4 w-4 text-slate-400" />
          <input name="q" class="flex-1 bg-transparent outline-none" placeholder="Type a search or a web address" aria-label="Search" />
        </form>
        <div class="mt-8 grid grid-cols-2 gap-3 text-left sm:grid-cols-3">
          <button v-for="b in bookmarks.slice(1)" :key="b.url" class="rounded-xl border border-slate-200 p-3 hover:border-brand-400" @click="navigate(b.url)">
            <p class="font-semibold text-navy-900">{{ b.label }}</p>
            <p class="text-xs text-slate-500">{{ b.url }}</p>
          </button>
        </div>
      </div>

      <article v-else-if="page === 'bulletin'" class="doc-content mx-auto max-w-2xl px-6 py-8 text-slate-700">
        <p class="eyebrow">CloudDesk Bulletin · sample offline page</p>
        <h1>Five ways remote workers use a cloud computer</h1>
        <ol>
          <li><b>Client documents</b> — draft proposals and invoices without a laptop.</li>
          <li><b>Spreadsheets</b> — track hours and expenses with real formulas.</li>
          <li><b>Learning to code</b> — practise Linux commands in a safe terminal.</li>
          <li><b>Work from anywhere</b> — start on a phone, continue on any browser.</li>
          <li><b>Keep work safe</b> — files persist in the cloud even if a phone is lost.</li>
        </ol>
        <blockquote>This article is bundled with the demo so the browser has something useful to show offline.</blockquote>
      </article>

      <article v-else-if="page === 'shortcuts'" class="doc-content mx-auto max-w-2xl px-6 py-8 text-slate-700">
        <h1>Keyboard shortcuts</h1>
        <ul>
          <li><b>Ctrl + S</b> — save in Documents and Spreadsheet</li>
          <li><b>↑ / ↓</b> — command history in Terminal</li>
          <li><b>Ctrl + L</b> — clear the terminal</li>
          <li><b>Arrow keys, Enter, Tab</b> — move and edit in Spreadsheet</li>
          <li><b>Double-click a title bar</b> — maximise a window</li>
        </ul>
      </article>

      <article v-else-if="page === 'about'" class="doc-content mx-auto max-w-2xl px-6 py-8 text-slate-700">
        <h1>About this browser</h1>
        <p>In the commercial edition, the browser runs <b>inside your cloud computer</b> (for example Firefox or Chromium on the Linux workspace) and its pixels are streamed to your phone. Websites would load over the data centre’s fast connection, not your mobile data.</p>
        <p>This hackathon prototype has no cloud computer behind it, so the browser is a simulation that displays only pages bundled with CloudDesk. It does not fetch, proxy or display live websites.</p>
      </article>

      <div v-else class="mx-auto max-w-lg px-6 py-12 text-center" data-testid="browser-offline">
        <p class="font-display text-xl font-bold text-navy-900">Live browsing isn’t available in this prototype</p>
        <p class="mt-2 text-slate-600">
          <template v-if="externalUrl">You asked for <span class="break-all font-mono text-xs">{{ externalUrl }}</span>.</template>
          <template v-else>You searched for “{{ searchQuery }}”.</template>
          The simulated browser can’t reach the internet, so nothing was loaded.
        </p>
        <a
          v-if="externalUrl"
          :href="externalUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="btn-outline mt-6"
        ><ExternalLink class="h-4 w-4" /> Open on this device instead (leaves CloudDesk)</a>
        <button class="btn-ghost mt-3 block w-full" @click="navigate('clouddesk://about-browser')">Why? Learn how browsing will work</button>
      </div>
    </div>
  </div>
</template>
