import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

import './story.css'
import { REDUCED_MOTION_QUERY, useMediaQuery } from '../../hooks/useMediaQuery'
import { ShieldPicture } from './ShieldPicture'

gsap.registerPlugin(ScrollTrigger)

const ShieldScene3D = lazy(() => import('./ShieldScene3D'))

/**
 * Глава 2 „Щитът“: при скрол светлината събира мъгла от частици в 3D щита от логото,
 * който се разделя на три части — по една за всяка услуга. Текстовете на услугите идват
 * отвън (mainServices в HomePage) и се показват дословно.
 */

type Service = { title: string; text: string }

type ShieldChapterProps = {
  heading: ReactNode
  services: Service[]
  icons: ReactNode[]
}

const COMPACT_QUERY = '(max-width: 760px)'
const PIECE_NAMES = ['left', 'right', 'bottom'] as const

function canUseWebGL() {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'))
  } catch {
    return false
  }
}

export function ShieldChapter({ heading, services, icons }: ShieldChapterProps) {
  const reducedMotion = useMediaQuery(REDUCED_MOTION_QUERY)
  const compact = useMediaQuery(COMPACT_QUERY)
  const [webgl] = useState(() => typeof document !== 'undefined' && canUseWebGL())
  const [near, setNear] = useState(false)
  const [active, setActive] = useState(false)
  const sectionRef = useRef<HTMLElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const progressRef = useRef(0)

  // 3D кодът се зарежда, когато главата наближи екрана; сцената се рисува само докато е видима.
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
      { rootMargin: '800px 0px' },
    )
    const activeObserver = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), { rootMargin: '100px 0px' })
    nearObserver.observe(node)
    activeObserver.observe(node)
    return () => {
      nearObserver.disconnect()
      activeObserver.disconnect()
    }
  }, [])

  // Скролът движи историята: progress 0..1 по дължината на „пистата“.
  useEffect(() => {
    const section = sectionRef.current
    const track = trackRef.current
    if (!section || !track) return

    const apply = (p: number) => {
      progressRef.current = p
      section.style.setProperty('--p', p.toFixed(4))
      section.dataset.split = p > 0.74 ? 'true' : 'false'
    }

    if (reducedMotion) {
      apply(1)
      return
    }

    apply(0)
    const trigger = ScrollTrigger.create({
      trigger: track,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => apply(self.progress),
    })
    return () => trigger.kill()
  }, [reducedMotion, compact])

  const showSplit = reducedMotion

  const cards = (
    <div className="story-shield__cards">
      {services.map((service, index) => (
        <Link
          key={service.title}
          to="/uslugi"
          className={`story-shield__card story-shield__card--${PIECE_NAMES[index]}`}
          style={{ '--i': index } as CSSProperties}
        >
          <span className="story-shield__card-top">
            <span className="home-service-card__icon">{icons[index]}</span>
            <span className="story-shield__card-mark" aria-hidden="true">
              0{index + 1}
            </span>
          </span>
          <h3>{service.title}</h3>
          <p>{service.text}</p>
          <span className="story-shield__card-arrow" aria-hidden="true">
            →
          </span>
        </Link>
      ))}
    </div>
  )

  return (
    <section
      ref={sectionRef}
      data-topbar="dark"
      className={`story-shield${reducedMotion ? ' is-static' : ''}${compact ? ' is-compact' : ''}`}
    >
      <div ref={trackRef} className="story-shield__track">
        <div className="story-shield__stage">
          <div className="section-heading story-shield__heading">{heading}</div>
          <div className="story-shield__canvas">
            <span className="story-shield__glow" aria-hidden="true" />
            {near && webgl ? (
              <Suspense fallback={<ShieldPicture spread={showSplit ? 1 : 0} />}>
                <ShieldScene3D progressRef={progressRef} reducedMotion={reducedMotion} compact={compact} active={active} />
              </Suspense>
            ) : (
              <ShieldPicture spread={showSplit || !webgl ? 1 : 0} />
            )}
          </div>
          {!compact && cards}
        </div>
      </div>
      {compact && cards}
    </section>
  )
}
