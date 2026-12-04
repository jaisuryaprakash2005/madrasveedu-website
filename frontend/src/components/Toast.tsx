import { createStore } from '../lib/store'

interface ToastItem {
  id: number
  text: string
  tone: 'info' | 'error'
}

const toastStore = createStore<ToastItem[]>([])
let nextId = 1

/** Shows a short, non-blocking message at the bottom of the screen. */
export function toast(text: string, tone: ToastItem['tone'] = 'info') {
  const id = nextId++
  toastStore.set((list) => [...list.slice(-2), { id, text, tone }])
  window.setTimeout(() => toastStore.set((list) => list.filter((t) => t.id !== id)), 3200)
}

export default function ToastHost() {
  const items = toastStore.use()
  return (
    <div className="mv-toasts" role="status" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={`mv-toast ${t.tone === 'error' ? 'is-error' : ''}`}>
          {t.text}
        </div>
      ))}
    </div>
  )
}
