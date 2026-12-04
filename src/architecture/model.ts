/**
 * CloudDesk architecture model + scenario scripts for the interactive
 * simulator. Pure data: the player composable animates it.
 */
export type NodeId =
  | 'user' | 'webapp' | 'auth' | 'api' | 'orchestrator' | 'scheduler'
  | 'server' | 'workspace' | 'delivery' | 'storage' | 'monitoring' | 'billing'

export type NodeStatus = 'idle' | 'active' | 'ok' | 'warn' | 'error' | 'offline'

export interface ArchNode {
  id: NodeId
  label: string
  /** Shorter label for the diagram */
  short?: string
  sub: string
  x: number
  y: number
  zone: 'client' | 'control' | 'compute' | 'data'
  responsibility: string
  production: string
  prototype: string
}

export const NODE_W = 160
export const NODE_H = 58

export const NODES: ArchNode[] = [
  { id: 'user', label: 'Smartphone', sub: 'User', x: 95, y: 250, zone: 'client',
    responsibility: 'The user’s phone. Shows the desktop, captures taps, typing and gestures, and sends them to the cloud computer.',
    production: 'Any modern mobile browser (Chrome, Safari, Firefox).', prototype: 'Your real browser.' },
  { id: 'webapp', label: 'CloudDesk Web App', short: 'Web App', sub: 'Vue PWA', x: 290, y: 250, zone: 'client',
    responsibility: 'The website the user opens: landing page, login, dashboard, wallet and the desktop viewer.',
    production: 'Vue 3 progressive web app served from a CDN.', prototype: 'This Vue 3 app, running locally.' },
  { id: 'delivery', label: 'Desktop Stream Gateway', short: 'Stream Gateway', sub: 'Browser delivery', x: 290, y: 400, zone: 'client',
    responsibility: 'Encodes the Linux desktop’s screen into a low-bandwidth stream and relays input back. Keeps sessions alive across short network drops.',
    production: 'Apache Guacamole / KasmVNC / noVNC over WebSockets or WebRTC, behind TLS.', prototype: 'The in-browser desktop renders locally; no stream exists.' },
  { id: 'auth', label: 'Authentication', short: 'Auth Service', sub: 'Identity & tokens', x: 500, y: 100, zone: 'control',
    responsibility: 'Verifies who the user is and issues short-lived tokens that authorise launching and connecting to a workspace.',
    production: 'Django auth / OIDC provider with Argon2 password hashing and HTTPS-only sessions.', prototype: 'Local demo accounts with salted SHA-256 hashes in localStorage.' },
  { id: 'api', label: 'Backend API', sub: 'Django REST', x: 500, y: 250, zone: 'control',
    responsibility: 'The single entry point for the web app: workspaces, files, wallet and usage. Validates every request and enforces policy.',
    production: 'Django REST Framework + PostgreSQL.', prototype: 'Pinia stores in the browser stand in for API calls.' },
  { id: 'billing', label: 'Wallet & Billing', sub: 'Usage-based billing', x: 500, y: 400, zone: 'data',
    responsibility: 'Holds each user’s balance, converts metered usage into charges, enforces spending limits and requests auto-stop when credit runs out.',
    production: 'Ledger service + mobile-money / card top-ups (e.g. M-Pesa).', prototype: 'Demo-credit wallet (lib/billing.ts) — no real payments.' },
  { id: 'scheduler', label: 'Resource Scheduler', short: 'Scheduler', sub: 'Capacity & placement', x: 710, y: 100, zone: 'control',
    responsibility: 'Knows how much CPU and memory each server has free and decides where a new workspace should run — or that none can.',
    production: 'Kubernetes scheduler / Nomad with resource quotas.', prototype: 'Simulated capacity numbers.' },
  { id: 'orchestrator', label: 'Workspace Orchestrator', short: 'Orchestrator', sub: 'Lifecycle manager', x: 710, y: 250, zone: 'control',
    responsibility: 'Drives each workspace through its lifecycle: provision → running → stopping → stopped, handling errors and retries.',
    production: 'Kubernetes operator / custom controller.', prototype: 'Timers in the workspace store simulate each stage.' },
  { id: 'monitoring', label: 'Usage Monitoring', short: 'Monitoring', sub: 'Usage metering', x: 710, y: 400, zone: 'data',
    responsibility: 'Measures how long each workspace runs and how many resources it uses; emits usage events and detects idle sessions.',
    production: 'Prometheus + event stream (e.g. NATS / Kafka).', prototype: 'A one-second billing tick.' },
  { id: 'server', label: 'Cloud Server', sub: 'Compute node', x: 905, y: 100, zone: 'compute',
    responsibility: 'Physical or virtual machines in a data centre that provide the CPU, memory and network for workspaces.',
    production: 'VMs at a cloud provider with an African region, auto-scaled.', prototype: 'Not used — nothing runs on a server.' },
  { id: 'workspace', label: 'Isolated Linux Workspace', short: 'Linux Workspace', sub: 'Per-user desktop', x: 905, y: 250, zone: 'compute',
    responsibility: 'A private Linux desktop (container or micro-VM) for one user, isolated from everyone else.',
    production: 'Ubuntu + Xfce in a hardened container / Firecracker micro-VM.', prototype: 'The simulated desktop, apps and terminal in your browser.' },
  { id: 'storage', label: 'Persistent Storage', short: 'Storage', sub: 'Persistent volume', x: 905, y: 400, zone: 'data',
    responsibility: 'Keeps each user’s home folder safe and available independently of whether their computer is running.',
    production: 'Encrypted block volumes + object storage backups.', prototype: 'Virtual filesystem saved to localStorage.' },
]

