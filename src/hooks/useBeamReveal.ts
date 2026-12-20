import { useEffect, type RefObject } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

import { REDUCED_MOTION_QUERY } from './useMediaQuery'

gsap.registerPlugin(ScrollTrigger)

/**
 * Снимките се „осветяват“ от лъч на фенерче при скрол (продължение на глава 1 по подстраниците).
 * Всеки елемент по `selector` в `rootRef` получава класа .beam-reveal и CSS променлива --beam (0..1).
 * При „намалено движение“ нищо не се променя — снимките са видими веднага.
 */
export function useBeamReveal(rootRef: RefObject<HTMLElement | null>, selector: string) {
  useEffect(() => {
    const root = rootRef.current
    if (!root || window.matchMedia(REDUCED_MOTION_QUERY).matches) return

    const nodes = Array.from(root.querySelectorAll<HTMLElement>(selector))
    const triggers = nodes.map((node, index) => {
      const set = (p: number) => node.style.setProperty('--beam', p.toFixed(3))
      node.classList.add('beam-reveal')
      node.style.setProperty('--beam-x', index % 2 ? '68%' : '32%')
      set(0)
      return ScrollTrigger.create({
        trigger: node,
        start: 'top 92%',
        end: 'top 38%',
        onUpdate: (self) => set(self.progress),
        onRefresh: (self) => set(self.progress),
      })
    })

    return () => {
      triggers.forEach((trigger) => trigger.kill())
      nodes.forEach((node) => {
        node.classList.remove('beam-reveal')
        node.style.removeProperty('--beam')
        node.style.removeProperty('--beam-x')
      })
    }
  }, [rootRef, selector])
}
