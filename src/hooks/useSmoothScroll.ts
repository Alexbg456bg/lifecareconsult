import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

import { REDUCED_MOTION_QUERY } from './useMediaQuery'

gsap.registerPlugin(ScrollTrigger)

/**
 * Плавен скрол с Lenis за целия сайт, свързан с GSAP ScrollTrigger (един общ тикер).
 * При „намалено движение“ не се включва — остава обикновеният скрол на браузъра.
 * На тъч устройства Lenis по подразбиране оставя естествения скрол (syncTouch: false).
 * Връща ref към инстанцията (null, ако е изключен).
 */
export function useSmoothScroll() {
  const lenisRef = useRef<Lenis | null>(null)

  // Позициите на скрол-главите се преизчисляват, когато височината на страницата се промени
  // (снимки със „lazy“ зареждане, отложено заредени 3D глави, смяна на страница).
  useEffect(() => {
    let timer = 0
    let lastHeight = document.body.scrollHeight
    const observer = new ResizeObserver(() => {
      if (document.body.scrollHeight === lastHeight) return
      lastHeight = document.body.scrollHeight
      window.clearTimeout(timer)
      timer = window.setTimeout(() => ScrollTrigger.refresh(), 150)
    })
    observer.observe(document.body)
    return () => {
      observer.disconnect()
      window.clearTimeout(timer)
    }
  }, [])

  useEffect(() => {
    if (window.matchMedia(REDUCED_MOTION_QUERY).matches) return

    const lenis = new Lenis({
      duration: 1.1,
      // Котвите (напр. „Към съдържанието“) остават естествени, за да се мести и фокусът.
      anchors: false,
      autoRaf: false,
    })
    lenisRef.current = lenis

    lenis.on('scroll', ScrollTrigger.update)
    const tick = (time: number) => lenis.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(tick)
      gsap.ticker.lagSmoothing(500, 33)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [])

  return lenisRef
}