export interface ArchEdge {
  a: NodeId
  b: NodeId
  /** Optional custom path from a→b (and its reverse). */
  d?: string
  dRev?: string
}

export const EDGES: ArchEdge[] = [
  { a: 'user', b: 'webapp' },
  { a: 'webapp', b: 'auth' },
  { a: 'webapp', b: 'api' },
  { a: 'api', b: 'auth' },
  { a: 'api', b: 'orchestrator' },
  { a: 'api', b: 'billing' },
  { a: 'orchestrator', b: 'scheduler' },
  { a: 'scheduler', b: 'server' },
  { a: 'server', b: 'workspace' },
  { a: 'orchestrator', b: 'workspace' },
  { a: 'workspace', b: 'storage' },
  { a: 'workspace', b: 'monitoring' },
  { a: 'orchestrator', b: 'monitoring' },
  { a: 'monitoring', b: 'billing' },
  { a: 'user', b: 'delivery' },
  { a: 'webapp', b: 'delivery' },
  {
    a: 'delivery',
    b: 'workspace',
    d: 'M 290 429 C 290 530, 1010 530, 1010 300 C 1010 270, 995 250, 980 250',
    dRev: 'M 980 250 C 995 250, 1010 270, 1010 300 C 1010 530, 290 530, 290 429',
  },
]

export const nodeById = (id: NodeId) => NODES.find((n) => n.id === id)!

export function edgeKey(a: NodeId, b: NodeId) {
  return [a, b].sort().join('~')
}

export function edgePath(from: NodeId, to: NodeId): string {
  const e = EDGES.find((x) => (x.a === from && x.b === to) || (x.a === to && x.b === from))
  if (e?.d) return e.a === from ? e.d : e.dRev!
  const f = nodeById(from)
  const t = nodeById(to)
  return `M ${f.x} ${f.y} L ${t.x} ${t.y}`
}

export interface Metrics {
  clusterVcpu: number
  clusterRamGb: number
  vcpuUsedOthers: number
  ramUsedOthers: number
  vcpu: number
  ramGb: number
  storageMb: number
  sessionSimSec: number
  cost: number
  rate: number
  wallet: number
  billing: boolean
  connection: 'none' | 'connected' | 'lost'
  workspaceState: 'not created' | 'provisioning' | 'running' | 'stopping' | 'stopped' | 'rejected'
}

export interface Step {
  from?: NodeId
  to?: NodeId
  active: NodeId[]
  status?: Partial<Record<NodeId, NodeStatus>>
  log: string
  level?: 'info' | 'ok' | 'warn' | 'error'
  metrics?: Partial<Metrics> | ((m: Metrics) => Partial<Metrics>)
  ms?: number
}

