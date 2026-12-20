import { useEffect } from 'react'

const REVEAL_SELECTOR = '.reveal, .section-reveal, [data-reveal]'

/**
 * Плавно показване на секциите при скрол.
 * Без JavaScript или при „намалено движение“ съдържанието е видимо веднага.
 */
export function useReveal(routeKey: string) {
  useEffect(() => {
    const root = document.documentElement
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const nodes = Array.from(document.querySelectorAll<HTMLElement>(REVEAL_SELECTOR))

    if (reduceMotion || !('IntersectionObserver' in window)) {
      nodes.forEach((node) => node.classList.add('is-visible'))
      return
    }

    root.classList.add('js-reveal')

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
            observer.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
    )

    nodes.forEach((node) => {
      if (!node.classList.contains('is-visible')) {
        observer.observe(node)
      }
    })

    return () => observer.disconnect()
  }, [routeKey])
}
