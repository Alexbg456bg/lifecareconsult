import { useEffect, useState, type RefObject } from 'react'

/**
 * Кога да се монтира тежка 3D глава (зареждане на кода, строене на геометрията, компилиране на шейдърите).
 *
 * Монтирането отнема един дълъг кадър (~100–140 ms). Ако стане по време на скрол, скролът „забива“.
 * Затова главата се подготвя предварително, в спокоен момент:
 *   - след `delayMs` от зареждането (да не пречи на анимацията на първия екран),
 *   - когато страницата не е скролирана поне `quietMs`,
 *   - и когато браузърът е свободен (requestIdleCallback).
 * Резерва: ако потребителят скролира без пауза, главата се монтира, когато е на `marginPx` от екрана.
 */
export function useWarmMount(
  ref: RefObject<Element | null>,
  { delayMs = 6000, quietMs = 500, marginPx = 1400 }: { delayMs?: number; quietMs?: number; marginPx?: number } = {},
) {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node || ready) return

    let done = false
    let quietTimer = 0
    let idleHandle = 0
    // Safari няма requestIdleCallback — там се ползва кратък таймер.
    const hasIdle = typeof window.requestIdleCallback === 'function'
    const ric = (cb: () => void) => (hasIdle ? window.requestIdleCallback(cb, { timeout: 1500 }) : window.setTimeout(cb, 50))
    const cic = (handle: number) => (hasIdle ? window.cancelIdleCallback(handle) : window.clearTimeout(handle))

    const finish = () => {
      if (done) return
      done = true
      setReady(true)
    }

    // Резерва: близо до екрана — монтира се, каквото и да става.
    const near = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) finish()
      },
      { rootMargin: `${marginPx}px 0px` },
    )
    near.observe(node)

    // Предварително: при спокойна страница и свободен браузър.
    const armQuiet = () => {
      window.clearTimeout(quietTimer)
      cic(idleHandle)
      quietTimer = window.setTimeout(() => {
        idleHandle = ric(finish)
      }, quietMs)
    }
    const startTimer = window.setTimeout(() => {
      window.addEventListener('scroll', armQuiet, { passive: true })
      armQuiet()
    }, delayMs)

    return () => {
      near.disconnect()
      window.clearTimeout(startTimer)
      window.clearTimeout(quietTimer)
      cic(idleHandle)
      window.removeEventListener('scroll', armQuiet)
    }
  }, [ref, ready, delayMs, quietMs, marginPx])

  return ready
}
