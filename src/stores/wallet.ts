/**
 * Demo wallet. All values are DEMO CREDITS — no real money.
 * Pricing maths lives in lib/billing.ts so it can be swapped for a real
 * billing engine; this store only keeps the ledger.
 */
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { loadJSON, saveJSON, uid, isObject } from '@/lib/storage'
import { STARTING_CREDITS, round2 } from '@/lib/billing'

export type TxType = 'grant' | 'usage' | 'topup' | 'adjust'
export interface Transaction {
  id: string
  at: number
  type: TxType
  /** Positive = credit added, negative = credit spent */
  amount: number
  note: string
  sessionId?: string
}

interface WalletData {
  balance: number
  transactions: Transaction[]
  spendingLimit: number | null
}

function isWallet(v: unknown): v is WalletData {
  return isObject(v) && typeof v.balance === 'number' && Number.isFinite(v.balance) && Array.isArray(v.transactions)
}

export const MAX_DEMO_TOPUP = 100

export const useWallet = defineStore('wallet', () => {
  const ownerId = ref<string | null>(null)
  const balance = ref(0)
  const transactions = ref<Transaction[]>([])
  const spendingLimit = ref<number | null>(null)

  function fresh(): WalletData {
    return {
      balance: STARTING_CREDITS,
      spendingLimit: null,
      transactions: [{ id: uid('tx_'), at: Date.now(), type: 'grant', amount: STARTING_CREDITS, note: 'Welcome demo credit' }],
    }
  }

  function apply(d: WalletData) {
    balance.value = round2(Math.max(0, d.balance))
    transactions.value = d.transactions
    spendingLimit.value = typeof d.spendingLimit === 'number' && d.spendingLimit > 0 ? d.spendingLimit : null
  }

  function load(userId: string) {
    ownerId.value = userId
    const stored = loadJSON<WalletData | null>(`wallet:${userId}`, null, (v): v is WalletData => isWallet(v))
    apply(stored ?? fresh())
    if (!stored) persist()
  }

  function persist() {
    if (!ownerId.value) return
    saveJSON(`wallet:${ownerId.value}`, {
      balance: balance.value,
      transactions: transactions.value.slice(0, 200),
      spendingLimit: spendingLimit.value,
    })
  }

  function addTx(type: TxType, amount: number, note: string, sessionId?: string) {
    transactions.value.unshift({ id: uid('tx_'), at: Date.now(), type, amount: round2(amount), note, sessionId })
  }

  /** Live deduction during a running session. Never goes below zero. */
  function deduct(amount: number) {
    if (!(amount > 0)) return
    balance.value = Math.max(0, balance.value - amount)
    persist()
  }

  /** Called when a session ends — records a single usage line in the ledger. */
  function recordUsage(sessionId: string, cost: number, note: string) {
    balance.value = round2(balance.value)
    addTx('usage', -cost, note, sessionId)
    persist()
  }

  function topUp(amount: number) {
    if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_DEMO_TOPUP) throw new Error(`Demo top-ups must be between 1 and ${MAX_DEMO_TOPUP} credits.`)
    balance.value = round2(balance.value + amount)
    addTx('topup', amount, 'Demo top-up (no payment taken)')
    persist()
  }

  /** Demo control: drop the balance so judges can watch the low-balance flow. */
  function setDemoBalance(amount: number) {
    const target = round2(Math.max(0, amount))
    const diff = round2(target - balance.value)
    balance.value = target
    addTx('adjust', diff, 'Demo control: balance adjusted')
    persist()
  }

  function setSpendingLimit(limit: number | null) {
    if (limit !== null && (!Number.isFinite(limit) || limit <= 0 || limit > 10000)) throw new Error('Enter a limit between 1 and 10,000 credits, or turn the limit off.')
    spendingLimit.value = limit === null ? null : round2(limit)
    persist()
  }

  function reset() {
    apply(fresh())
    persist()
  }

  const totalSpent = computed(() =>
    round2(-transactions.value.filter((t) => t.type === 'usage').reduce((a, t) => a + t.amount, 0)),
  )

  return { balance, transactions, spendingLimit, totalSpent, load, deduct, recordUsage, topUp, setDemoBalance, setSpendingLimit, reset }
})
