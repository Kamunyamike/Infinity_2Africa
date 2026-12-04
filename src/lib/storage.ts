/**
 * Safe local persistence.
 *
 * Every read is wrapped in try/catch and validated, so corrupted or
 * unavailable storage (private mode, quota, disabled cookies) degrades to
 * defaults instead of crashing the app. Keys are namespaced.
 */
const PREFIX = 'clouddesk:'

function backend(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null
    return window.localStorage
  } catch {
    return null
  }
}

export function loadJSON<T>(key: string, fallback: T, validate?: (v: unknown) => v is T): T {
  const store = backend()
  if (!store) return fallback
  try {
    const raw = store.getItem(PREFIX + key)
    if (raw == null) return fallback
    const parsed: unknown = JSON.parse(raw)
    if (validate && !validate(parsed)) return fallback
    return parsed as T
  } catch {
    return fallback
  }
}

export function saveJSON(key: string, value: unknown): boolean {
  const store = backend()
  if (!store) return false
  try {
    store.setItem(PREFIX + key, JSON.stringify(value))
    return true
  } catch {
    // Most likely QuotaExceededError. The UI reports save failures.
    return false
  }
}

export function removeKey(key: string): void {
  try {
    backend()?.removeItem(PREFIX + key)
  } catch {
    /* ignore */
  }
}

/** Remove every CloudDesk key (used by "Reset all demo data"). */
export function clearAll(): void {
  const store = backend()
  if (!store) return
  try {
    const keys: string[] = []
    for (let i = 0; i < store.length; i++) {
      const k = store.key(i)
      if (k && k.startsWith(PREFIX)) keys.push(k)
    }
    keys.forEach((k) => store.removeItem(k))
  } catch {
    /* ignore */
  }
}

export function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

export function uid(prefix = ''): string {
  const rnd =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 14)
  return prefix + rnd
}
