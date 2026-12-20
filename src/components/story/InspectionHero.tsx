import { useEffect, useRef, type ReactNode } from 'react'
import gsap from 'gsap'

import './story.css'
import { COARSE_POINTER_QUERY, REDUCED_MOTION_QUERY } from '../../hooks/useMediaQuery'

/**
 * Глава 1 „Огледът“: тъмен hero, в който фенерче (курсорът, а на телефон — автоматичен лъч)
 * осветява заглавието и „намира“ три дискретни 2D силуета. След огледа светлината в стаята
 * се увеличава, така че текстовете и снимката остават напълно четими.
 * Съдържанието (текстове, бутони, снимка) идва отвън като children и не се променя.
 */

type Silhouette = { kind: 'roach' | 'mouse' | 'ant'; className: string }

const SILHOUETTES: Silhouette[] = [
  { kind: 'roach', className: 'story-pest--roach' },
  { kind: 'ant', className: 'story-pest--ant' },
  { kind: 'mouse', className: 'story-pest--mouse' },
]

function PestShape({ kind }: { kind: Silhouette['kind'] }) {
  if (kind === 'roach') {
    return (
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <g className="story-pest__legs">
          <path d="M40 48 26 40 18 44M40 58 22 58 14 66M42 68 30 80 28 92" />
          <path d="M60 48 74 40 82 44M60 58 78 58 86 66M58 68 70 80 72 92" />
          <path d="M45 20C38 10 30 6 20 4M55 20C62 10 70 6 80 4" />
        </g>
        <ellipse cx="50" cy="26" rx="9" ry="7" />
        <ellipse cx="50" cy="58" rx="15" ry="26" />
      </svg>
    )
  }
  if (kind === 'ant') {
    return (
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <g className="story-pest__legs">
          <path d="M46 50 30 40 22 30M46 54 28 56 18 60M47 58 34 72 30 84" />
          <path d="M54 50 70 40 78 30M54 54 72 56 82 60M53 58 66 72 70 84" />
          <path d="M47 18 40 8M53 18 60 8" />
        </g>
        <circle cx="50" cy="22" r="7" />
        <ellipse cx="50" cy="45" rx="6" ry="9" />
        <ellipse cx="50" cy="72" rx="10" ry="14" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 120 80" aria-hidden="true">
      <path className="story-pest__legs" d="M20 58C10 62 6 70 12 76S30 78 34 74" />
      <ellipse cx="56" cy="50" rx="30" ry="20" />
      <circle cx="86" cy="40" r="12" />
      <circle cx="82" cy="26" r="8" />
      <path d="M96 38 108 44 96 48Z" />
    </svg>
  )
}

const VEIL_DARK = 0.97
const VEIL_LIT = 0.32

type InspectionHeroProps = {
  children: ReactNode
  /** Класове на секцията (по подразбиране началният hero). */
  className?: string
  /** Силуети на вредители — само на началната страница. */
  pests?: boolean
  /** Предпазител: след колко ms стаята светва независимо от всичко. */
  litAfterMs?: number
  /** id на заглавието, което описва секцията (aria-labelledby). */
  labelledBy?: string
}

export function InspectionHero({ children, className = 'home-hero', pests: withPests = true, litAfterMs = 9000, labelledBy }: InspectionHeroProps) {
  const rootRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    if (window.matchMedia(REDUCED_MOTION_QUERY).matches) {
      // Статична картина: без воал, силуетите са отбелязани, всичко се вижда веднага.
      root.classList.add('is-lit', 'is-static')
      root.querySelectorAll('.story-pest, .story-mark').forEach((node) => node.classList.add('is-found'))
      return
    }

    const coarse = window.matchMedia(COARSE_POINTER_QUERY).matches
    const pests = Array.from(root.querySelectorAll<HTMLElement>('.story-pest'))
    const marks = Array.from(root.querySelectorAll<HTMLElement>('.story-mark'))
    const title = root.querySelector<HTMLElement>('h1')
    const beam = { x: 0, y: 0, r: coarse ? 150 : 230, veil: VEIL_DARK }

    const relCenter = (el: Element) => {
      const box = root.getBoundingClientRect()
      const r = el.getBoundingClientRect()
      return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2 }
    }

    const start = title ? relCenter(title) : { x: root.clientWidth * 0.3, y: root.clientHeight * 0.4 }
    beam.x = start.x - (coarse ? 60 : 160)
    beam.y = start.y

    const paint = () => {
      root.style.setProperty('--bx', `${beam.x.toFixed(1)}px`)
      root.style.setProperty('--by', `${beam.y.toFixed(1)}px`)
      root.style.setProperty('--br', `${beam.r.toFixed(1)}px`)
      root.style.setProperty('--veil', beam.veil.toFixed(3))
      // „Намиране“: силуетът се отбелязва, когато центърът на лъча мине близо до него.
      pests.forEach((pest, i) => {
        if (pest.classList.contains('is-found')) return
        const c = relCenter(pest)
        if (Math.hypot(c.x - beam.x, c.y - beam.y) < beam.r * 0.45) {
          pest.classList.add('is-found')
          marks[i]?.classList.add('is-found')
        }
      })
    }

    root.classList.add('is-armed')
    paint()
    gsap.ticker.add(paint)

    const moveX = gsap.quickTo(beam, 'x', { duration: 0.45, ease: 'power3.out' })
    const moveY = gsap.quickTo(beam, 'y', { duration: 0.45, ease: 'power3.out' })

    let lit = false
    const lightUp = () => {
      if (lit) return
      lit = true
      root.classList.add('is-lit')
      if (coarse) {
        // На телефон лъчът се връща върху заглавието и стаята светва почти напълно.
        const home = title ? relCenter(title) : { x: beam.x, y: beam.y }
        gsap.to(beam, { x: home.x, y: home.y, veil: 0.12, r: beam.r * 2.2, duration: 1.4, ease: 'power2.out' })
        return
      }
      gsap.to(beam, { veil: VEIL_LIT, r: beam.r * 1.25, duration: 1.4, ease: 'power2.out' })
    }

    // Автоматичен оглед: през заглавието и после през всеки силует (на телефон или ако мишката не помръдне).
    const sweep = gsap.timeline({ paused: true, onComplete: lightUp })
    const sweepPoints = () => {
      const points = []
      if (title) {
        const box = root.getBoundingClientRect()
        const t = title.getBoundingClientRect()
        points.push({ x: t.left - box.left + t.width * 0.15, y: t.top - box.top + t.height * 0.3 })
        points.push({ x: t.left - box.left + t.width * 0.85, y: t.top - box.top + t.height * 0.7 })
      }
      return [...points, ...pests.map(relCenter)]
    }
    const buildSweep = () => {
      sweep.clear()
      sweepPoints().forEach((p, i) => {
        sweep.to(beam, { x: p.x, y: p.y, duration: i === 0 ? 0.9 : 0.85, ease: 'sine.inOut' })
        if (i >= 2) sweep.to({}, { duration: 0.25 })
      })
    }

    const timers: number[] = []
    let userDriven = false

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      if (!userDriven) {
        userDriven = true
        sweep.pause()
        timers.push(window.setTimeout(lightUp, Math.min(4200, litAfterMs)))
      }
      const box = root.getBoundingClientRect()
      moveX(event.clientX - box.left)
      moveY(event.clientY - box.top)
      if (!lit && pests.length > 0 && pests.every((p) => p.classList.contains('is-found'))) lightUp()
    }

    const onScroll = () => {
      if (window.scrollY > 40) lightUp()
    }

    if (coarse) {
      timers.push(
        window.setTimeout(() => {
          buildSweep()
          sweep.play()
        }, 500),
      )
    } else {
      root.addEventListener('pointermove', onPointerMove)
      timers.push(
        window.setTimeout(() => {
          if (userDriven) return
          buildSweep()
          sweep.play()
        }, 1600),
      )
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    // Предпазител: след litAfterMs стаята се осветява независимо от всичко.
    timers.push(window.setTimeout(lightUp, litAfterMs))

    return () => {
      timers.forEach((id) => window.clearTimeout(id))
      sweep.kill()
      gsap.killTweensOf(beam)
      gsap.ticker.remove(paint)
      root.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('scroll', onScroll)
      root.classList.remove('is-armed', 'is-lit')
      ;[...pests, ...marks].forEach((node) => node.classList.remove('is-found'))
    }
  }, [litAfterMs])

  const silhouettes = withPests ? SILHOUETTES : []

  return (
    <section className={`${className} story-inspect`} ref={rootRef} data-topbar="dark" aria-labelledby={labelledBy}>
      <div className="story-inspect__pests" aria-hidden="true">
        {silhouettes.map((pest) => (
          <span key={pest.kind} className={`story-pest ${pest.className}`}>
            <PestShape kind={pest.kind} />
          </span>
        ))}
      </div>
      {children}
      <div className="story-inspect__veil" aria-hidden="true" />
      <div className="story-inspect__marks" aria-hidden="true">
        {silhouettes.map((pest) => (
          <span key={pest.kind} className={`story-mark ${pest.className}`}>
            <svg viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="44" pathLength={1} />
              <path d="M50 0v12M50 88v12M0 50h12M88 50h12" />
            </svg>
          </span>
        ))}
      </div>
    </section>
  )
}
