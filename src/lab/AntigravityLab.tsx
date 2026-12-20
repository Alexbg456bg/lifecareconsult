/**
 * Тестова страница /lab — само за разработка. Собственост на Antigravity.
 * Тук Antigravity показва и тества своите компоненти, без да пипа HomePage.
 * Махаме я преди публикуване.
 */
import { useState } from 'react'
import { SiteProtectionBlueprint } from '../components/ddd/SiteProtectionBlueprint'
import { MapScene3D } from '../components/story/MapScene3D'

const services = [
  { title: 'Дезинфекция', text: 'Срещу вируси, бактерии и гъбички в домове, офиси, входове и работни помещения.' },
  { title: 'Дезинсекция', text: 'Срещу хлебарки, дървеници, бълхи, мравки, комари, мухи и кърлежи с професионални методи.' },
  { title: 'Дератизация', text: 'Срещу мишки и плъхове чрез стратегически поставени капани и примамки.' },
]

export function AntigravityLab() {
  const [progress, setProgress] = useState(1)

  return (
    <main className="page">
      <h1>Lab</h1>
      <label>
        progress: {progress.toFixed(2)}
        <input type="range" min={0} max={1} step={0.01} value={progress} onChange={(e) => setProgress(Number(e.target.value))} />
      </label>
      <MapScene3D progress={progress} />
      <SiteProtectionBlueprint services={services} />
    </main>
  )
}
