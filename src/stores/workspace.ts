/**
 * Workspace lifecycle (SIMULATED INFRASTRUCTURE).
 *
 *   stopped → provisioning → running → stopping → stopped
 *                  ↘ error
 *
 * No real VM or container is created. Timers stand in for the orchestrator,
 * and billing ticks use lib/billing.ts. The connection to the desktop is
 * tracked separately so a dropped connection does not stop the computer.
 */
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { loadJSON, saveJSON, uid, isObject } from '@/lib/storage'
import {
  TIME_MULTIPLIER,
  balanceLevel,
  chargeFor,
  decideCharge,
  formatCredits,
  formatHoursMinutes,
  getPlan,
  remainingRuntimeMs,
  round2,
  toSimulatedMs,
  type WorkspacePlan,
} from '@/lib/billing'
import { useWallet } from './wallet'
import { useToasts } from './toasts'
import { useWindows } from './windows'

export type WorkspaceStatus = 'stopped' | 'provisioning' | 'running' | 'stopping' | 'error'
export type ConnectionState = 'connected' | 'disconnected' | 'reconnecting'
export type EndReason = 'user' | 'credit-exhausted' | 'spending-limit' | 'idle-timeout'

export interface SessionRecord {
  id: string
  planId: WorkspacePlan['id']
  startedAt: number
  endedAt: number
  simDurationMs: number
  cost: number
  endReason: EndReason
}

export const PROVISIONING_STAGES = [
  { key: 'auth', label: 'Verifying your session', detail: 'Authentication service issues a short-lived workspace token' },
  { key: 'capacity', label: 'Checking cloud capacity', detail: 'Scheduler looks for a server with free CPU and memory' },
  { key: 'allocate', label: 'Allocating resources', detail: 'Reserving vCPU and RAM for your computer' },
  { key: 'storage', label: 'Mounting your files', detail: 'Attaching your persistent storage volume' },
  { key: 'boot', label: 'Starting Linux desktop', detail: 'Booting an isolated Linux workspace' },
  { key: 'stream', label: 'Connecting your screen', detail: 'Opening a secure desktop stream to this browser' },
] as const

const STAGE_MS = 750
const SHUTDOWN_MS = 1600
const TICK_MS = 1000
/** Simulated idle policy: if no browser is connected for this long (real time), the computer auto-stops. */
export const IDLE_TIMEOUT_REAL_MS = 2 * 60_000

interface Persisted {
  status: WorkspaceStatus
  planId: WorkspacePlan['id']
  sessionId: string | null
  startedAt: number | null
  lastTickAt: number | null
  simElapsedMs: number
  sessionCost: number
  sessions: SessionRecord[]
  faults: { capacity: boolean }
}

function isPersisted(v: unknown): v is Persisted {
  return isObject(v) && typeof v.status === 'string' && Array.isArray(v.sessions)
}

const endReasonText: Record<EndReason, string> = {
  user: 'Stopped by you',
  'credit-exhausted': 'Auto-stopped: demo credit ran out',
  'spending-limit': 'Auto-stopped: session spending limit reached',
  'idle-timeout': 'Auto-stopped: no connection (idle policy)',
}
export function describeEndReason(r: EndReason) {
  return endReasonText[r]
}

