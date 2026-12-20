/**
 * Тестова страница /lab — само за разработка. Собственост на Antigravity.
 * Тук Antigravity показва и тества своите компоненти, без да пипа HomePage.
 * Махаме я преди публикуване.
 */
import { useCallback, useState } from 'react'
import { SiteProtectionBlueprint } from '../components/ddd/SiteProtectionBlueprint'
import { MapScene3D } from '../components/story/MapScene3D'

const services = [
  { title: 'Дезинфекция', text: 'Срещу вируси, бактерии и гъбички в домове, офиси, входове и работни помещения.' },
  { title: 'Дезинсекция', text: 'Срещу хлебарки, дървеници, бълхи, мравки, комари, мухи и кърлежи с професионални методи.' },
  { title: 'Дератизация', text: 'Срещу мишки и плъхове чрез стратегически поставени капани и примамки.' },
]

const PRESETS = [0, 0.35, 0.6, 1]

export function AntigravityLab() {
  const [progress, setProgress] = useState(1)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [pinPos, setPinPos] = useState<[number, number, number] | null>(null)

  const handlePinPosition = useCallback((pos: [number, number, number]) => {
    setPinPos(pos)
  }, [])

  return (
    <main className="page">
      <section className="section">
        <div className="section-heading">
          <p className="eyebrow">Dev Lab</p>
          <h1>MapScene3D</h1>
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

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
            {PRESETS.map((value) => (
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

          {pinPos && (
            <code style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
              PLEVEN_PIN_POSITION: [{pinPos.map((n) => n.toFixed(3)).join(', ')}]
            </code>
          )}
        </div>

        <MapScene3D
          progress={progress}
          reducedMotion={reducedMotion}
          onPinPosition={handlePinPosition}
        />
      </section>

      <section className="section">
        <SiteProtectionBlueprint services={services} />
      </section>
    </main>
  )
}
