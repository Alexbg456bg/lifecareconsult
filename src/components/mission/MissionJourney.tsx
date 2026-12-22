import { lazy, Suspense, useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react'

import './mission.css'
import { REDUCED_MOTION_QUERY, useMediaQuery } from '../../hooks/useMediaQuery'
import { MissionBoundary } from './MissionBoundary'
import { CHAPTERS, ROUTE } from './missionContent'

const MissionScene = lazy(() => import('./MissionScene'))

/**
 * „Мисията“: 3D светът стои залепен зад секциите, които се скролират нормално.
 * Скролът само избира момента от историята — нищо не го прихваща и не го спира.
 * Без WebGL, при „намалено движение“ или по избор на посетителя всяка секция има статичен кадър.
 */

const COMPACT_QUERY = '(max-width: 760px), (hover: none) and (pointer: coarse)'
const STORE_KEY = 'ddd-mission-motion'

function canUseWebGL() {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return Boolean(gl)
  } catch {
    return false
  }
}

function readChoice(): 'on' | 'off' | null {
  try {
    const value = window.localStorage.getItem(STORE_KEY)
    return value === 'on' || value === 'off' ? value : null
  } catch {
    return null
  }
}

function Poster({ id, alt, eager = false }: { id: string; alt: string; eager?: boolean }) {
  return (
    <picture>
      <source media="(max-width: 760px), (max-aspect-ratio: 9/10)" srcSet={`/mission/${id}-m.webp`} />
      <source media="(min-aspect-ratio: 17/10)" srcSet={`/mission/${id}-w.webp`} />
      <img src={`/mission/${id}.webp`} alt={alt} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} decoding="async" />
    </picture>
  )
}

const ARRIVAL_ALT = 'Двама ДДД техници с бели защитни гащеризони пред служебния бус в слънчева сутрин, зад тях стопанска постройка с отворени врати.'
const FINAL_ALT = 'Двамата техници пред къщата в слънчев следобед, в чист и спокоен двор.'

