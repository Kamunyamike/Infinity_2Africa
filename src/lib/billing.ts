/**
 * Billing engine (simulation).
 *
 * Pure functions only — no storage, no timers — so this module can later be
 * replaced by calls to a real metering/billing service without touching UI.
 * All amounts are DEMO CREDITS. No real money is involved anywhere.
 */

export interface WorkspacePlan {
  id: 'lite' | 'standard' | 'pro'
  name: string
  vcpu: number
  ramGb: number
  storageGb: number
  /** Demo credits per simulated hour */
  hourlyRate: number
  bestFor: string
}

function envNumber(value: string | undefined, fallback: number, min: number, max: number): number {
  const n = Number(value)
  if (!Number.isFinite(n) || n < min || n > max) return fallback
  return n
}

const env = (typeof import.meta !== 'undefined' && import.meta.env) || ({} as ImportMetaEnv)

export const STARTING_CREDITS = envNumber(env.VITE_DEMO_STARTING_CREDITS, 100, 1, 100000)
/** Simulated seconds that pass per real second. Lets judges see billing in minutes. */
export const TIME_MULTIPLIER = envNumber(env.VITE_DEMO_TIME_MULTIPLIER, 30, 1, 3600)
const STANDARD_RATE = envNumber(env.VITE_DEMO_HOURLY_RATE, 12, 0.1, 10000)

export const PLANS: WorkspacePlan[] = [
  { id: 'lite', name: 'Lite', vcpu: 1, ramGb: 2, storageGb: 10, hourlyRate: round2(STANDARD_RATE / 2), bestFor: 'Email, documents, browsing' },
  { id: 'standard', name: 'Standard', vcpu: 2, ramGb: 4, storageGb: 20, hourlyRate: round2(STANDARD_RATE), bestFor: 'Remote work, spreadsheets, learning to code' },
  { id: 'pro', name: 'Pro', vcpu: 4, ramGb: 8, storageGb: 40, hourlyRate: round2(STANDARD_RATE * 2), bestFor: 'Development, data work, heavier apps' },
]

export function getPlan(id: string | undefined | null): WorkspacePlan {
  return PLANS.find((p) => p.id === id) ?? PLANS[1]
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

const HOUR_MS = 3_600_000

/** Simulated milliseconds that elapse for a real duration. */
export function toSimulatedMs(realMs: number, multiplier = TIME_MULTIPLIER): number {
  return Math.max(0, realMs) * multiplier
}

/** Cost (unrounded) for a simulated duration at an hourly rate. */
export function chargeFor(simulatedMs: number, hourlyRate: number): number {
  if (simulatedMs <= 0 || hourlyRate <= 0) return 0
  return (simulatedMs / HOUR_MS) * hourlyRate
}

/** Simulated ms of runtime the balance can still pay for. */
export function remainingRuntimeMs(balance: number, hourlyRate: number): number {
  if (hourlyRate <= 0) return Infinity
  return Math.max(0, (balance / hourlyRate) * HOUR_MS)
}

export type BalanceLevel = 'healthy' | 'low' | 'critical' | 'empty'

/**
 * Low = less than 1 simulated hour left (or < 20% of starting credit),
 * critical = less than 15 simulated minutes, empty = nothing left.
 */
export function balanceLevel(balance: number, hourlyRate: number, starting = STARTING_CREDITS): BalanceLevel {
  if (balance <= 0.004) return 'empty'
  const runtime = remainingRuntimeMs(balance, hourlyRate)
  if (runtime < HOUR_MS / 4) return 'critical'
  if (runtime < HOUR_MS || balance < starting * 0.2) return 'low'
  return 'healthy'
}

export interface ChargeDecision {
  charge: number
  stop: boolean
  reason?: 'credit-exhausted' | 'spending-limit'
}

/**
 * Decide how much to charge for the next billing tick and whether the
 * workspace must be stopped. Never charges more than the remaining balance
 * or beyond the session spending limit.
 */
export function decideCharge(opts: {
  balance: number
  sessionCost: number
  tickCost: number
  spendingLimit?: number | null
}): ChargeDecision {
  const { balance, sessionCost, tickCost, spendingLimit } = opts
  let charge = Math.max(0, tickCost)
  let stop = false
  let reason: ChargeDecision['reason']

  if (spendingLimit != null && spendingLimit > 0) {
    const allowed = Math.max(0, spendingLimit - sessionCost)
    if (charge >= allowed) {
      charge = allowed
      stop = true
      reason = 'spending-limit'
    }
  }
  if (charge >= balance) {
    charge = Math.max(0, balance)
    stop = true
    reason = 'credit-exhausted'
  }
  return { charge, stop, reason }
}

export function formatCredits(n: number): string {
  return `${round2(n).toFixed(2)} cr`
}

/** h:mm:ss for durations. */
export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

/** "2h 05m" style for longer simulated durations. */
export function formatHoursMinutes(ms: number): string {
  if (!Number.isFinite(ms)) return '∞'
  const totalMin = Math.floor(ms / 60000)
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`
}
