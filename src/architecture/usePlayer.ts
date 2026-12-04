import { computed, onBeforeUnmount, reactive, ref } from 'vue'
import { NODES, SCENARIOS, baseMetrics, type Metrics, type NodeId, type NodeStatus, type Scenario } from './model'

export interface LogEntry {
  id: number
  t: number
  text: string
  level: 'info' | 'ok' | 'warn' | 'error'
}

const STEP_MS = 1100

/** Plays a scenario step by step: highlights nodes, animates packets, updates metrics. */
export function usePlayer() {
  const scenario = ref<Scenario>(SCENARIOS[0])
  const stepIndex = ref(-1)
  const playing = ref(false)
  const speed = ref(1)
  const status = reactive<Record<NodeId, NodeStatus>>(Object.fromEntries(NODES.map((n) => [n.id, 'idle'])) as Record<NodeId, NodeStatus>)
  const active = ref<NodeId[]>([])
  const packet = ref<{ from: NodeId; to: NodeId; key: number } | null>(null)
  const metrics = reactive<Metrics>(baseMetrics())
  const log = ref<LogEntry[]>([])
  const elapsed = ref(0)
  let logSeq = 0
  let timer: ReturnType<typeof setTimeout> | null = null
  let ticker: ReturnType<typeof setInterval> | null = null

  const finished = computed(() => stepIndex.value >= scenario.value.steps.length - 1)

  function clearTimer() {
    if (timer) clearTimeout(timer)
    timer = null
  }

  function reset(next?: Scenario) {
    clearTimer()
    playing.value = false
    if (next) scenario.value = next
    stepIndex.value = -1
    active.value = []
    packet.value = null
    elapsed.value = 0
    NODES.forEach((n) => (status[n.id] = 'idle'))
    Object.assign(metrics, baseMetrics())
    const init = scenario.value.initial()
    Object.assign(metrics, init.metrics)
    Object.entries(init.status).forEach(([k, v]) => (status[k as NodeId] = v as NodeStatus))
    log.value = [{ id: ++logSeq, t: 0, text: `Scenario ready: ${scenario.value.title}. Press Play or Step.`, level: 'info' }]
  }

  function applyStep(i: number) {
    const s = scenario.value.steps[i]
    if (!s) return
    stepIndex.value = i
    active.value = s.active
    packet.value = s.from && s.to ? { from: s.from, to: s.to, key: Date.now() + i } : null
    if (s.status) Object.entries(s.status).forEach(([k, v]) => (status[k as NodeId] = v as NodeStatus))
    s.active.forEach((id) => {
      if (!s.status || !(id in s.status)) {
        if (status[id] === 'idle' || status[id] === 'ok') status[id] = 'active'
      }
    })
    // Previously-active nodes that weren't given an explicit status settle back to ok.
    NODES.forEach((n) => {
      if (status[n.id] === 'active' && !s.active.includes(n.id)) status[n.id] = 'ok'
    })
    if (s.metrics) Object.assign(metrics, typeof s.metrics === 'function' ? s.metrics(metrics) : s.metrics)
    log.value.unshift({ id: ++logSeq, t: elapsed.value, text: s.log, level: s.level ?? 'info' })
    if (log.value.length > 60) log.value.pop()
    if (i === scenario.value.steps.length - 1) {
      log.value.unshift({ id: ++logSeq, t: elapsed.value, text: `Outcome: ${scenario.value.outcome}`, level: 'ok' })
      setTimeout(() => (active.value = []), 900 / speed.value)
    }
  }

  function step() {
    if (finished.value) return
    applyStep(stepIndex.value + 1)
  }

  function schedule() {
    clearTimer()
    if (!playing.value) return
    if (finished.value) {
      playing.value = false
      return
    }
    const nextStep = scenario.value.steps[stepIndex.value + 1]
    const delay = stepIndex.value === -1 ? 250 : (nextStep?.ms ?? STEP_MS) / speed.value
    timer = setTimeout(() => {
      step()
      schedule()
    }, delay)
  }

  function play() {
    if (finished.value) reset()
    playing.value = true
    schedule()
  }
  function pause() {
    playing.value = false
    clearTimer()
  }
  function setSpeed(s: number) {
    speed.value = s
    if (playing.value) schedule()
  }

  // Live metrics: when billing is on, session time and cost tick upward (1 real s = 1 simulated min).
  ticker = setInterval(() => {
    // Live while playing, and keep ticking after a scenario ends with billing still on.
    if (!playing.value && !(finished.value && metrics.billing)) return
    elapsed.value += 0.25 * speed.value
    if (metrics.billing) {
      const simSec = 15 * speed.value
      metrics.sessionSimSec += simSec
      const delta = (simSec / 3600) * metrics.rate
      const charge = Math.min(delta, metrics.wallet)
      metrics.cost += charge
      metrics.wallet = Math.max(0, metrics.wallet - charge)
    }
  }, 250)

  onBeforeUnmount(() => {
    clearTimer()
    if (ticker) clearInterval(ticker)
  })

  reset()

  return { scenario, stepIndex, playing, speed, status, active, packet, metrics, log, finished, reset, step, play, pause, setSpeed }
}
