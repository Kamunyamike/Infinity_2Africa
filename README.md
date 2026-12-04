# CloudDesk — Hackathon Edition

> **Your computer, anywhere. No laptop required.**

CloudDesk is a Desktop-as-a-Service (DaaS) concept: open a website on your smartphone, launch a Linux desktop that runs in the cloud, and do real computer work — documents, spreadsheets, terminals — while paying only for the time you use.

This branch (`hackathon-edition`) is a **fully interactive, free-to-run prototype**. It runs entirely in the browser with no servers, no paid APIs and no secrets. Cloud infrastructure, billing and authentication are **simulated and clearly labelled as such** throughout the UI.

![Landing page](docs/screenshots/01-landing.jpg)

---

## Contents

- [Quick start](#quick-start)
- [The 3-minute judge demo](#the-3-minute-judge-demo)
- [What's inside](#whats-inside)
- [Simulated vs. real](#simulated-vs-real)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Testing](#testing)
- [Deployment](#deployment)
- [Configuration](#configuration)
- [Security notes](#security-notes)
- [Roadmap to the commercial edition](#roadmap-to-the-commercial-edition)

---

## Quick start

Requirements: **Node.js 20+** and npm. Nothing else.

```bash
git clone https://github.com/Kamunyamike/Infinity_2Africa.git
cd Infinity_2Africa
git checkout hackathon-edition
npm install
npm run dev
```

Open <http://localhost:5173> on your computer — or on your phone via your computer's LAN address (`npm run dev -- --host`).

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server with hot reload |
| `npm run build` | Type-check (vue-tsc) and build to `dist/` |
| `npm run preview` | Serve the production build on port 4173 |
| `npm test` | Run the unit test suite (Vitest) |
| `npm run typecheck` | Type-check only |

## The 3-minute judge demo

Click **Try Demo** on the landing page — no registration. A **Guided demo** panel tracks progress through the full journey:

1. Open the landing page → 2. **Try Demo** → 3. Dashboard → 4. **Launch My Computer** (watch provisioning) → 5. Open **Files** → 6. **New document** → 7. Open **Terminal** → 8. Run `ls`, `pwd`, `whoami`, `echo "hi" > hi.txt`, `cat hi.txt` → 9. Type in the document and **Save** → 10. Open **Wallet** → 11. Watch demo charges accrue → 12. **Stop** the computer → 13. Back on the dashboard → 14. Open the document from **Saved files** — it survived shutdown.

Extra things worth showing:

- **How it works** (`/how-it-works`): the interactive architecture control room with six scenarios.
- **Desktop ⋮ menu → Simulate connection drop**: the computer keeps running and the desktop resumes.
- **Wallet → Simulate low balance**, then launch: low-balance warning and automatic shutdown at zero (≈40 s).
- **How it works → Fault injection**: make the next real launch fail the capacity check, honestly, with no charge.

> Demo time runs **30× faster** than real time so charges are visible within seconds (configurable).

| | |
|---|---|
| ![Dashboard](docs/screenshots/02-dashboard.jpg) | ![Provisioning](docs/screenshots/03-provisioning.jpg) |
| ![Desktop with apps](docs/screenshots/04-desktop-apps.jpg) | ![Spreadsheet](docs/screenshots/05-spreadsheet.jpg) |
| ![Connection lost](docs/screenshots/07-disconnected.jpg) | ![Architecture simulator](docs/screenshots/10-architecture-mid.jpg) |

<p>
  <img src="docs/screenshots/22-mobile-desktop.jpg" width="240" alt="Mobile desktop" />
  <img src="docs/screenshots/23-mobile-terminal.jpg" width="240" alt="Mobile terminal" />
</p>

## What's inside

**Pages** — landing page (problem, solution, how it works, benefits, live product preview, pricing concept, FAQ), registration / login / logout / demo access, dashboard, wallet & usage, account settings, architecture simulator, 404.

**Virtual Linux desktop** — wallpaper, top bar with clock, session timer, live demo-credit balance and Stop control; dock and searchable app launcher; draggable, focusable, minimisable, maximisable and closable windows (full-screen windows on phones).

| App | Capabilities |
|---|---|
| **Files** | Create folders, documents, spreadsheets and text files; rename; delete (with confirmation); open; upload text files; download; breadcrumb navigation; storage quota |
| **Documents** | Rich-text editing (bold, italic, underline, headings, lists, quotes, undo/redo), word count, save (Ctrl+S), save-as, reopen, download as Word-compatible `.doc` |
| **Spreadsheet** | 12×40 editable grid, keyboard navigation, formula bar, `+ − × ÷ ^`, cell references, `SUM AVERAGE MIN MAX COUNT ROUND`, AutoSum, error values (`#DIV/0!`, `#CYCLE!`…), save, CSV export |
| **Terminal** | `help ls pwd cd mkdir touch echo (> >>) cat rm clear date whoami uname history`, quoting, history with ↑/↓ — operating only on the virtual filesystem |
| **Browser** | Honest simulation with built-in offline pages; any real URL shows a clear “not connected to the internet” page plus an explicit option to open it on the device instead |
| **Wallet** | Live balance, session cost, duration and billing rules |
| **Settings** | Wallpapers, 12/24-hour clock, connection-drop test, simulated system info |

**Workspace lifecycle** — `Stopped → Provisioning (6 stages with progress) → Running → Stopping → Stopped`, plus `Error`, stop confirmation, disconnection/reconnection, resume after page reload, and a simulated idle auto-stop policy.

**Wallet & billing** — starting demo credit, per-plan hourly rates (Lite / Standard / Pro), per-second metering, running cost, remaining runtime, low-balance warnings, optional per-session spending limit, automatic shutdown at zero (never negative), demo top-ups and a full usage ledger. All values are labelled **DEMO CREDITS**.

**Architecture simulator** — 12 interactive components (smartphone, web app, auth, API, orchestrator, scheduler, cloud server, Linux workspace, stream gateway, persistent storage, usage monitoring, wallet & billing) with animated request flow, status lights, live CPU/RAM/storage/session/cost metrics, an event log, play/pause/step/speed controls and six scenarios: launch, save, disconnection, stop, insufficient wallet and capacity shortage. Tap any component for its responsibility, production technology and what stands in for it here.

## Simulated vs. real

| Area | In this prototype | Status |
|---|---|---|
| Web app, desktop UI, window manager | Real, working code | ✅ Real |
| Document editor, spreadsheet formulas, terminal interpreter | Real, working code (in-browser) | ✅ Real |
| File storage | Real persistence in the browser's `localStorage` (4 MB demo quota) | ✅ Real (local only) |
| Billing maths, spending limits, auto-stop | Real logic (`src/lib/billing.ts`) applied to demo credits | ✅ Real logic · 🟡 demo money |
| Linux operating system | The desktop and shell are a browser simulation; no OS or VM exists | 🟡 Simulated |
| Cloud servers, scheduler, orchestrator, capacity | Timers and scripted states | 🟡 Simulated |
| Desktop streaming / reconnection | Simulated connection states | 🟡 Simulated |
| Authentication | Local demo accounts (salted SHA-256 in `localStorage`) | 🟡 Prototype only |
| Payments | None. Demo credits only — no real money ever moves | 🟡 Simulated |
| Internet browsing | Not available; the browser shows bundled offline pages and says so | 🟡 Simulated |

## Architecture

The hackathon edition is a single-page app with no backend — the simplest architecture that runs for free anywhere.

```
Vue 3 + TypeScript + Vite + Tailwind CSS v4 + Pinia + vue-router
│
├─ lib/        Pure, unit-tested engines (no UI, no storage):
│              billing · vfs (virtual filesystem) · terminal · spreadsheet · validation
├─ stores/     Pinia state + safe localStorage persistence:
│              auth · files · wallet · workspace (lifecycle + billing ticks) · windows · demo · prefs
├─ desktop/    Desktop environment, window frame, lifecycle screens
├─ apps/       Files, Documents, Spreadsheet, Terminal, Browser, Wallet, Settings
├─ architecture/  Simulator model (nodes, edges, 6 scenarios) + player + view
└─ pages/      Landing, auth, dashboard, wallet, settings, workspace, simulator
```

Key design choices:

- **Engines are pure functions.** `lib/billing.ts` knows nothing about timers or storage, so it can be swapped for a real metering/billing service. The terminal and spreadsheet use hand-written parsers — **no `eval`, no `Function`, no host access**.
- **Compute and storage are separate**, mirroring production: the workspace store can stop while the files store keeps data, which is why saved files are available on the dashboard when the computer is off.
- **Honest UI.** Every simulated element carries a “Simulated” / “Demo credits” label; capacity failures never pretend a workspace launched; the browser never pretends to be online.

## Project structure

```
├── src/
│   ├── apps/            In-desktop applications + registry
│   ├── architecture/    Interactive architecture simulator
│   ├── assets/          Tailwind theme
│   ├── components/      Shared UI (logo, dialogs, toasts, preview…)
│   ├── demo/            Guided demo panel
│   ├── desktop/         Desktop environment + window manager UI
│   ├── lib/             Pure engines (billing, vfs, terminal, spreadsheet, validation, download)
│   ├── pages/           Routed pages
│   ├── router/          Routes and auth guards
│   └── stores/          Pinia stores
├── tests/               Vitest unit tests
├── scripts/             End-to-end browser walkthrough (Playwright)
├── docs/                Testing report, roadmap, screenshots
├── Dockerfile, nginx.conf, netlify.toml, vercel.json   Deployment configs
└── .env.example         Optional demo settings (no secrets)
```

## Testing

```bash
npm test            # 42 unit tests: billing, filesystem, terminal, spreadsheet, validation, stores
npm run build       # strict type-check + production build
```

End-to-end walkthrough (optional; installs a browser):

```bash
npm i -D playwright && npx playwright install chromium
npm run build && npm run preview &
node scripts/e2e-walkthrough.mjs http://localhost:4173
```

It drives the full 14-step judge journey plus the simulator, fault injection, auto-shutdown and a phone viewport, saving screenshots to `screenshots/`. See [docs/TESTING.md](docs/TESTING.md) for the latest results.

## Deployment

The build output (`dist/`) is static files, so any static host works. Single-page-app fallbacks are pre-configured:

| Target | How |
|---|---|
| **Netlify** | Connect the repo; `netlify.toml` sets `npm run build`, `dist`, and the SPA redirect |
| **Vercel** | Import the repo; `vercel.json` adds the SPA rewrite (framework preset: Vite) |
| **Cloudflare Pages** | Build `npm run build`, output `dist`; `public/_redirects` handles routing |
| **Docker** | `docker build -t clouddesk . && docker run -p 8080:80 clouddesk` (nginx, SPA fallback) |

Free tiers on these services change over time and have usage limits — check the provider's current terms before relying on them.

## Configuration

All optional — copy `.env.example` to `.env.local`:

| Variable | Default | Meaning |
|---|---|---|
| `VITE_DEMO_STARTING_CREDITS` | `100` | Demo credits granted to a new wallet |
| `VITE_DEMO_HOURLY_RATE` | `12` | Standard plan rate (Lite = ½, Pro = 2×) |
| `VITE_DEMO_TIME_MULTIPLIER` | `30` | Simulated seconds per real second |

## Security notes

- No secrets, API keys or credentials exist in this project.
- Terminal commands are interpreted against an in-memory filesystem; nothing is executed on any host.
- Spreadsheet formulas use a whitelist parser; document HTML is sanitised with an allow-list before saving, previewing or exporting.
- File names are validated, uploads are limited to text files ≤ 512 KB, and total demo storage is capped at 4 MB.
- **Prototype authentication is not production security**: accounts live in this browser's `localStorage`. Don't reuse real passwords. The production design is described in the roadmap.

## Roadmap to the commercial edition

See [docs/ROADMAP.md](docs/ROADMAP.md). In short: Django REST + PostgreSQL backend → real identity (OIDC, Argon2) → Kubernetes-orchestrated Linux workspaces streamed with Guacamole/KasmVNC → encrypted persistent volumes → metered billing with mobile-money top-ups → regional capacity in African data centres.

### Branches

| Branch | Purpose |
|---|---|
| `main` | Stable project version |
| `hackathon-edition` | This free, browser-only prototype |
| `commercial-edition` | Future commercial platform |

---

Built for **Infinity 2 Africa** — CloudDesk: a computer for everyone who has a phone.
