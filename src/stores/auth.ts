/**
 * PROTOTYPE AUTHENTICATION — NOT PRODUCTION SECURITY.
 *
 * Accounts live in this browser's localStorage. Passwords are salted and
 * hashed with SHA-256 so they are never stored in plain text, but anything in
 * localStorage is readable by scripts on this origin and by anyone with
 * access to the device. A real deployment must use a server-side identity
 * provider (e.g. Django + Argon2, or OIDC) with HTTPS-only session cookies.
 */
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { loadJSON, saveJSON, uid, isObject } from '@/lib/storage'
import { validateDisplayName, validateEmail, validatePassword } from '@/lib/validation'

export interface User {
  id: string
  name: string
  email: string
  username: string
  isDemo: boolean
}

interface Account extends Omit<User, 'isDemo'> {
  salt: string
  hash: string
  createdAt: number
}

export const DEMO_USER: User = {
  id: 'demo',
  name: 'Amani (Demo)',
  email: 'demo@clouddesk.africa',
  username: 'demo',
  isDemo: true,
}

function isUser(v: unknown): v is User {
  return isObject(v) && typeof v.id === 'string' && typeof v.name === 'string' && typeof v.username === 'string'
}
function isAccountList(v: unknown): v is Account[] {
  return Array.isArray(v) && v.every((a) => isObject(a) && typeof a.email === 'string' && typeof a.hash === 'string')
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${password}`)
  if (globalThis.crypto?.subtle) {
    const buf = await globalThis.crypto.subtle.digest('SHA-256', data)
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
  }
  // Fallback for insecure (non-HTTPS) contexts. Demo only.
  let h = 0x811c9dc5
  for (const b of data) h = Math.imul(h ^ b, 0x01000193) >>> 0
  return 'fnv' + h.toString(16)
}

export function usernameFromEmail(email: string): string {
  const base = email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 16)
  return base || 'user'
}

export const useAuth = defineStore('auth', () => {
  const user = ref<User | null>(loadJSON<User | null>('session', null, (v): v is User | null => v === null || isUser(v)))
  const isAuthenticated = computed(() => user.value !== null)

  function setUser(u: User | null) {
    user.value = u
    saveJSON('session', u)
  }

  function accounts(): Account[] {
    return loadJSON<Account[]>('accounts', [], isAccountList)
  }

  async function register(name: string, email: string, password: string): Promise<User> {
    for (const r of [validateDisplayName(name), validateEmail(email), validatePassword(password)]) {
      if (!r.ok) throw new Error(r.error)
    }
    const normalized = email.trim().toLowerCase()
    const list = accounts()
    if (list.some((a) => a.email === normalized)) throw new Error('An account with this email already exists on this device.')
    const salt = uid()
    const account: Account = {
      id: uid('u_'),
      name: name.trim(),
      email: normalized,
      username: usernameFromEmail(normalized),
      salt,
      hash: await hashPassword(password, salt),
      createdAt: Date.now(),
    }
    if (!saveJSON('accounts', [...list, account])) throw new Error('Could not save account — browser storage is unavailable.')
    const u: User = { id: account.id, name: account.name, email: account.email, username: account.username, isDemo: false }
    setUser(u)
    return u
  }

  async function login(email: string, password: string): Promise<User> {
    const e = validateEmail(email)
    if (!e.ok) throw new Error(e.error)
    if (!password) throw new Error('Password is required.')
    const account = accounts().find((a) => a.email === email.trim().toLowerCase())
    // Same message for unknown email and wrong password.
    const invalid = new Error('Email or password is incorrect.')
    if (!account) throw invalid
    if ((await hashPassword(password, account.salt)) !== account.hash) throw invalid
    const u: User = { id: account.id, name: account.name, email: account.email, username: account.username, isDemo: false }
    setUser(u)
    return u
  }

  function loginDemo(): User {
    setUser({ ...DEMO_USER })
    return user.value!
  }

  function updateName(name: string) {
    const r = validateDisplayName(name)
    if (!r.ok) throw new Error(r.error)
    if (!user.value) return
    const updated = { ...user.value, name: name.trim() }
    if (!updated.isDemo) {
      const list = accounts().map((a) => (a.id === updated.id ? { ...a, name: updated.name } : a))
      saveJSON('accounts', list)
    }
    setUser(updated)
  }

  function logout() {
    setUser(null)
  }

  return { user, isAuthenticated, register, login, loginDemo, logout, updateName }
})