export function MissionJourney({ intro, finale }: { intro: ReactNode; finale: ReactNode }) {
  const reducedMotion = useMediaQuery(REDUCED_MOTION_QUERY)
  const compact = useMediaQuery(COMPACT_QUERY)
  const [webgl] = useState(canUseWebGL)
  const [failed, setFailed] = useState(false)
  const [choice, setChoice] = useState(readChoice)
  const [load, setLoad] = useState(false)
  const [ready, setReady] = useState(false)
  const [active, setActive] = useState(true)
  const [cut, setCut] = useState(false)
  const [current, setCurrent] = useState(0)
  /** Кой статичен кадър стои пред сцената, докато тя се зарежда: този на текущата спирка */
  const [cover, setCover] = useState(0)

  const rootRef = useRef<HTMLDivElement>(null)
  const storyRef = useRef(0)
  const anchorsRef = useRef<number[]>([])
  /** При „Спри / Пусни“ височината на секциите се сменя — посетителят остава на същата сцена */
  const keepRef = useRef(-1)
  const readyRef = useRef(false)
  const freeRef = useRef<Array<[top: number, bottom: number]>>([])

  const possible = webgl && !failed
  const motion = possible && (choice ? choice === 'on' : !reducedMotion)

  // Първо се рисува страницата със статичния кадър, после в свободен момент идва 3D кодът.
  useEffect(() => {
    if (!motion || load) return
    const hasIdle = typeof window.requestIdleCallback === 'function'
    const handle = hasIdle ? window.requestIdleCallback(() => setLoad(true), { timeout: 900 }) : window.setTimeout(() => setLoad(true), 250)
    return () => (hasIdle ? window.cancelIdleCallback(handle) : window.clearTimeout(handle))
  }, [motion, load])

  // Скрол → момент от историята. Позициите се мерят само при промяна на размера.
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const sections = Array.from(root.querySelectorAll<HTMLElement>('.mission__chapter'))

    const copies = sections.map((section) => section.querySelector<HTMLElement>('.mission__copy')).filter((copy) => copy !== null)
    const line = root.querySelector<HTMLElement>('.mission__route-line')
    const shown: number[] = []
    const flowing: Array<{ top: number; height: number }> = []
    let barShare = 0

    const update = () => {
      const anchors = anchorsRef.current
      const y = window.scrollY
      let t = 0
      if (y >= anchors[anchors.length - 1]) t = anchors.length - 1
      else if (y > anchors[0]) {
        let i = 0
        while (y > anchors[i + 1]) i += 1
        t = i + (y - anchors[i]) / Math.max(1, anchors[i + 1] - anchors[i])
      }
      storyRef.current = t
      const flow = flowing[Math.round(t)]
      if (flow) freeRef.current[Math.round(t)][0] = Math.min(0.8, Math.max(barShare, (flow.height - y + flow.top) / window.innerHeight))
      // Пишем направо opacity/transform на нужните слоеве. CSS променлива върху общия контейнер
      // би карала браузъра да преизчислява целия текст на всеки кадър от скрола.
      copies.forEach((copy, i) => {
        const vis = motion ? Math.min(1, Math.max(0, (0.44 - Math.abs(t - i)) / 0.14)) : 1
        if (shown[i] === vis) return
        shown[i] = vis
        copy.style.opacity = vis === 1 ? '' : vis.toFixed(3)
        copy.style.transform = vis === 1 ? '' : `translate3d(0, ${((1 - vis) * 24).toFixed(1)}px, 0)`
      })
      if (line) line.style.transform = `scaleX(${(t / (anchors.length - 1)).toFixed(4)})`
      setCurrent(Math.round(t))
      if (!readyRef.current) setCover(Math.round(t))
    }

    const measure = () => {
      const vh = window.innerHeight
      anchorsRef.current = sections.map((section, i) => {
        const top = section.getBoundingClientRect().top + window.scrollY
        const range = Math.max(0, section.offsetHeight - vh)
        if (i === 0) return top
        if (i < sections.length - 1) return top + range / 2
        // На телефон финалът не е залепен: чете се нататък с обикновен скрол.
        const view = section.querySelector('.mission__view')
        return view && getComputedStyle(view).position === 'sticky' ? top + range : top
      })
      const bar = document.querySelector('.topbar')?.getBoundingClientRect().height ?? 72
      barShare = bar / vh
      flowing.length = 0
      freeRef.current = sections.map((section, i) => {
        const view = section.querySelector<HTMLElement>('.mission__view')
        const copy = section.querySelector<HTMLElement>('.mission__copy')
        if (!view || !copy) return [0, 1]
        const style = getComputedStyle(view)
        // Широк екран: текстът е встрани, свободна е цялата височина под горната лента.
        if (style.alignItems !== 'start') return [bar / vh, 1]
        if (i === sections.length - 1) return [bar / vh, parseFloat(style.paddingTop) / vh]
        // Нисък телефон: плочата не е залепена — долният ѝ край се следи при скрола (update).
        if (style.position === 'relative') flowing[i] = { top: section.getBoundingClientRect().top + window.scrollY, height: copy.offsetHeight }
        // Сцената е между долния край на плочата с текста и маршрута.
        return [Math.min(0.72, copy.offsetHeight / vh), 1 - (parseFloat(style.paddingBottom) - 8) / vh]
      })
      update()
    }

    measure()
    if (keepRef.current >= 0) {
      window.scrollTo({ top: Math.ceil(anchorsRef.current[keepRef.current]), behavior: 'instant' })
      keepRef.current = -1
    }
    const sizes = new ResizeObserver(measure)
    sizes.observe(root)
    const seen = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting))
    seen.observe(root)
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', measure)
    return () => {
      sizes.disconnect()
      seen.disconnect()
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', measure)
    }
  }, [motion])

  const goTo = useCallback((index: number, focus: boolean) => {
    const section = rootRef.current?.querySelectorAll<HTMLElement>('.mission__chapter')[index]
    const view = section?.querySelector('.mission__view')
    // Когато текстът се скролира със страницата (нисък телефон), отиваме в началото му, за да се вижда заглавието.
    const flows = section && view && index > 0 && getComputedStyle(view).position === 'relative'
    const top = flows ? section.getBoundingClientRect().top + window.scrollY : (anchorsRef.current[index] ?? 0)
    window.scrollTo({ top: Math.ceil(top), behavior: 'instant' })
    if (focus) document.getElementById(`${ROUTE[index].id}-title`)?.focus({ preventScroll: true })
  }, [])

  // Директен адрес към сцена: /uslugi#ferma (Layout превърта в началото при смяна на страница, затова чакаме).
  useEffect(() => {
    const index = ROUTE.findIndex((stop) => `#${stop.id}` === window.location.hash)
    if (index < 1) return
    const timer = window.setTimeout(() => goTo(index, false), 120)
    return () => window.clearTimeout(timer)
  }, [goTo])

  const onRoute = (event: MouseEvent<HTMLAnchorElement>, index: number) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return
    event.preventDefault()
    window.history.replaceState(window.history.state, '', `#${ROUTE[index].id}`)
    goTo(index, true)
  }

  const toggleMotion = () => {
    const next = motion ? 'off' : 'on'
    keepRef.current = current
    setChoice(next)
    if (next === 'off') {
      setReady(false)
      readyRef.current = false
      setCover(current)
    }
    try {
      window.localStorage.setItem(STORE_KEY, next)
    } catch {
      // Частен режим: изборът важи само за тази страница.
    }
  }

  const onReady = useCallback(() => {
    readyRef.current = true
    setReady(true)
  }, [])
  const onFail = useCallback(() => setFailed(true), [])

  return (
    <div ref={rootRef} className={`mission ${motion ? 'mission--live' : 'mission--static'}`}>
      <div className={`mission__hud${current === ROUTE.length - 1 ? ' is-end' : ''}`}>
        <nav className="mission__route" aria-label="Сцени и услуги">
          <span className="mission__route-line" aria-hidden="true" />
          <ol>
            {ROUTE.map((stop, index) => (
              <li key={stop.id}>
                <a
                  href={`#${stop.id}`}
                  className={index === current ? 'is-current' : index < current ? 'is-past' : undefined}
                  aria-current={index === current ? 'step' : undefined}
                  onClick={(event) => onRoute(event, index)}
                >
                  <span className="mission__route-dot" aria-hidden="true" />
                  <span className="mission__route-name">{stop.nav}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
        {possible && (
          <button type="button" className="mission__motion" onClick={toggleMotion}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              {motion ? <path d="M4 3h3v10H4zM9 3h3v10H9z" /> : <path d="M4.5 2.8 13 8l-8.5 5.2z" />}
            </svg>
            <span>{motion ? 'Спри анимацията' : 'Пусни анимацията'}</span>
          </button>
        )}
      </div>

      {motion && (
        <div className="mission__stage" aria-hidden="true">
          <div className={`mission__poster${ready ? ' is-hidden' : ''}`}>
            <Poster id={ROUTE[cover].id} alt="" eager />
          </div>
          {load && (
            <div className={`mission__canvas${ready ? ' is-ready' : ''}`}>
              <MissionBoundary onFail={onFail}>
                <Suspense fallback={null}>
                  <MissionScene storyRef={storyRef} freeRef={freeRef} compact={compact} active={active} onReady={onReady} onCut={setCut} onLost={onFail} />
                </Suspense>
              </MissionBoundary>
            </div>
          )}
          <span className={`mission__cut${cut ? ' is-on' : ''}`} />
        </div>
      )}

      <div className="mission__chapters">
        <section className="mission__chapter mission__chapter--intro" aria-labelledby="pristigane-title">
          {!motion && (
            <div className="mission__still">
              <Poster id="pristigane" alt={ARRIVAL_ALT} eager />
            </div>
          )}
          <div className="mission__view">
            <div className="mission__copy">{intro}</div>
          </div>
        </section>

        {CHAPTERS.map((chapter, index) => (
          <section key={chapter.id} className="mission__chapter" aria-labelledby={`${chapter.id}-title`}>
            {!motion && (
              <div className="mission__still">
                <Poster id={chapter.id} alt={chapter.alt} />
              </div>
            )}
            <div className="mission__view">
              <div className="mission__copy">
                <p className="mission__place">
                  <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                  {chapter.place}
                </p>
                <h2 id={`${chapter.id}-title`} tabIndex={-1}>
                  {chapter.pest.name}
                </h2>
                <p className="mission__label">{'label' in chapter.pest ? chapter.pest.label : 'ОБРАБОТКА И КОНТРОЛ'}</p>
                <p className="mission__text">{chapter.pest.text}</p>
                <ul className="mission__steps">
                  {chapter.steps.map((step, i) => (
                    <li key={step} style={{ '--i': i } as CSSProperties}>
                      {step}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        ))}

        <section className="mission__chapter mission__chapter--final" aria-labelledby="final-title">
          {!motion && (
            <div className="mission__still">
              <Poster id="final" alt={FINAL_ALT} />
            </div>
          )}
          <div className="mission__view">
            <div className="mission__copy">{finale}</div>
          </div>
        </section>
      </div>
    </div>
  )
}
