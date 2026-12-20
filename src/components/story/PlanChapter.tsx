import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

import { SiteProtectionBlueprint, type BlueprintService } from '../ddd/SiteProtectionBlueprint'
import './story.css'
import { REDUCED_MOTION_QUERY, useMediaQuery } from '../../hooks/useMediaQuery'

gsap.registerPlugin(ScrollTrigger)

/**
 * Глава 3 „Чертежът“: схемата на обекта (SiteProtectionBlueprint на Antigravity) се завърта
 * от план отгоре към изометричен изглед, а при скрол се сменят трите услуги
 * (Дезинфекция → Дезинсекция → Дератизация). Етикетите на зоните „застават“ изправени.
 *
 * Схемата е управлявана отвън (activeIndex / onActiveIndexChange); завъртането е само с CSS
 * (story.css), а изправянето на етикетите и кутиите — чрез --blueprint-upright.
 * На телефон и при „намалено движение“ главата не се закача: само завъртане / статичен изглед.
 */

const COMPACT_QUERY = '(max-width: 760px)'
/** Граници на фазите по скрола: под 0.42 — услуга 1, под 0.7 — услуга 2, иначе — услуга 3. */
const PHASES = [0.42, 0.7]

export function PlanChapter({ services }: { services: BlueprintService[] }) {
  const [activeIndex, setActiveIndex] = useState(0)
  const reducedMotion = useMediaQuery(REDUCED_MOTION_QUERY)
  const compact = useMediaQuery(COMPACT_QUERY)
  const sectionRef = useRef<HTMLElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const section = sectionRef.current
    const track = trackRef.current
    if (!section || !track) return

    const setTilt = (t: number) => section.style.setProperty('--tilt', t.toFixed(4))

    if (reducedMotion) {
      setTilt(1)
      return
    }

    if (compact) {
      setTilt(0)
      const trigger = ScrollTrigger.create({
        trigger: section,
        start: 'top 85%',
        end: 'center 55%',
        // На телефон наклонът е по-мек, за да не се застъпват етикетите на тесния план.
        onUpdate: (self) => setTilt(self.progress * 0.7),
      })
      return () => trigger.kill()
    }

    // Услугата се сменя само когато скролът премине границата на фаза — ръчният избор остава до следващата.
    let phase = -1
    const selectPhase = (next: number) => {
      if (next === phase) return
      phase = next
      setActiveIndex(next)
    }

    setTilt(0)
    const trigger = ScrollTrigger.create({
      trigger: track,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        const p = self.progress
        setTilt(Math.min(1, p / 0.22))
        section.style.setProperty('--plan-p', p.toFixed(4))
        selectPhase(p < PHASES[0] ? 0 : p < PHASES[1] ? 1 : 2)
      },
    })
    return () => trigger.kill()
  }, [reducedMotion, compact])

  const pinned = !reducedMotion && !compact

  return (
    <section ref={sectionRef} className={`story-plan${pinned ? ' is-pinned' : ''}`}>
      <div ref={trackRef} className="story-plan__track">
        <div className="story-plan__stage">
          <SiteProtectionBlueprint services={services} activeIndex={activeIndex} onActiveIndexChange={setActiveIndex} />
          {pinned && (
            <div className="story-plan__progress" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
