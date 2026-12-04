import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

const REVEAL_SELECTOR = [
  '.section-head',
  '.search-head',
  '.value-card',
  '.category-card',
  '.property-card',
  '.builder-card',
  '.deal-card',
  '.locality-card',
  '.how-it-works',
  '.hiw-steps li',
  '.comm-card',
  '.comm-feed-card',
  '.comm-post-card',
  '.comm-auth-card',
  '.auth-card',
  '.post-card',
  '.listing-card',
  '.filters',
  '.empty-state',
  '.faq-item',
  '.hero-stats > div',
  '.site-footer .footer-grid > div',
  '[class*="infoCard"]',
  '[class*="blogCard"]',
  '[class*="guideCard"]',
  '[class*="careerCard"]',
  '[class*="sectionCard"]',
  '.trust-item',
  '.locality-card',
  '.builder-card-v',
  '.yt-spotlight-wrap',
  '.auth-card',
  '.compare-table-wrap',
  '[data-reveal]',
].join(', ')

export function useScrollReveal() {
  const { pathname, search } = useLocation()

  useEffect(() => {
    const progressEl = document.getElementById('zen-scroll-progress')
    const updateProgress = () => {
      if (!progressEl) return
      const doc = document.documentElement
      const max = doc.scrollHeight - window.innerHeight
      const pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0
      progressEl.style.width = `${pct}%`
    }
    updateProgress()
    window.addEventListener('scroll', updateProgress, { passive: true })

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reducedMotion) {
      return () => window.removeEventListener('scroll', updateProgress)
    }

    const observed = new WeakSet<Element>()

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
            io.unobserve(entry.target)
          }
        }
      },
      { threshold: 0.05, rootMargin: '0px 0px -20px 0px' },
    )

    const scan = () => {
      const nodes = document.querySelectorAll<HTMLElement>(REVEAL_SELECTOR)
      const parentCounts = new WeakMap<Element, number>()

      nodes.forEach((el) => {
        if (observed.has(el)) return
        observed.add(el)

        const parent = el.parentElement
        const idx = parent ? (parentCounts.get(parent) ?? 0) : 0
        if (parent) parentCounts.set(parent, idx + 1)

        // Stagger siblings one-by-one (0ms, 80ms, 160ms, ... up to 400ms)
        const delayMs = (idx % 6) * 80
        el.style.setProperty('--reveal-delay', `${delayMs}ms`)
        el.classList.add('zen-reveal')
        // Optional variant: data-reveal="scale" | "clip" | "left" | "right" | "fade"
        const variant = el.dataset.reveal
        if (variant) el.classList.add(`reveal-${variant}`)

        const rect = el.getBoundingClientRect()
        if (rect.top < window.innerHeight * 0.96 && rect.bottom > 0) {
          requestAnimationFrame(() => el.classList.add('is-visible'))
        } else {
          io.observe(el)
        }
      })
    }

    scan()
    const raf = requestAnimationFrame(scan)

    let timer: number | undefined
    const mo = new MutationObserver(() => {
      if (timer) window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        scan()
        updateProgress()
      }, 40)
    })
    mo.observe(document.body, { childList: true, subtree: true })

    return () => {
      window.removeEventListener('scroll', updateProgress)
      cancelAnimationFrame(raf)
      if (timer) window.clearTimeout(timer)
      mo.disconnect()
      io.disconnect()
    }
  }, [pathname, search])
}
