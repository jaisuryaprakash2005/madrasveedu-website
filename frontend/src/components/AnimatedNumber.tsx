import { useEffect, useRef, useState } from 'react'

/**
 * Counts up to a real value when it scrolls into view. Renders the final value immediately
 * for users who prefer reduced motion. Shows `fallback` while the value is unknown.
 */
export default function AnimatedNumber({ value, fallback = '—', duration = 1100 }: { value: number | null | undefined; fallback?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [shown, setShown] = useState(0)

  useEffect(() => {
    if (value === null || value === undefined) return
    const el = ref.current
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    const run = () => {
      if (reduce) {
        setShown(value)
        return
      }
      const start = performance.now()
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration)
        const eased = 1 - Math.pow(1 - t, 3)
        setShown(Math.round(value * eased))
        if (t < 1) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }
    if (!el || !('IntersectionObserver' in window)) {
      run()
      return () => cancelAnimationFrame(raf)
    }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect()
        run()
      }
    })
    io.observe(el)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [value, duration])

  return (
    <span ref={ref} className="animated-number">
      {value === null || value === undefined ? fallback : shown.toLocaleString('en-IN')}
    </span>
  )
}
