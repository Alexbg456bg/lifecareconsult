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
