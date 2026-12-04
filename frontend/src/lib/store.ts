import { useSyncExternalStore } from 'react'

/**
 * A tiny observable value for state shared across components (shortlist ids, compare list,
 * recently viewed). Optionally persisted to localStorage so it survives reloads.
 */
export function createStore<T>(initial: T, persistKey?: string) {
  let value = initial
  if (persistKey) {
    try {
      const raw = localStorage.getItem(persistKey)
      if (raw) value = JSON.parse(raw) as T
    } catch {
      // storage unavailable or corrupt — fall back to the initial value
    }
  }
  const listeners = new Set<() => void>()

  const get = () => value
  const set = (next: T | ((prev: T) => T)) => {
    value = typeof next === 'function' ? (next as (prev: T) => T)(value) : next
    if (persistKey) {
      try {
        localStorage.setItem(persistKey, JSON.stringify(value))
      } catch {
        // quota / private mode — keep in memory only
      }
    }
    listeners.forEach((l) => l())
  }
  const subscribe = (l: () => void) => {
    listeners.add(l)
    return () => listeners.delete(l)
  }

  // Keep tabs in sync when the persisted value changes in another tab.
  if (persistKey && typeof window !== 'undefined') {
    window.addEventListener('storage', (e) => {
      if (e.key !== persistKey || e.newValue === null) return
      try {
        value = JSON.parse(e.newValue) as T
        listeners.forEach((l) => l())
      } catch {
        // ignore
      }
    })
  }

  return {
    get,
    set,
    subscribe,
    use: () => useSyncExternalStore(subscribe, get, get),
  }
}
