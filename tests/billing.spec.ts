import { describe, it, expect } from 'vitest'
import { balanceLevel, chargeFor, decideCharge, formatDuration, getPlan, remainingRuntimeMs, toSimulatedMs, PLANS } from '@/lib/billing'

const HOUR = 3_600_000

describe('billing engine', () => {
  it('charges proportionally to simulated time', () => {
    expect(chargeFor(HOUR, 12)).toBe(12)
    expect(chargeFor(HOUR / 4, 12)).toBe(3)
    expect(chargeFor(0, 12)).toBe(0)
    expect(chargeFor(-5, 12)).toBe(0)
  })
  it('applies the demo time multiplier', () => {
    expect(toSimulatedMs(1000, 30)).toBe(30_000)
    expect(toSimulatedMs(-1, 30)).toBe(0)
  })
  it('computes remaining runtime', () => {
    expect(remainingRuntimeMs(24, 12)).toBe(2 * HOUR)
    expect(remainingRuntimeMs(0, 12)).toBe(0)
  })
  it('classifies balance levels', () => {
    expect(balanceLevel(100, 12, 100)).toBe('healthy')
    expect(balanceLevel(10, 12, 100)).toBe('low')
    expect(balanceLevel(2, 12, 100)).toBe('critical')
    expect(balanceLevel(0, 12, 100)).toBe('empty')
  })
  it('never charges more than the balance and requests a stop', () => {
    const d = decideCharge({ balance: 0.5, sessionCost: 3, tickCost: 2 })
    expect(d).toEqual({ charge: 0.5, stop: true, reason: 'credit-exhausted' })
  })
  it('enforces the session spending limit', () => {
    const d = decideCharge({ balance: 50, sessionCost: 9.5, tickCost: 1, spendingLimit: 10 })
    expect(d.charge).toBeCloseTo(0.5)
    expect(d.stop).toBe(true)
    expect(d.reason).toBe('spending-limit')
  })
  it('charges normally when within limits', () => {
    expect(decideCharge({ balance: 50, sessionCost: 1, tickCost: 0.1, spendingLimit: 10 })).toEqual({ charge: 0.1, stop: false, reason: undefined })
  })
  it('formats durations and resolves plans', () => {
    expect(formatDuration(3_723_000)).toBe('1:02:03')
    expect(getPlan('nope').id).toBe('standard')
    expect(PLANS.map((p) => p.id)).toEqual(['lite', 'standard', 'pro'])
  })
})
