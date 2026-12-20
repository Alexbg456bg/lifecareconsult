import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

import '../../styles/map3d.css'
import './story.css'
import { REDUCED_MOTION_QUERY, useMediaQuery } from '../../hooks/useMediaQuery'
import { useWarmMount } from '../../hooks/useWarmMount'

gsap.registerPlugin(ScrollTrigger)

const loadMapStage = () => import('./MapStage3D')
const MapStage3D = lazy(loadMapStage)

/**
 * Глава 5 „Финалът“: при скрол 3D картата на Северна България (Antigravity) се издига,
 * Плевен става червен и щитът от глава 2 каца върху него.
 * Текстът (copy) идва отвън и се показва дословно.
 */
export function MapChapter({ copy, caption }: { copy: ReactNode; caption: ReactNode }) {
  const reducedMotion = useMediaQuery(REDUCED_MOTION_QUERY)
  const [active, setActive] = useState(false)
  const sectionRef = useRef<HTMLElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const progressRef = useRef(0)
  // 3D кодът се монтира предварително в спокоен момент, за да не „забива“ скролът (виж useWarmMount).
  const near = useWarmMount(sectionRef, { delayMs: 6500, marginPx: 2400 })

  // Кодът на картата се изтегля рано (без да се монтира), за да не чака мрежата при бърз скрол.
  useEffect(() => {
    const timer = window.setTimeout(() => void loadMapStage(), 2500)
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    const node = sectionRef.current
    if (!node) return
    const activeObserver = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), { rootMargin: '100px 0px' })
    activeObserver.observe(node)
    return () => {
      activeObserver.disconnect()
    }
  }, [])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    if (reducedMotion) {
      progressRef.current = 1
      return
    }
    const trigger = ScrollTrigger.create({
      trigger: track,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        progressRef.current = self.progress
      },
    })
    return () => trigger.kill()
  }, [reducedMotion])

  return (
    <section ref={sectionRef} className={`story-map${reducedMotion ? ' is-static' : ''}`} data-topbar="dark">
      <div ref={trackRef} className="story-map__track">
        <div className="story-map__stage">
          <div className="story-map__copy">{copy}</div>
          {/* Описанието за екранни четци от старата 2D карта (изтрития ServiceAreaMap), дословно. */}
          <figure className="story-map__figure" aria-describedby="service-map-desc">
            <p id="service-map-desc" className="visually-hidden">
              Схематична карта на областите в Северна България. Област Плевен е отбелязана в червено като район на работа.
            </p>
            {near ? (
              <Suspense fallback={<div className="map3d" />}>
                <MapStage3D progressRef={progressRef} reducedMotion={reducedMotion} active={active} />
              </Suspense>
            ) : (
              <div className="map3d" />
            )}
            <figcaption>{caption}</figcaption>
          </figure>
        </div>
      </div>
    </section>
  )
}
