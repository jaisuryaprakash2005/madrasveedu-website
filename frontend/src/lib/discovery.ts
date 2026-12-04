import { api } from './api'
import { createStore } from './store'
import type { Property } from './types'

/* ── Shortlist (server-backed: /api/shortlist) ───────────────────────────── */

export const shortlistStore = createStore<number[]>([])
let loadedFor: number | null = null

/** Loads the signed-in user's shortlisted ids once per login. */
export async function loadShortlist(userId: number | null) {
  if (userId === null) {
    loadedFor = null
    shortlistStore.set([])
    return
  }
  if (loadedFor === userId) return
  loadedFor = userId
  try {
    const r = await api<{ items: Property[] }>('/shortlist')
    shortlistStore.set(r.items.map((p) => p.id))
  } catch {
    loadedFor = null
  }
}

/** Optimistically toggles a shortlist entry; rolls back if the API call fails. */
export async function toggleShortlist(id: number): Promise<boolean> {
  const was = shortlistStore.get().includes(id)
  shortlistStore.set((ids) => (was ? ids.filter((x) => x !== id) : [...ids, id]))
  try {
    await api(`/shortlist/${id}`, { method: was ? 'DELETE' : 'POST' })
    return !was
  } catch (err) {
    shortlistStore.set((ids) => (was ? [...ids, id] : ids.filter((x) => x !== id)))
    throw err
  }
}

/* ── Compare (client-side list of up to 3 property ids) ──────────────────── */

export const COMPARE_MAX = 3
export const compareStore = createStore<number[]>([], 'mv_compare')

export function toggleCompare(id: number): 'added' | 'removed' | 'full' {
  const ids = compareStore.get()
  if (ids.includes(id)) {
    compareStore.set(ids.filter((x) => x !== id))
    return 'removed'
  }
  if (ids.length >= COMPARE_MAX) return 'full'
  compareStore.set([...ids, id])
  return 'added'
}

/* ── Recently viewed (client-side snapshots, newest first) ───────────────── */

const RECENT_MAX = 12
export const recentStore = createStore<Property[]>([], 'mv_recently_viewed')

export function recordView(p: Property) {
  if (p.status !== 'approved' || p.isOwner) return
  // Never keep the owner's phone number in local storage.
  const snapshot: Property = { ...p, contactPhone: null, isOwner: undefined, isShortlisted: undefined }
  recentStore.set((list) => [snapshot, ...list.filter((x) => x.id !== p.id)].slice(0, RECENT_MAX))
}

export function clearRecentlyViewed() {
  recentStore.set([])
}