export const useWorkspace = defineStore('workspace', () => {
  const ownerId = ref<string | null>(null)
  const status = ref<WorkspaceStatus>('stopped')
  const connection = ref<ConnectionState>('connected')
  const planId = ref<WorkspacePlan['id']>('standard')
  const stageIndex = ref(0)
  const errorMessage = ref<string | null>(null)
  const sessionId = ref<string | null>(null)
  const startedAt = ref<number | null>(null)
  const lastTickAt = ref<number | null>(null)
  const simElapsedMs = ref(0)
  const sessionCost = ref(0)
  const sessions = ref<SessionRecord[]>([])
  const faults = ref({ capacity: false })
  const lowWarned = ref(false)
  /** Bumps every tick so the UI can re-render clocks. */
  const now = ref(Date.now())

  let tickTimer: ReturnType<typeof setInterval> | null = null
  const timeouts: ReturnType<typeof setTimeout>[] = []

  const plan = computed(() => getPlan(planId.value))
  const progress = computed(() =>
    status.value === 'provisioning' ? Math.round((stageIndex.value / PROVISIONING_STAGES.length) * 100) : status.value === 'running' ? 100 : 0,
  )
  const isOn = computed(() => status.value === 'running' || status.value === 'stopping')

  function later(fn: () => void, ms: number) {
    timeouts.push(setTimeout(fn, ms))
  }
  function clearTimers() {
    timeouts.splice(0).forEach(clearTimeout)
    if (tickTimer) clearInterval(tickTimer)
    tickTimer = null
  }

  function persist() {
    if (!ownerId.value) return
    const data: Persisted = {
      status: status.value,
      planId: planId.value,
      sessionId: sessionId.value,
      startedAt: startedAt.value,
      lastTickAt: lastTickAt.value,
      simElapsedMs: simElapsedMs.value,
      sessionCost: sessionCost.value,
      sessions: sessions.value.slice(0, 50),
      faults: faults.value,
    }
    saveJSON(`workspace:${ownerId.value}`, data)
  }

  function resetSession() {
    sessionId.value = null
    startedAt.value = null
    lastTickAt.value = null
    simElapsedMs.value = 0
    sessionCost.value = 0
    lowWarned.value = false
    stageIndex.value = 0
  }

  /** Load the user's workspace and resume any session that was running. */
  function load(userId: string) {
    clearTimers()
    ownerId.value = userId
    const d = loadJSON<Persisted | null>(`workspace:${userId}`, null, (v): v is Persisted => isPersisted(v))
    resetSession()
    status.value = 'stopped'
    connection.value = 'connected'
    errorMessage.value = null
    sessions.value = d?.sessions ?? []
    planId.value = getPlan(d?.planId).id
    faults.value = { capacity: !!d?.faults?.capacity }
    if (d && (d.status === 'running' || d.status === 'stopping') && d.sessionId && d.lastTickAt && d.startedAt) {
      sessionId.value = d.sessionId
      startedAt.value = d.startedAt
      lastTickAt.value = d.lastTickAt
      simElapsedMs.value = d.simElapsedMs
      sessionCost.value = d.sessionCost
      status.value = 'running'
      if (d.status === 'stopping') {
        finalize('user')
        return
      }
      const away = Date.now() - d.lastTickAt
      if (away > IDLE_TIMEOUT_REAL_MS) {
        // Charge only up to the idle cut-off, then stop.
        tick(d.lastTickAt + IDLE_TIMEOUT_REAL_MS)
        if (status.value === 'running') finalize('idle-timeout')
        useToasts().push('info', 'Your computer was auto-stopped', 'No device was connected, so the simulated idle policy shut it down. Your files are safe.', 8000)
        return
      }
      // Workspace kept running while the browser was away → reconnect.
      connection.value = 'reconnecting'
      later(() => (connection.value = 'connected'), 1400)
      startTicking()
      tick()
    }
    persist()
  }

  function unload() {
    clearTimers()
    ownerId.value = null
    status.value = 'stopped'
    resetSession()
  }

  function setPlan(id: WorkspacePlan['id']) {
    if (status.value !== 'stopped' && status.value !== 'error') return
    planId.value = getPlan(id).id
    persist()
  }

  function setCapacityFault(on: boolean) {
    faults.value.capacity = on
    persist()
  }

  /** Returns a reason string if a launch is not allowed. */
  function launchBlocker(): string | null {
    const wallet = useWallet()
    if (status.value === 'running' || status.value === 'provisioning') return 'Your computer is already on.'
    if (status.value === 'stopping') return 'Your computer is still shutting down.'
    if (balanceLevel(wallet.balance, plan.value.hourlyRate) === 'empty') return 'Your demo wallet is empty. Add demo credits to launch.'
    return null
  }

  function launch(): boolean {
    const blocker = launchBlocker()
    if (blocker) {
      useToasts().push('warning', 'Cannot launch', blocker)
      return false
    }
    clearTimers()
    resetSession()
    errorMessage.value = null
    connection.value = 'connected'
    status.value = 'provisioning'
    useWindows().closeAll()
    const runStage = (i: number) => {
      stageIndex.value = i
      if (i === 1 && faults.value.capacity) {
        later(() => {
          status.value = 'error'
          errorMessage.value =
            'No server in the region has enough free capacity for a ' + plan.value.name + ' computer right now. Your launch was not started and you were not charged.'
          persist()
        }, STAGE_MS * 1.5)
        return
      }
      if (i >= PROVISIONING_STAGES.length) {
        sessionId.value = uid('s_')
        startedAt.value = Date.now()
        lastTickAt.value = Date.now()
        status.value = 'running'
        startTicking()
        persist()
        return
      }
      later(() => runStage(i + 1), STAGE_MS)
    }
    runStage(0)
    persist()
    return true
  }

  function startTicking() {
    if (tickTimer) clearInterval(tickTimer)
    tickTimer = setInterval(() => tick(), TICK_MS)
  }

  /** Bill the time since the last tick. Stops the computer if credit or limit run out. */
  function tick(at = Date.now()) {
    now.value = Date.now()
    if (status.value !== 'running' && status.value !== 'stopping') return
    if (lastTickAt.value == null) return
    const realDelta = Math.max(0, at - lastTickAt.value)
    lastTickAt.value = at
    const sim = toSimulatedMs(realDelta, TIME_MULTIPLIER)
    const wallet = useWallet()
    const decision = decideCharge({
      balance: wallet.balance,
      sessionCost: sessionCost.value,
      tickCost: chargeFor(sim, plan.value.hourlyRate),
      spendingLimit: wallet.spendingLimit,
    })
    simElapsedMs.value += sim
    sessionCost.value += decision.charge
    wallet.deduct(decision.charge)
    persist()

    const level = balanceLevel(wallet.balance, plan.value.hourlyRate)
    if (!lowWarned.value && (level === 'low' || level === 'critical') && status.value === 'running') {
      lowWarned.value = true
      useToasts().push(
        'warning',
        'Low demo balance',
        `About ${formatHoursMinutes(remainingRuntimeMs(wallet.balance, plan.value.hourlyRate))} of simulated time left. Your computer will stop automatically when credit runs out.`,
        8000,
      )
    }
    if (decision.stop && status.value === 'running') {
      stop(decision.reason)
    }
  }

  function stop(reason: EndReason = 'user') {
    if (status.value !== 'running') return
    status.value = 'stopping'
    persist()
    if (reason !== 'user') {
      useToasts().push(
        'warning',
        reason === 'credit-exhausted' ? 'Demo credit ran out' : 'Spending limit reached',
        'Your computer is shutting down. Files are saved in persistent storage.',
        8000,
      )
    }
    later(() => finalize(reason), SHUTDOWN_MS)
  }

  /** Shutdown confirmed: final billing, ledger entry, release resources. */
  function finalize(reason: EndReason) {
    // Bill up to the moment the shutdown is confirmed (unless already exhausted).
    if (reason === 'user') tick()
    if (tickTimer) clearInterval(tickTimer)
    tickTimer = null
    const cost = round2(sessionCost.value)
    if (sessionId.value && startedAt.value) {
      const record: SessionRecord = {
        id: sessionId.value,
        planId: planId.value,
        startedAt: startedAt.value,
        endedAt: Date.now(),
        simDurationMs: simElapsedMs.value,
        cost,
        endReason: reason,
      }
      sessions.value.unshift(record)
      useWallet().recordUsage(record.id, cost, `${plan.value.name} computer · ${formatHoursMinutes(record.simDurationMs)} simulated`)
      if (reason === 'user') useToasts().push('success', 'Computer stopped', `Session cost ${formatCredits(cost)}. Billing has stopped and your files are saved.`)
    }
    status.value = 'stopped'
    connection.value = 'connected'
    useWindows().closeAll()
    resetSession()
    persist()
  }

  /** Synchronous shutdown (used on logout) so the session is billed and recorded before data is unmounted. */
  function stopNow() {
    if (status.value !== 'running' && status.value !== 'stopping') return
    timeouts.splice(0).forEach(clearTimeout)
    finalize('user')
  }

  function dismissError() {
    if (status.value === 'error') {
      status.value = 'stopped'
      errorMessage.value = null
      persist()
    }
  }

  /** Simulate the phone losing its internet connection. The computer keeps running. */
  function simulateDisconnect() {
    if (status.value !== 'running') return
    connection.value = 'disconnected'
  }
  function reconnect() {
    if (connection.value !== 'disconnected') return
    connection.value = 'reconnecting'
    later(() => {
      if (connection.value === 'reconnecting') connection.value = 'connected'
    }, 1500)
  }

  const sessionRealMs = computed(() => (startedAt.value ? Math.max(0, now.value - startedAt.value) : 0))
  const totalSimMs = computed(() => sessions.value.reduce((a, s) => a + s.simDurationMs, 0) + simElapsedMs.value)

  return {
    status,
    connection,
    planId,
    plan,
    stageIndex,
    progress,
    errorMessage,
    sessionId,
    startedAt,
    simElapsedMs,
    sessionCost,
    sessions,
    faults,
    isOn,
    now,
    sessionRealMs,
    totalSimMs,
    load,
    unload,
    setPlan,
    setCapacityFault,
    launchBlocker,
    launch,
    tick,
    stop,
    stopNow,
    dismissError,
    simulateDisconnect,
    reconnect,
  }
})
