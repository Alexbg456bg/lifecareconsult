import type { CSSProperties } from 'react'
import { mapViewBox, northRegions } from '../data/northBulgariaMap'

const ACTIVE_ID = 'BG-15' // област Плевен

const active = northRegions.find((region) => region.id === ACTIVE_ID)!

// Ръчни отмествания за етикети, чийто център пада твърде близо до граница.
const LABEL_OFFSET: Record<string, [number, number]> = {
  'BG-18': [-16, 6], // Русе
  'BG-17': [10, 16], // Разград
}

type ServiceAreaMapProps = {
  headingLevel?: 'h2' | 'h3'
}

export function ServiceAreaMap({ headingLevel = 'h2' }: ServiceAreaMapProps) {
  const Heading = headingLevel

  return (
    <section className="service-area" aria-labelledby="service-area-title">
      <div className="service-area__copy reveal">
        <p className="eyebrow eyebrow--light">Район на работа</p>
        <Heading id="service-area-title">
          Област Плевен, <span>Северна България.</span>
        </Heading>
        <ul className="service-area__legend">
          <li>
            <span className="legend-swatch legend-swatch--active" aria-hidden="true" />
            Област Плевен — район, в който работим
          </li>
          <li>
            <span className="legend-swatch" aria-hidden="true" />
            Останалите области в Северна България
          </li>
        </ul>
      </div>

      <figure className="service-map reveal" data-reveal>
        <svg
          className="service-map__svg"
          viewBox={mapViewBox}
          role="img"
          aria-labelledby="service-map-title service-map-desc"
        >
          <title id="service-map-title">Карта на Северна България</title>
          <desc id="service-map-desc">
            Схематична карта на областите в Северна България. Област Плевен е отбелязана в червено като район на работа.
          </desc>

          <defs>
            <radialGradient id="pleven-fill" cx="50%" cy="45%" r="70%">
              <stop offset="0%" stopColor="#e3201f" />
              <stop offset="100%" stopColor="#9d0b0b" />
            </radialGradient>
            <filter id="pleven-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="10" />
            </filter>
          </defs>

          <g className="service-map__regions">
            {northRegions.map((region, index) => (
              <path
                key={region.id}
                d={region.d}
                pathLength={1}
                className={`map-region${region.id === ACTIVE_ID ? ' map-region--active' : ''}`}
                style={{ '--i': index } as CSSProperties}
              >
                <title>{`Област ${region.name}`}</title>
              </path>
            ))}
          </g>

          <path className="map-glow" d={active.d} filter="url(#pleven-glow)" aria-hidden="true" />
          <path className="map-active-fill" d={active.d} aria-hidden="true" />

          <g className="service-map__labels" aria-hidden="true">
            {northRegions
              .filter((region) => region.id !== ACTIVE_ID)
              .map((region, index) => (
                <text
                  key={region.id}
                  x={region.cx + (LABEL_OFFSET[region.id]?.[0] ?? 0)}
                  y={region.cy + (LABEL_OFFSET[region.id]?.[1] ?? 0)}
                  className="map-label"
                  style={{ '--i': index } as CSSProperties}
                >
                  {region.name}
                </text>
              ))}
          </g>

          <g className="map-pin" transform={`translate(${active.cx} ${active.cy})`} aria-hidden="true">
            <circle className="map-pulse" r="18" />
            <circle className="map-pulse map-pulse--late" r="18" />
            <circle className="map-dot" r="7" />
            <g className="map-tag">
              <rect x="-74" y="-62" width="148" height="38" rx="19" />
              <text x="0" y="-37">
                Област Плевен
              </text>
            </g>
          </g>
        </svg>
        <figcaption>Схематична карта по данни на geoBoundaries. Не показва точни граници на обслужване.</figcaption>
      </figure>
    </section>
  )
}
