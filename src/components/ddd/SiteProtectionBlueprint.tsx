import { useId, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { BaitStationIcon } from './BaitStationIcon'
import '../../styles/blueprint.css'

export type BlueprintService = {
  title: string
  text: string
}

type SiteProtectionBlueprintProps = {
  services: BlueprintService[]
  /** Ако е подаден, компонентът е управляван отвън (напр. от PlanChapter). */
  activeIndex?: number
  /** Извиква се при смяна на таба с мишка или клавиатура. */
  onActiveIndexChange?: (index: number) => void
}

type ZoneId = 'kitchen' | 'sanitary' | 'storage' | 'basement' | 'yard'

const ZONES: {
  id: ZoneId
  label: string
  lines?: string[]
  x: string
  y: string
  isYard?: boolean
}[] = [
  { id: 'kitchen', label: 'Кухня', x: '29.6%', y: '30.2%' },
  {
    id: 'sanitary',
    label: 'Санитарно помещение',
    lines: ['Санитарно', 'помещение'],
    x: '29.6%',
    y: '62.9%',
  },
  { id: 'storage', label: 'Склад', x: '68.4%', y: '33.8%' },
  { id: 'basement', label: 'Мазе', x: '68.4%', y: '66.4%' },
  { id: 'yard', label: 'Двор', x: '50%', y: '88.5%', isYard: true },
]

const ACTIVE_ZONES: Record<number, ZoneId[]> = {
  0: ['kitchen', 'sanitary', 'storage'], // Дезинфекция
  1: ['kitchen', 'sanitary', 'basement'], // Дезинсекция
  2: ['storage', 'basement', 'yard'], // Дератизация
}

// Стратегически позиции на дератизационни кутии по външния периметър и край склада/мазето
const BAIT_STATIONS: { left: string; top: string }[] = [
  { left: '17%', top: '11%' },
  { left: '81.5%', top: '11%' },
  { left: '90.9%', top: '36%' },
  { left: '80.5%', top: '81.9%' },
  { left: '19.5%', top: '81.9%' },
  { left: '9.1%', top: '46.7%' },
]

// Точки за разпръскване на фина мъгла (Дезинфекция — Идея 9)
const MIST_POINTS = [
  { cx: 201, cy: 127, r: 92 },
  { cx: 201, cy: 264, r: 84 },
  { cx: 465, cy: 142, r: 102 },
]

// Точки за третиране по фуги, первази и ъгли (Дезинсекция)
const CORNER_POINTS = [
  { cx: 88, cy: 70 },
  { cx: 314, cy: 70 },
  { cx: 88, cy: 184 },
  { cx: 314, cy: 184 },
  { cx: 88, cy: 208 },
  { cx: 88, cy: 320 },
  { cx: 314, cy: 320 },
  { cx: 338, cy: 238 },
  { cx: 592, cy: 238 },
  { cx: 592, cy: 320 },
]

export function SiteProtectionBlueprint({
  services,
  activeIndex,
  onActiveIndexChange,
}: SiteProtectionBlueprintProps) {
  const [internalIndex, setInternalIndex] = useState(0)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const baseId = useId()

  if (services.length === 0) {
    return null
  }

  const isControlled = activeIndex !== undefined
  const currentIndex = isControlled ? activeIndex : internalIndex
  const safeIndex = Math.max(0, Math.min(currentIndex, services.length - 1))
  const activeService = services[safeIndex]
  const activeZones = ACTIVE_ZONES[safeIndex] ?? ACTIVE_ZONES[0]
  const svgAriaLabel = `${activeService.title}: Кухня, Санитарно помещение, Склад, Мазе, Двор`

  const selectTab = (nextIndex: number) => {
    if (!isControlled) {
      setInternalIndex(nextIndex)
    }
    onActiveIndexChange?.(nextIndex)
  }

  const focusTab = (nextIndex: number) => {
    selectTab(nextIndex)
    tabRefs.current[nextIndex]?.focus()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const count = services.length

    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault()
      focusTab((safeIndex + 1) % count)
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault()
      focusTab((safeIndex - 1 + count) % count)
    } else if (event.key === 'Home') {
      event.preventDefault()
      focusTab(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      focusTab(count - 1)
    }
  }

  return (
    <div className="blueprint reveal">
      <div className="blueprint__stage">
        <svg
          className="blueprint__svg"
          viewBox="0 0 680 420"
          role="img"
          aria-label={svgAriaLabel}
        >
          <defs>
            <radialGradient id={`${baseId}-mist`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#c80f0f" stopOpacity="0.22" />
              <stop offset="52%" stopColor="#c80f0f" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#f7f3ef" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Граница на двора */}
          <rect
            className="blueprint__yard-boundary"
            x="24"
            y="24"
            width="632"
            height="372"
            rx="16"
          />

          {/* Основна сграда */}
          <rect
            className="blueprint__building-floor"
            x="76"
            y="58"
            width="528"
            height="274"
          />

          {/* Помещения */}
          <rect
            className={`blueprint__room${activeZones.includes('kitchen') ? ' blueprint__room--active' : ''}`}
            x="76"
            y="58"
            width="250"
            height="138"
          />
          <rect
            className={`blueprint__room${activeZones.includes('sanitary') ? ' blueprint__room--active' : ''}`}
            x="76"
            y="196"
            width="250"
            height="136"
          />
          <rect
            className={`blueprint__room${activeZones.includes('storage') ? ' blueprint__room--active' : ''}`}
            x="326"
            y="58"
            width="278"
            height="168"
          />
          <rect
            className={`blueprint__room${activeZones.includes('basement') ? ' blueprint__room--active' : ''}`}
            x="326"
            y="226"
            width="278"
            height="106"
          />

          {/* Архитектурни детайли (плотове, стелажи, стълби към мазето, отваряне на врати) */}
          <g className="blueprint__detail" aria-hidden="true">
            {/* Кухня — плот и мивка */}
            <rect x="86" y="68" width="136" height="22" rx="2" />
            <rect x="102" y="72" width="26" height="14" rx="2" />
            {/* Санитарно помещение — санитарни линии */}
            <rect x="86" y="288" width="38" height="32" rx="4" />
            <ellipse cx="164" cy="306" rx="14" ry="18" />
            {/* Склад — стелажи */}
            <rect x="556" y="70" width="34" height="144" rx="2" />
            <path d="M556 106h34M556 142h34M556 178h34" />
            {/* Мазе — стълбищен знак */}
            <path d="M524 238h66M524 252h66M524 266h66M524 280h66" />
          </g>

          <g className="blueprint__door-arc" aria-hidden="true">
            <path d="M276 196a30 30 0 0 1 30 30" />
            <path d="M326 164a28 28 0 0 1 28-28" />
          </g>

          {/* Вътрешни стени */}
          <path className="blueprint__inner-wall" d="M326 58v274M76 196h250M326 226h278" />

          {/* Външен контур на сградата */}
          <rect
            className="blueprint__outer-wall"
            x="76"
            y="58"
            width="528"
            height="274"
          />

          {/* Слой 1: Дезинфекция — фина мъгла от пръскачка */}
          {safeIndex === 0 && (
            <g key="mist-layer" aria-hidden="true">
              {MIST_POINTS.map((point, index) => (
                <g key={`${point.cx}-${point.cy}`} style={{ '--i': index } as CSSProperties}>
                  <circle
                    className="blueprint__mist-plume"
                    cx={point.cx}
                    cy={point.cy}
                    r={point.r}
                    fill={`url(#${baseId}-mist)`}
                  />
                  <circle
                    className="blueprint__mist-ring"
                    cx={point.cx}
                    cy={point.cy}
                    r={point.r * 0.68}
                  />
                </g>
              ))}
            </g>
          )}

          {/* Слой 2: Дезинсекция — фуги, первази и ъгли */}
          {safeIndex === 1 && (
            <g key="insect-layer" aria-hidden="true">
              <path
                className="blueprint__edge-line"
                pathLength={1}
                style={{ '--i': 0 } as CSSProperties}
                d="M84 66H318V188H84Z"
              />
              <path
                className="blueprint__edge-line"
                pathLength={1}
                style={{ '--i': 1 } as CSSProperties}
                d="M84 204H318V324H84Z"
              />
              <path
                className="blueprint__edge-line"
                pathLength={1}
                style={{ '--i': 2 } as CSSProperties}
                d="M334 234H596V324H334Z"
              />
              {CORNER_POINTS.map((point, index) => (
                <g key={`${point.cx}-${point.cy}`} style={{ '--i': index } as CSSProperties}>
                  <circle className="blueprint__corner-pulse" cx={point.cx} cy={point.cy} r="7" />
                  <circle className="blueprint__corner-dot" cx={point.cx} cy={point.cy} r="4" />
                </g>
              ))}
            </g>
          )}

          {/* Слой 3: Дератизация — защитен периметър край стените */}
          {safeIndex === 2 && (
            <g key="rodent-layer" aria-hidden="true">
              <rect
                className="blueprint__perimeter"
                pathLength={1}
                x="62"
                y="46"
                width="556"
                height="298"
                rx="8"
              />
              <rect
                className="blueprint__perimeter-dashes"
                x="38"
                y="34"
                width="604"
                height="352"
                rx="12"
              />
            </g>
          )}
        </svg>

        {/* Одобрените 5 етикета на зони */}
        <div className="blueprint__labels" aria-hidden="true">
          {ZONES.map((zone) => (
            <span
              key={zone.id}
              className={`blueprint__zone-label${zone.isYard ? ' blueprint__zone-label--yard' : ''}${
                activeZones.includes(zone.id) ? ' blueprint__zone-label--active' : ''
              }`}
              style={{ left: zone.x, top: zone.y }}
            >
              {zone.lines
                ? zone.lines.map((line, index) => (
                    <span key={line}>
                      {index > 0 && <br />}
                      {line}
                    </span>
                  ))
                : zone.label}
            </span>
          ))}
        </div>

        {/* Станции (BaitStationIcon) при активен таб „Дератизация“ */}
        {safeIndex === 2 && (
          <div className="blueprint__stations" key="stations-layer" aria-hidden="true">
            {BAIT_STATIONS.map((station, index) => (
              <span
                key={`${station.left}-${station.top}`}
                className="blueprint__station"
                style={{ left: station.left, top: station.top, '--i': index } as CSSProperties}
              >
                <BaitStationIcon />
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="blueprint__controls">
        <div className="blueprint__tablist" role="tablist" onKeyDown={handleKeyDown}>
          {services.map((service, index) => {
            const isSelected = index === safeIndex
            return (
              <button
                key={service.title}
                ref={(el) => {
                  tabRefs.current[index] = el
                }}
                type="button"
                role="tab"
                id={`${baseId}-tab-${index}`}
                aria-selected={isSelected}
                aria-controls={`${baseId}-panel`}
                tabIndex={isSelected ? 0 : -1}
                className={`blueprint__tab${isSelected ? ' blueprint__tab--active' : ''}`}
                onClick={() => selectTab(index)}
              >
                <span>{service.title}</span>
                <span className="blueprint__tab-dot" aria-hidden="true" />
              </button>
            )
          })}
        </div>

        <div
          className="blueprint__panel"
          role="tabpanel"
          id={`${baseId}-panel`}
          aria-labelledby={`${baseId}-tab-${safeIndex}`}
          tabIndex={0}
        >
          <p>{activeService.text}</p>
        </div>
      </div>
    </div>
  )
}
