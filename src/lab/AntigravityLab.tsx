/**
 * Тестова страница /lab — само за разработка. Собственост на Antigravity.
 * Тук Antigravity показва и тества своите компоненти, без да пипа HomePage.
 * Махаме я преди публикуване.
 */
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { SiteProtectionBlueprint } from '../components/ddd/SiteProtectionBlueprint'
import { MapScene3D } from '../components/story/MapScene3D'
import { projectPlevenPin } from '../components/story/map3d/mapGeometry'
import { MissionSetsLab } from './MissionSetsLab'

const services = [
  { title: 'Дезинфекция', text: 'Срещу вируси, бактерии и гъбички в домове, офиси, входове и работни помещения.' },
  { title: 'Дезинсекция', text: 'Срещу хлебарки, дървеници, бълхи, мравки, комари, мухи и кърлежи с професионални методи.' },
  { title: 'Дератизация', text: 'Срещу мишки и плъхове чрез стратегически поставени капани и примамки.' },
]

const MAP_PRESETS = [0, 0.35, 0.6, 1]
const TILT_PRESETS = [0, 0.5, 1]

export function AntigravityLab() {
  const [progress, setProgress] = useState(1)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [labelLift, setLabelLift] = useState(0)
  const [pinPos, setPinPos] = useState<[number, number, number] | null>(null)
  const [pinPx, setPinPx] = useState<{ x: number; y: number } | null>(null)
  const mapWrapRef = useRef<HTMLDivElement>(null)

  const [tilt, setTilt] = useState(1)
  const [serviceIndex, setServiceIndex] = useState(2)

  const handlePinPosition = useCallback((pos: [number, number, number]) => {
    setPinPos(pos)
  }, [])

  useEffect(() => {
    const updatePinPx = () => {
      const el = mapWrapRef.current?.querySelector('.map3d')
      if (!el) return
      const { width, height } = el.getBoundingClientRect()
      if (width > 0 && height > 0) {
        setPinPx(projectPlevenPin(width, height, reducedMotion ? 1 : progress))
      }
    }

    updatePinPx()
    window.addEventListener('resize', updatePinPx)
    return () => window.removeEventListener('resize', updatePinPx)
  }, [progress, reducedMotion])

  const planStyle = {
    '--tilt': tilt,
  } as CSSProperties

  const mapStyle = {
    '--map3d-pin-label-lift': `${labelLift}rem`,
  } as CSSProperties

  return (
    <main className="page">
      <style>{`
        .lab-plan .blueprint.reveal {
          opacity: 1;
          transform: none;
        }
        .lab-plan .blueprint {
          --blueprint-upright: rotateZ(calc(var(--tilt) * 40deg)) rotateX(calc(var(--tilt) * -56deg)) translateY(calc(var(--tilt) * -0.8rem));
        }
        .lab-plan .blueprint__stage {
          overflow: visible;
          transform-style: preserve-3d;
          transform: rotateX(calc(var(--tilt) * 56deg)) rotateZ(calc(var(--tilt) * -40deg)) scale(calc(1 - var(--tilt) * 0.18));
          box-shadow:
            calc(var(--tilt) * 3px) calc(var(--tilt) * 3px) 0 #e6ded7,
            calc(var(--tilt) * 6px) calc(var(--tilt) * 6px) 0 #dbd1c9,
            calc(var(--tilt) * 9px) calc(var(--tilt) * 9px) 0 #cfc4bb,
            calc(var(--tilt) * 12px) calc(var(--tilt) * 12px) 0 #c4b7ad,
            calc(var(--tilt) * 34px) calc(var(--tilt) * 44px) calc(var(--tilt) * 50px) rgba(17, 17, 17, 0.2);
        }
      `}</style>

      <MissionSetsLab />

      <section className="section">
        <div className="section-heading">
          <p className="eyebrow">Dev Lab</p>
          <h2>MapScene3D</h2>
        </div>

        <div
          className="glass-card"
          style={{ display: 'grid', gap: '0.85rem', alignItems: 'center' }}
        >
          <label style={{ display: 'grid', gap: '0.35rem', fontWeight: 600 }}>
            progress: {progress.toFixed(2)}
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
            />
          </label>

          <label style={{ display: 'grid', gap: '0.35rem', fontWeight: 600 }}>
            --map3d-pin-label-lift: {labelLift.toFixed(1)}rem
            <input
              type="range"
              min={0}
              max={4}
              step={0.2}
              value={labelLift}
              onChange={(e) => setLabelLift(Number(e.target.value))}
            />
          </label>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
            {MAP_PRESETS.map((value) => (
              <button
                key={value}
                type="button"
                className={`button ${progress === value ? 'button-primary' : 'button-secondary'}`}
                style={{ minHeight: '2.75rem', padding: '0.45rem 1rem' }}
                onClick={() => setProgress(value)}
              >
                {value.toFixed(2)}
              </button>
            ))}

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginLeft: 'auto', fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={reducedMotion}
                onChange={(e) => setReducedMotion(e.target.checked)}
              />
              reducedMotion
            </label>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
            {pinPos && (
              <code>PLEVEN_PIN_POSITION: [{pinPos.map((n) => n.toFixed(3)).join(', ')}]</code>
            )}
            {pinPx && (
              <code>projectPlevenPin: ({pinPx.x.toFixed(1)}px, {pinPx.y.toFixed(1)}px)</code>
            )}
          </div>
        </div>

        <div ref={mapWrapRef} style={mapStyle}>
          <MapScene3D
            progress={progress}
            reducedMotion={reducedMotion}
            onPinPosition={handlePinPosition}
          />
        </div>
      </section>

      <section className="section">
        <div className="section-heading">
          <p className="eyebrow">Dev Lab</p>
          <h2>SiteProtectionBlueprint (изометрия + управляван режим)</h2>
        </div>

        <div className="glass-card" style={{ display: 'grid', gap: '0.85rem' }}>
          <label style={{ display: 'grid', gap: '0.35rem', fontWeight: 600 }}>
            --tilt: {tilt.toFixed(2)}
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={tilt}
              onChange={(e) => setTilt(Number(e.target.value))}
            />
          </label>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
            {TILT_PRESETS.map((value) => (
              <button
                key={value}
                type="button"
                className={`button ${tilt === value ? 'button-primary' : 'button-secondary'}`}
                style={{ minHeight: '2.75rem', padding: '0.45rem 1rem' }}
                onClick={() => setTilt(value)}
              >
                tilt {value.toFixed(1)}
              </button>
            ))}

            <span style={{ marginLeft: 'auto', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
              activeIndex: <strong>{serviceIndex}</strong>
            </span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {services.map((service, index) => (
              <button
                key={service.title}
                type="button"
                className={`button ${serviceIndex === index ? 'button-primary' : 'button-secondary'}`}
                style={{ minHeight: '2.75rem', padding: '0.45rem 1rem' }}
                onClick={() => setServiceIndex(index)}
              >
                {service.title}
              </button>
            ))}
          </div>
        </div>

        <div className="lab-plan" style={planStyle}>
          <SiteProtectionBlueprint
            services={services}
            activeIndex={serviceIndex}
            onActiveIndexChange={setServiceIndex}
          />
        </div>
      </section>
    </main>
  )
}
