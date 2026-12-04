import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useWorkspace } from '@/stores/workspace'
import { useWallet } from '@/stores/wallet'
import { useFiles } from '@/stores/files'
import { useAuth } from '@/stores/auth'
import { mountUser } from '@/stores/session'
import { STARTING_CREDITS, TIME_MULTIPLIER, getPlan } from '@/lib/billing'

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
  vi.useFakeTimers()
})
afterEach(() => vi.useRealTimers())

function demoUser() {
  const u = useAuth().loginDemo()
  mountUser(u)
  return u
}

describe('workspace lifecycle', () => {
  it('goes stopped → provisioning → running → stopping → stopped and bills', () => {
    demoUser()
    const ws = useWorkspace()
    const wallet = useWallet()
    expect(ws.status).toBe('stopped')
    expect(ws.launch()).toBe(true)
    expect(ws.status).toBe('provisioning')
    vi.advanceTimersByTime(4_500) // 6 stages × 750 ms
    expect(ws.status).toBe('running')
    expect(wallet.balance).toBe(STARTING_CREDITS) // provisioning is free

    vi.advanceTimersByTime(10_000) // 10 real seconds
    const expected = (10_000 * TIME_MULTIPLIER / 3_600_000) * getPlan('standard').hourlyRate
    expect(ws.sessionCost).toBeCloseTo(expected, 1)
    expect(wallet.balance).toBeCloseTo(STARTING_CREDITS - expected, 1)

    ws.stop()
    expect(ws.status).toBe('stopping')
    vi.advanceTimersByTime(3000)
    expect(ws.status).toBe('stopped')
    expect(ws.sessions).toHaveLength(1)
    expect(wallet.transactions[0].type).toBe('usage')
    const balanceAfter = wallet.balance
    vi.advanceTimersByTime(60_000)
    expect(wallet.balance).toBe(balanceAfter) // billing stopped
  })

  it('auto-stops when demo credit runs out and never goes negative', () => {
    demoUser()
    const ws = useWorkspace()
    const wallet = useWallet()
    wallet.setDemoBalance(0.5)
    ws.launch()
    vi.advanceTimersByTime(10_000)
    vi.advanceTimersByTime(30_000)
    vi.advanceTimersByTime(5_000)
    expect(ws.status).toBe('stopped')
    expect(wallet.balance).toBe(0)
    expect(ws.sessions[0].endReason).toBe('credit-exhausted')
  })

  it('enforces the session spending limit', () => {
    demoUser()
    const ws = useWorkspace()
    const wallet = useWallet()
    wallet.setSpendingLimit(1)
    ws.launch()
    vi.advanceTimersByTime(30_000)
    vi.advanceTimersByTime(5_000)
    expect(ws.status).toBe('stopped')
    expect(ws.sessions[0].endReason).toBe('spending-limit')
    expect(ws.sessions[0].cost).toBeCloseTo(1, 2)
  })

  it('refuses to launch with an empty wallet', () => {
    demoUser()
    useWallet().setDemoBalance(0)
    expect(useWorkspace().launch()).toBe(false)
    expect(useWorkspace().status).toBe('stopped')
  })

  it('rejects launch on capacity fault without charging', () => {
    demoUser()
    const ws = useWorkspace()
    ws.setCapacityFault(true)
    ws.launch()
    vi.advanceTimersByTime(10_000)
    expect(ws.status).toBe('error')
    expect(ws.errorMessage).toMatch(/not charged/)
    expect(useWallet().balance).toBe(STARTING_CREDITS)
    expect(ws.sessions).toHaveLength(0)
  })

  it('keeps running through a simulated disconnect and reconnects', () => {
    demoUser()
    const ws = useWorkspace()
    ws.launch()
    vi.advanceTimersByTime(10_000)
    ws.simulateDisconnect()
    expect(ws.connection).toBe('disconnected')
    expect(ws.status).toBe('running')
    const cost = ws.sessionCost
    vi.advanceTimersByTime(3000)
    expect(ws.sessionCost).toBeGreaterThan(cost)
    ws.reconnect()
    vi.advanceTimersByTime(2000)
    expect(ws.connection).toBe('connected')
  })

  it('resumes a running session after a page reload', () => {
    demoUser()
    useWorkspace().launch()
    vi.advanceTimersByTime(10_000)
    setActivePinia(createPinia())
    mountUser(useAuth().user!)
    const ws = useWorkspace()
    expect(ws.status).toBe('running')
    expect(ws.connection).toBe('reconnecting')
  })
})

describe('files persist independently of compute', () => {
  it('seeds files and persists writes across reloads', () => {
    demoUser()
    const files = useFiles()
    const docs = files.resolve(files.state!.homeId, 'Documents')!
    const f = files.create(docs, 'Proposal.doc', 'file', '<p>Hello</p>')
    setActivePinia(createPinia())
    mountUser(useAuth().user!)
    expect(useFiles().get(f.id)?.content).toBe('<p>Hello</p>')
    expect(useFiles().recentFiles.length).toBeGreaterThan(1)
  })
})

describe('auth (prototype)', () => {
  it('registers, rejects wrong password and logs in', async () => {
    vi.useRealTimers()
    const auth = useAuth()
    await auth.register('Wanjiru K', 'wanjiru@example.com', 'secret123')
    const stored = localStorage.getItem('clouddesk:accounts')!
    expect(stored).not.toContain('secret123')
    auth.logout()
    await expect(auth.login('wanjiru@example.com', 'wrongpass1')).rejects.toThrow(/incorrect/)
    const u = await auth.login('WANJIRU@example.com', 'secret123')
    expect(u.username).toBe('wanjiru')
    await expect(auth.register('X Y', 'wanjiru@example.com', 'secret123')).rejects.toThrow(/exists/)
  })
})
