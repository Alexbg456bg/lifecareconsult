import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

import '../../styles/map3d.css'
import './story.css'
import { REDUCED_MOTION_QUERY, useMediaQuery } from '../../hooks/useMediaQuery'

gsap.registerPlugin(ScrollTrigger)

const MapStage3D = lazy(() => import('./MapStage3D'))

/**
 * Глава 5 „Финалът“: при скрол 3D картата на Северна България (Antigravity) се издига,
 * Плевен става червен и щитът от глава 2 каца върху него.
 * Текстът (copy) идва отвън и се показва дословно.
 */
export function MapChapter({ copy, caption }: { copy: ReactNode; caption: ReactNode }) {
  const reducedMotion = useMediaQuery(REDUCED_MOTION_QUERY)
  const [near, setNear] = useState(false)
  const [active, setActive] = useState(false)
  const sectionRef = useRef<HTMLElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const progressRef = useRef(0)

  useEffect(() => {
    const node = sectionRef.current
    if (!node) return
    const nearObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true)
          nearObserver.disconnect()
        }
      },
      { rootMargin: '900px 0px' },
    )
    const activeObserver = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), { rootMargin: '100px 0px' })
    nearObserver.observe(node)
    activeObserver.observe(node)
    return () => {
      nearObserver.disconnect()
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
          <figure className="story-map__figure">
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
