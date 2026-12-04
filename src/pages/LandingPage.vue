<script setup lang="ts">
import { onMounted } from 'vue'
import {
  ArrowRight, Smartphone, Cloud, MonitorSmartphone, Wallet, ShieldCheck, Zap, Globe2, HardDrive, Clock3,
  GraduationCap, Briefcase, Laptop, Store, PlayCircle, Check, Network,
} from 'lucide-vue-next'
import PublicHeader from '@/components/PublicHeader.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import ProductPreview from '@/components/ProductPreview.vue'
import { PLANS } from '@/lib/billing'
import { useAuth } from '@/stores/auth'
import { useDemo } from '@/stores/demo'

const auth = useAuth()
onMounted(() => useDemo().mark('landing'))

const problems = [
  { icon: Laptop, title: 'Laptops are out of reach', body: 'For many people a capable laptop costs several months of income — and it can be lost, stolen or broken.' },
  { icon: Store, title: 'Shared computers fall short', body: 'Cyber cafés and shared labs mean limited hours, travel, and no private, persistent place to keep your work.' },
  { icon: Briefcase, title: 'Digital work needs a desktop', body: 'Remote jobs, spreadsheets, coding courses and professional tools expect a real computer — not just a phone.' },
]

const steps = [
  { icon: Smartphone, title: 'Open CloudDesk', body: 'Visit the website in your phone’s browser. Nothing to install.' },
  { icon: Zap, title: 'Launch your computer', body: 'One tap starts a private Linux desktop on a cloud server in seconds.' },
  { icon: MonitorSmartphone, title: 'Work from your screen', body: 'Your phone becomes the display, keyboard and touchpad. Add a cheap Bluetooth keyboard for comfort.' },
  { icon: Wallet, title: 'Stop and pay for usage', body: 'Stop the computer when you are done. Billing stops; your files stay safe.' },
]

const benefits = [
  { icon: Wallet, title: 'Pay as you go', body: 'Pay for the hours you use instead of buying hardware or committing to a monthly plan.' },
  { icon: HardDrive, title: 'Files that persist', body: 'Documents live in persistent cloud storage, independent of whether your computer is on.' },
  { icon: Globe2, title: 'Works on any phone', body: 'A modern browser is all you need — Android, iPhone, tablet or a borrowed PC.' },
  { icon: ShieldCheck, title: 'Private & isolated', body: 'Every user gets an isolated workspace. Lose your phone, not your work.' },
  { icon: Clock3, title: 'Resume anywhere', body: 'Dropped connection? Your computer keeps running. Reconnect and continue.' },
  { icon: GraduationCap, title: 'Learn real skills', body: 'A genuine Linux desktop with a terminal — ideal for learning to code.' },
]

const faqs = [
  { q: 'Is this a real cloud computer?', a: 'In this hackathon prototype, no. The desktop, file system, terminal and infrastructure run entirely inside your browser as a simulation, and are clearly labelled as such. The commercial edition will stream a real Linux workspace from cloud servers using the same user experience.' },
  { q: 'Do I need a laptop or special app?', a: 'No. CloudDesk is designed for smartphones. Open the site in a modern browser. A Bluetooth keyboard makes long typing sessions more comfortable, but it is optional.' },
  { q: 'How does pricing work?', a: 'CloudDesk is designed for usage-based billing: you top up a wallet and pay per hour your computer is running. In this demo all amounts are DEMO CREDITS and no payment is ever taken.' },
  { q: 'What happens to my files when I stop the computer?', a: 'They stay in persistent storage. Stopping releases the compute resources (and stops billing) but your documents remain available — even from the dashboard while the computer is off.' },
  { q: 'What if my internet drops?', a: 'The computer keeps running in the cloud. When your phone reconnects, your desktop resumes where you left it. Idle computers are stopped automatically to protect your balance.' },
  { q: 'Who is CloudDesk for?', a: 'Remote workers and freelancers first, then students, smartphone-first users and anyone who needs temporary access to a real computer.' },
]
</script>