export interface Scenario {
  id: string
  title: string
  summary: string
  initial: () => { metrics: Partial<Metrics>; status: Partial<Record<NodeId, NodeStatus>> }
  steps: Step[]
  outcome: string
}

const RUNNING_STATUS: Partial<Record<NodeId, NodeStatus>> = {
  user: 'ok', webapp: 'ok', auth: 'ok', api: 'ok', orchestrator: 'ok', scheduler: 'ok', server: 'ok', workspace: 'ok', delivery: 'ok', storage: 'ok', monitoring: 'ok', billing: 'ok',
}
const runningMetrics = (extra: Partial<Metrics> = {}): Partial<Metrics> => ({
  vcpu: 2, ramGb: 4, storageMb: 148, sessionSimSec: 47 * 60, cost: 9.4, wallet: 90.6, billing: true, connection: 'connected', workspaceState: 'running', ...extra,
})

export const SCENARIOS: Scenario[] = [
  {
    id: 'launch',
    title: 'Launch computer',
    summary: 'Follow a launch request from the phone all the way to a running Linux desktop.',
    initial: () => ({ metrics: {}, status: {} }),
    outcome: 'Workspace running. CPU and RAM are reserved, the stream is connected and metering has started.',
    steps: [
      { active: ['user'], status: { user: 'active' }, log: 'User taps “Launch My Computer” (Standard: 2 vCPU · 4 GB).' },
      { from: 'user', to: 'webapp', active: ['webapp'], status: { webapp: 'active', user: 'ok' }, log: 'Web app sends the launch request with the user’s session.' },
      { from: 'webapp', to: 'auth', active: ['auth'], status: { auth: 'active' }, log: 'Authentication verifies the session and issues a short-lived workspace token.' },
      { from: 'auth', to: 'webapp', active: ['webapp'], status: { auth: 'ok' }, log: 'Token issued ✓', level: 'ok' },
      { from: 'webapp', to: 'api', active: ['api'], status: { api: 'active', webapp: 'ok' }, log: 'POST /api/workspaces { plan: "standard" }' },
      { from: 'api', to: 'billing', active: ['billing'], status: { billing: 'active' }, log: 'Wallet check: balance 100.00 cr covers ≥ 1 hour at 12 cr/h.' },
      { from: 'billing', to: 'api', active: ['api'], status: { billing: 'ok' }, log: 'Wallet OK ✓', level: 'ok' },
      { from: 'api', to: 'orchestrator', active: ['orchestrator'], status: { orchestrator: 'active', api: 'ok' }, log: 'Orchestrator creates workspace ws_7f3a (state: provisioning).', metrics: { workspaceState: 'provisioning' } },
      { from: 'orchestrator', to: 'scheduler', active: ['scheduler'], status: { scheduler: 'active' }, log: 'Capacity check: need 2 vCPU + 4 GB RAM.' },
      { from: 'scheduler', to: 'server', active: ['server'], status: { server: 'active' }, log: 'Node af-east-1-node-03 has room. Resources reserved.', level: 'ok', metrics: { vcpu: 2, ramGb: 4 } },
      { from: 'server', to: 'workspace', active: ['workspace'], status: { server: 'ok', scheduler: 'ok', workspace: 'active' }, log: 'Isolated Linux workspace container is created on the node.' },
      { from: 'workspace', to: 'storage', active: ['storage'], status: { storage: 'active' }, log: 'Mount persistent volume → /home/amani (148 MB).', metrics: { storageMb: 148 } },
      { from: 'storage', to: 'workspace', active: ['workspace'], status: { storage: 'ok' }, log: 'Volume attached ✓', level: 'ok' },
      { active: ['workspace'], status: { workspace: 'ok' }, log: 'Linux desktop boots (Xfce session started).', level: 'ok', metrics: { workspaceState: 'running' } },
      { from: 'workspace', to: 'delivery', active: ['delivery'], status: { delivery: 'active' }, log: 'Stream gateway starts encoding the desktop.' },
      { from: 'delivery', to: 'user', active: ['user'], status: { delivery: 'ok', user: 'ok' }, log: 'Browser connection established — desktop visible on the phone.', level: 'ok', metrics: { connection: 'connected' } },
      { from: 'orchestrator', to: 'monitoring', active: ['monitoring'], status: { monitoring: 'active', orchestrator: 'ok' }, log: 'Usage metering starts for ws_7f3a.' },
      { from: 'monitoring', to: 'billing', active: ['billing'], status: { monitoring: 'ok', billing: 'ok' }, log: 'Billing clock started: 12 cr/hour, metered per second.', level: 'ok', metrics: { billing: true } },
    ],
  },
  {
    id: 'save',
    title: 'Save a document',
    summary: 'Watch a document travel from the editor into persistent storage.',
    initial: () => ({ metrics: runningMetrics(), status: { ...RUNNING_STATUS } }),
    outcome: 'Document stored on the persistent volume. It survives shutdown and is visible from the dashboard.',
    steps: [
      { active: ['user'], status: { user: 'active' }, log: 'User presses Save on “Client proposal.doc”.' },
      { from: 'user', to: 'delivery', active: ['delivery'], status: { delivery: 'active' }, log: 'Tap/keyboard event sent over the desktop stream.' },
      { from: 'delivery', to: 'workspace', active: ['workspace'], status: { workspace: 'active', delivery: 'ok' }, log: 'Documents app writes /home/amani/Documents/Client proposal.doc inside the workspace.' },
      { from: 'workspace', to: 'storage', active: ['storage'], status: { storage: 'active' }, log: 'Block write to persistent volume (24 KB).', metrics: (m) => ({ storageMb: m.storageMb + 0.02 }) },
      { active: ['storage'], status: { storage: 'ok' }, log: 'Persistent storage confirms: checksum verified, replicated ×3.', level: 'ok' },
      { from: 'storage', to: 'workspace', active: ['workspace'], status: { workspace: 'ok' }, log: 'Write acknowledged ✓', level: 'ok' },
      { from: 'workspace', to: 'delivery', active: ['delivery'], log: 'Editor shows “Saved”.' },
      { from: 'delivery', to: 'user', active: ['user'], status: { user: 'ok' }, log: 'User sees the save confirmation. File is safe even if the phone dies.', level: 'ok' },
    ],
  },
  {
    id: 'disconnect',
    title: 'Internet disconnection',
    summary: 'The phone loses signal. The cloud computer doesn’t care.',
    initial: () => ({ metrics: runningMetrics(), status: { ...RUNNING_STATUS } }),
    outcome: 'Desktop resumed exactly where it was. The workspace never stopped.',
    steps: [
      { active: ['user'], status: { user: 'offline' }, log: 'Phone enters a tunnel — mobile data drops.', level: 'warn', metrics: { connection: 'lost' } },
      { active: ['delivery'], status: { delivery: 'warn' }, log: 'Gateway misses stream heartbeats → client marked “disconnected”.', level: 'warn' },
      { active: ['workspace'], status: { workspace: 'ok' }, log: 'Workspace keeps running. Open apps and unsaved work stay in memory.', level: 'ok' },
      { from: 'workspace', to: 'monitoring', active: ['monitoring'], status: { monitoring: 'active' }, log: 'Idle policy timer starts (auto-stop if no client for 60 min).' },
      { active: ['billing'], log: 'Session status still visible on other devices; usage continues to be metered.', ms: 1400 },
      { active: ['user'], status: { user: 'active', monitoring: 'ok' }, log: 'Signal returns after 40 seconds.' },
      { from: 'user', to: 'webapp', active: ['webapp'], status: { webapp: 'active' }, log: 'Web app reconnects with the saved session.' },
      { from: 'webapp', to: 'auth', active: ['auth'], status: { auth: 'active' }, log: 'Token still valid ✓', level: 'ok' },
      { from: 'webapp', to: 'delivery', active: ['delivery'], status: { auth: 'ok', webapp: 'ok', delivery: 'active' }, log: 'Stream gateway re-attaches the client to ws_7f3a.' },
      { from: 'delivery', to: 'user', active: ['user'], status: { delivery: 'ok', user: 'ok' }, log: 'Desktop resumes — same windows, same cursor position.', level: 'ok', metrics: { connection: 'connected' } },
    ],
  },
  {
    id: 'stop',
    title: 'Stop computer',
    summary: 'A clean shutdown: resources released, billing stopped, files kept.',
    initial: () => ({ metrics: runningMetrics({ sessionSimSec: 84 * 60, cost: 16.8, wallet: 83.2 }), status: { ...RUNNING_STATUS } }),
    outcome: 'Compute released, billing stopped after confirmed shutdown, files still available.',
    steps: [
      { active: ['user'], status: { user: 'active' }, log: 'User taps Stop and confirms.' },
      { from: 'user', to: 'webapp', active: ['webapp'], status: { webapp: 'active', user: 'ok' }, log: 'Stop request sent.' },
      { from: 'webapp', to: 'api', active: ['api'], status: { api: 'active', webapp: 'ok' }, log: 'DELETE /api/workspaces/ws_7f3a/session' },
      { from: 'api', to: 'orchestrator', active: ['orchestrator'], status: { orchestrator: 'active', api: 'ok' }, log: 'Orchestrator begins graceful shutdown (state: stopping).', metrics: { workspaceState: 'stopping' } },
      { from: 'orchestrator', to: 'workspace', active: ['workspace'], status: { workspace: 'warn' }, log: 'Workspace flushes open files and closes apps.' },
      { from: 'workspace', to: 'storage', active: ['storage'], status: { storage: 'active' }, log: 'Final sync to persistent volume ✓', level: 'ok' },
      { from: 'workspace', to: 'delivery', active: ['delivery'], status: { delivery: 'idle', storage: 'ok' }, log: 'Desktop stream closed.', metrics: { connection: 'none' } },
      { from: 'workspace', to: 'server', active: ['server'], status: { workspace: 'idle', server: 'active' }, log: 'Container stopped. 2 vCPU + 4 GB RAM released.', metrics: { vcpu: 0, ramGb: 0, workspaceState: 'stopped' } },
      { from: 'server', to: 'scheduler', active: ['scheduler'], status: { server: 'ok', scheduler: 'active' }, log: 'Capacity returned to the pool.', level: 'ok' },
      { from: 'orchestrator', to: 'monitoring', active: ['monitoring'], status: { scheduler: 'ok', orchestrator: 'ok', monitoring: 'active' }, log: 'Shutdown confirmed. Metering stopped at the confirmation timestamp.' },
      { from: 'monitoring', to: 'billing', active: ['billing'], status: { monitoring: 'ok', billing: 'active' }, log: 'Billing stopped. Final charge for this session recorded in the ledger.', level: 'ok', metrics: { billing: false } },
      { active: ['storage'], status: { billing: 'ok', storage: 'ok' }, log: 'Persistent files remain available — volume detached, not deleted.', level: 'ok' },
    ],
  },
  {
    id: 'wallet',
    title: 'Insufficient wallet',
    summary: 'Credit runs low, the user is warned, and the computer stops safely at zero.',
    initial: () => ({ metrics: runningMetrics({ wallet: 4.2, cost: 22.1, sessionSimSec: 110 * 60 }), status: { ...RUNNING_STATUS } }),
    outcome: 'Computer stopped exactly when credit ran out. No negative balance, files saved.',
    steps: [
      { from: 'monitoring', to: 'billing', active: ['billing'], status: { billing: 'active' }, log: 'Usage event: +1 minute on ws_7f3a.' },
      { active: ['billing'], status: { billing: 'warn' }, log: 'Balance 4.20 cr < 1 hour of runtime → LOW BALANCE.', level: 'warn' },
      { from: 'billing', to: 'api', active: ['api'], log: 'Low-balance event published.' },
      { from: 'api', to: 'webapp', active: ['webapp'], log: 'Notification pushed to the user’s devices.' },
      { from: 'webapp', to: 'user', active: ['user'], status: { user: 'warn' }, log: '“About 20 minutes left. Top up or save your work.”', level: 'warn' },
      { active: ['billing'], log: 'Spending limit check: session limit not set; wallet floor is 0.00 cr.', ms: 1400 },
      { active: ['billing'], status: { billing: 'error' }, log: 'Balance reaches 0.00 cr.', level: 'error', metrics: { wallet: 0 } },
      { from: 'billing', to: 'api', active: ['api'], status: { api: 'active' }, log: 'Auto-stop requested: CREDIT_EXHAUSTED.' },
      { from: 'api', to: 'orchestrator', active: ['orchestrator'], status: { orchestrator: 'active', api: 'ok' }, log: 'Orchestrator shuts the workspace down.', metrics: { workspaceState: 'stopping' } },
      { from: 'orchestrator', to: 'workspace', active: ['workspace'], status: { workspace: 'warn' }, log: 'Open files flushed to storage before stopping.' },
      { from: 'workspace', to: 'storage', active: ['storage'], log: 'Files saved ✓', level: 'ok' },
      { from: 'workspace', to: 'server', active: ['server'], status: { workspace: 'idle', delivery: 'idle' }, log: 'Resources released.', metrics: { vcpu: 0, ramGb: 0, workspaceState: 'stopped', connection: 'none', billing: false } },
      { from: 'monitoring', to: 'billing', active: ['billing'], status: { orchestrator: 'ok', billing: 'ok' }, log: 'Final usage calculation: 2h 01m → 24.20 cr. Charge capped at available balance; no debt.', level: 'ok' },
      { from: 'api', to: 'webapp', active: ['webapp', 'user'], status: { user: 'ok' }, log: 'User told: “Your computer stopped because credit ran out. Your files are safe.”', level: 'info' },
    ],
  },
  {
    id: 'capacity',
    title: 'Server capacity problem',
    summary: 'No server has room. The launch is queued and then rejected — honestly.',
    initial: () => ({ metrics: { vcpuUsedOthers: 16, ramUsedOthers: 32 }, status: { server: 'warn' } }),
    outcome: 'No workspace was created and no credit was charged. The user got a clear, honest message.',
    steps: [
      { active: ['user'], status: { user: 'active' }, log: 'User taps “Launch My Computer” (Pro: 4 vCPU · 8 GB).' },
      { from: 'user', to: 'webapp', active: ['webapp'], status: { user: 'ok', webapp: 'active' }, log: 'Launch request sent.' },
      { from: 'webapp', to: 'api', active: ['api'], status: { webapp: 'ok', api: 'active' }, log: 'POST /api/workspaces { plan: "pro" }' },
      { from: 'api', to: 'orchestrator', active: ['orchestrator'], status: { api: 'ok', orchestrator: 'active' }, log: 'Workspace request received.' },
      { from: 'orchestrator', to: 'scheduler', active: ['scheduler'], status: { scheduler: 'active' }, log: 'Capacity check: need 4 vCPU + 8 GB RAM.' },
      { from: 'scheduler', to: 'server', active: ['server'], status: { server: 'error' }, log: 'All nodes full: 0 vCPU free (16/16 in use).', level: 'error' },
      { from: 'server', to: 'scheduler', active: ['scheduler'], status: { scheduler: 'error' }, log: 'No placement possible.', level: 'error' },
      { from: 'scheduler', to: 'orchestrator', active: ['orchestrator'], status: { orchestrator: 'warn' }, log: 'Request queued (position 3) while autoscaler adds capacity…', level: 'warn' },
      { active: ['orchestrator'], log: 'Queue timeout after 60 s — launch rejected. Workspace was never created.', level: 'error', metrics: { workspaceState: 'rejected' }, ms: 1600 },
      { from: 'orchestrator', to: 'api', active: ['api'], status: { api: 'warn' }, log: '503 CAPACITY_UNAVAILABLE' },
      { from: 'api', to: 'billing', active: ['billing'], status: { billing: 'ok' }, log: 'No charge — billing never started.', level: 'ok' },
      { from: 'api', to: 'webapp', active: ['webapp'], status: { webapp: 'ok' }, log: 'Friendly error prepared.' },
      { from: 'webapp', to: 'user', active: ['user'], status: { user: 'warn' }, log: '“Our servers are busy right now. Try a smaller computer or again in a few minutes — you were not charged.”', level: 'warn' },
    ],
  },
]

export function baseMetrics(): Metrics {
  return {
    clusterVcpu: 16,
    clusterRamGb: 32,
    vcpuUsedOthers: 9,
    ramUsedOthers: 18,
    vcpu: 0,
    ramGb: 0,
    storageMb: 0,
    sessionSimSec: 0,
    cost: 0,
    rate: 12,
    wallet: 100,
    billing: false,
    connection: 'none',
    workspaceState: 'not created',
  }
}
