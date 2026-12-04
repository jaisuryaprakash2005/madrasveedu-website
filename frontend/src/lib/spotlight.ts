/**
 * Pointer-follow "spotlight" for premium surfaces.
 * Any element with `data-spotlight` gets `--mx` / `--my` CSS variables (pointer position in px),
 * which the stylesheet uses for a soft radial glow. One passive listener for the whole app;
 * skipped on touch devices and when the user prefers reduced motion.
 */
export function initSpotlight() {
  if (typeof window === 'undefined') return
  const fine = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (!fine || reduced) return

  let frame = 0
  let last: PointerEvent | null = null
  const apply = () => {
    frame = 0
    if (!last) return
    const el = (last.target as Element | null)?.closest?.('[data-spotlight]') as HTMLElement | null
    if (!el) return
    const r = el.getBoundingClientRect()
    el.style.setProperty('--mx', `${last.clientX - r.left}px`)
    el.style.setProperty('--my', `${last.clientY - r.top}px`)
  }
  window.addEventListener(
    'pointermove',
    (e) => {
      last = e
      if (!frame) frame = requestAnimationFrame(apply)
    },
    { passive: true },
  )
}