<template>
  <div class="min-h-screen bg-mist">
    <PublicHeader />

    <!-- HERO -->
    <section class="relative overflow-hidden bg-navy-900 text-white">
      <div class="pointer-events-none absolute inset-0" style="background: radial-gradient(800px 420px at 85% 100%, rgba(14,116,144,.55), transparent 60%), radial-gradient(700px 380px at 0% 0%, rgba(37,99,235,.35), transparent 60%)" />
      <div class="pointer-events-none absolute inset-0 opacity-[0.07]" style="background-image: linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px); background-size: 48px 48px" />
      <div class="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-14 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:pb-28 lg:pt-20">
        <div>
          <span class="inline-flex items-center gap-2 rounded-full border border-accent-400/30 bg-accent-400/10 px-3 py-1 text-xs font-semibold text-accent-300">
            <Cloud class="h-3.5 w-3.5" /> Desktop-as-a-Service for a smartphone-first world
          </span>
          <h1 class="mt-6 text-[2.6rem] font-bold leading-[1.05] sm:text-6xl">
            Your computer, anywhere.<br />
            <span class="bg-gradient-to-r from-accent-300 to-brand-300 bg-clip-text text-transparent">No laptop required.</span>
          </h1>
          <p class="mt-6 max-w-xl text-lg leading-relaxed text-slate-300">
            CloudDesk turns the phone you already own into a full Linux computer. The computer runs in the cloud — your phone is the screen and keyboard. Pay only for the time you use.
          </p>
          <div class="mt-8 flex flex-col gap-3 sm:flex-row">
            <RouterLink to="/demo" class="btn-accent px-6 py-3.5 text-base" data-testid="hero-try-demo">
              <PlayCircle class="h-5 w-5" /> Try Demo — no sign-up
            </RouterLink>
            <RouterLink :to="auth.isAuthenticated ? '/app' : '/register'" class="btn-dark-ghost px-6 py-3.5 text-base">
              {{ auth.isAuthenticated ? 'Go to dashboard' : 'Create free account' }} <ArrowRight class="h-4 w-4" />
            </RouterLink>
          </div>
          <ul class="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-400">
            <li class="flex items-center gap-2"><Check class="h-4 w-4 text-accent-400" /> Nothing to install</li>
            <li class="flex items-center gap-2"><Check class="h-4 w-4 text-accent-400" /> Files persist after you stop</li>
            <li class="flex items-center gap-2"><Check class="h-4 w-4 text-accent-400" /> Pay per hour</li>
          </ul>
        </div>
        <ProductPreview phone />
      </div>
    </section>

    <!-- PROBLEM -->
    <section id="problem" class="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
      <p class="eyebrow">The problem</p>
      <h2 class="mt-3 max-w-2xl text-3xl font-bold text-navy-900 sm:text-4xl">A smartphone in almost every pocket. A computer in very few.</h2>
      <p class="mt-4 max-w-2xl text-slate-600">Millions of people can get online with a phone but cannot afford a laptop — or don’t have one when they need it. That locks them out of remote work, documents and spreadsheets, programming and the wider digital economy.</p>
      <div class="mt-10 grid gap-5 md:grid-cols-3">
        <div v-for="p in problems" :key="p.title" class="card p-6">
          <span class="grid h-11 w-11 place-items-center rounded-xl bg-rose-50 text-rose-500"><component :is="p.icon" class="h-5 w-5" /></span>
          <h3 class="mt-4 text-lg font-semibold text-navy-900">{{ p.title }}</h3>
          <p class="mt-2 text-sm leading-relaxed text-slate-600">{{ p.body }}</p>
        </div>
      </div>
    </section>

    <!-- SOLUTION -->
    <section class="bg-white">
      <div class="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2">
        <div>
          <p class="eyebrow">Our solution</p>
          <h2 class="mt-3 text-3xl font-bold text-navy-900 sm:text-4xl">The computer lives in the cloud. Your phone is the window.</h2>
          <p class="mt-4 text-slate-600">CloudDesk is a browser-based cloud computer. Tap launch and a private Linux desktop starts on a cloud server. Its screen is streamed to your phone, and your taps and typing are sent back. Heavy lifting happens on the server — so even a modest phone feels like a capable PC.</p>
          <div class="mt-8 flex items-center gap-3 text-sm font-medium text-navy-800">
            <div class="flex flex-col items-center gap-2"><span class="grid h-14 w-14 place-items-center rounded-2xl bg-navy-900 text-accent-300"><Smartphone class="h-6 w-6" /></span>Your phone</div>
            <div class="h-px flex-1 bg-gradient-to-r from-navy-900 via-accent-400 to-brand-500" />
            <div class="flex flex-col items-center gap-2"><span class="grid h-14 w-14 place-items-center rounded-2xl bg-brand-500 text-white"><Cloud class="h-6 w-6" /></span>CloudDesk</div>
            <div class="h-px flex-1 bg-gradient-to-r from-brand-500 to-accent-400" />
            <div class="flex flex-col items-center gap-2"><span class="grid h-14 w-14 place-items-center rounded-2xl bg-accent-400 text-navy-900"><MonitorSmartphone class="h-6 w-6" /></span>Linux desktop</div>
          </div>
        </div>
        <div id="preview" class="scroll-mt-20">
          <ProductPreview />
          <p class="mt-3 text-center text-xs text-slate-500">Live preview rendered in code — try the real interactive demo below.</p>
        </div>
      </div>
    </section>

    <!-- HOW IT WORKS -->
    <section id="how" class="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
      <p class="eyebrow">How it works</p>
      <h2 class="mt-3 text-3xl font-bold text-navy-900 sm:text-4xl">From phone to full computer in four steps</h2>
      <ol class="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <li v-for="(s, i) in steps" :key="s.title" class="card relative p-6">
          <span class="absolute right-5 top-4 font-display text-4xl font-bold text-navy-900/5">0{{ i + 1 }}</span>
          <span class="grid h-11 w-11 place-items-center rounded-xl bg-brand-500/10 text-brand-500"><component :is="s.icon" class="h-5 w-5" /></span>
          <h3 class="mt-4 font-semibold text-navy-900">{{ s.title }}</h3>
          <p class="mt-2 text-sm leading-relaxed text-slate-600">{{ s.body }}</p>
        </li>
      </ol>
    </section>

    <!-- BENEFITS -->
    <section class="bg-white">
      <div class="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <p class="eyebrow">Key benefits</p>
        <h2 class="mt-3 max-w-2xl text-3xl font-bold text-navy-900 sm:text-4xl">Built for remote workers who work from a phone</h2>
        <div class="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          <div v-for="b in benefits" :key="b.title" class="flex gap-4">
            <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-navy-900 text-accent-300"><component :is="b.icon" class="h-5 w-5" /></span>
            <div>
              <h3 class="font-semibold text-navy-900">{{ b.title }}</h3>
              <p class="mt-1 text-sm leading-relaxed text-slate-600">{{ b.body }}</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ARCHITECTURE TEASER -->
    <section class="relative overflow-hidden bg-navy-900 text-white">
      <div class="pointer-events-none absolute inset-0" style="background: radial-gradient(600px 300px at 100% 0%, rgba(34,211,238,.18), transparent 60%)" />
      <div class="relative mx-auto flex max-w-6xl flex-col items-start gap-8 px-4 py-16 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div class="max-w-xl">
          <span class="sim-badge-dark">Interactive simulation</span>
          <h2 class="mt-3 text-3xl font-bold">See how CloudDesk works under the hood</h2>
          <p class="mt-3 text-slate-300">Step into our engineering control room. Launch a computer, drop the connection, run out of credit or hit a capacity limit — and watch every service respond in real time.</p>
        </div>
        <RouterLink to="/how-it-works" class="btn-accent px-6 py-3.5 text-base"><Network class="h-5 w-5" /> Open the simulator</RouterLink>
      </div>
    </section>

    <!-- PRICING -->
    <section id="pricing" class="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p class="eyebrow">Pricing concept</p>
          <h2 class="mt-3 text-3xl font-bold text-navy-900 sm:text-4xl">Pay for the hours you use</h2>
          <p class="mt-3 max-w-xl text-slate-600">Top up a wallet, launch the computer size you need, and stop when you are done. No device to buy, no long contract.</p>
        </div>
        <span class="sim-badge">Concept only · prices shown in demo credits</span>
      </div>
      <div class="mt-10 grid gap-5 md:grid-cols-3">
        <div v-for="p in PLANS" :key="p.id" class="card flex flex-col p-6" :class="p.id === 'standard' && 'ring-2 ring-brand-500'">
          <div class="flex items-center justify-between">
            <h3 class="text-lg font-semibold text-navy-900">{{ p.name }}</h3>
            <span v-if="p.id === 'standard'" class="rounded-full bg-brand-500 px-2.5 py-0.5 text-xs font-semibold text-white">Most popular</span>
          </div>
          <p class="mt-4"><span class="font-display text-4xl font-bold text-navy-900">{{ p.hourlyRate }}</span> <span class="text-sm text-slate-500">demo credits / hour</span></p>
          <p class="mt-2 text-sm text-slate-600">{{ p.bestFor }}</p>
          <ul class="mt-5 space-y-2 text-sm text-slate-700">
            <li class="flex gap-2"><Check class="h-4 w-4 text-brand-500" /> {{ p.vcpu }} vCPU · {{ p.ramGb }} GB RAM</li>
            <li class="flex gap-2"><Check class="h-4 w-4 text-brand-500" /> {{ p.storageGb }} GB persistent storage</li>
            <li class="flex gap-2"><Check class="h-4 w-4 text-brand-500" /> Billed per minute of runtime</li>
          </ul>
          <RouterLink to="/demo" class="mt-6" :class="p.id === 'standard' ? 'btn-primary' : 'btn-outline'">Try it in the demo</RouterLink>
        </div>
      </div>
      <p class="mt-6 text-sm text-slate-500">Final pricing will be set in local currencies with mobile-money top-ups. Nothing in this prototype charges real money.</p>
    </section>

    <!-- FAQ -->
    <section id="faq" class="scroll-mt-20 bg-white">
      <div class="mx-auto max-w-3xl px-4 py-20 sm:px-6">
        <p class="eyebrow text-center">FAQ</p>
        <h2 class="mt-3 text-center text-3xl font-bold text-navy-900 sm:text-4xl">Frequently asked questions</h2>
        <div class="mt-10 divide-y divide-navy-900/10 rounded-2xl border border-navy-900/10">
          <details v-for="f in faqs" :key="f.q" class="group p-5 [&_summary::-webkit-details-marker]:hidden">
            <summary class="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-navy-900">
              {{ f.q }}
              <span class="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-navy-900/5 text-lg leading-none transition-transform group-open:rotate-45">+</span>
            </summary>
            <p class="mt-3 text-sm leading-relaxed text-slate-600">{{ f.a }}</p>
          </details>
        </div>
      </div>
    </section>

    <!-- CTA -->
    <section class="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div class="relative overflow-hidden rounded-3xl bg-navy-900 px-6 py-14 text-center text-white sm:px-12">
        <div class="pointer-events-none absolute inset-0" style="background: radial-gradient(500px 260px at 50% 120%, rgba(34,211,238,.35), transparent 70%)" />
        <h2 class="relative text-3xl font-bold sm:text-4xl">Ready to work from your phone?</h2>
        <p class="relative mx-auto mt-3 max-w-lg text-slate-300">Launch a CloudDesk computer in under ten seconds. No registration needed for the demo.</p>
        <div class="relative mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <RouterLink to="/demo" class="btn-accent px-6 py-3.5 text-base"><PlayCircle class="h-5 w-5" /> Try Demo</RouterLink>
          <RouterLink to="/how-it-works" class="btn-dark-ghost px-6 py-3.5 text-base">See how it works</RouterLink>
        </div>
      </div>
    </section>

    <SiteFooter />
  </div>
</template>
