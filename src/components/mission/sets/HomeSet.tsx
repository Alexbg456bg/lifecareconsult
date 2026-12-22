import { useMemo } from 'react'

import { buildParts } from '../kit/builder'
import { Parts } from '../kit/Parts'
import { HOME } from '../missionLayout'

/** ВРЕМЕННА заместваща среда — Antigravity прави истинската (docs/ANTIGRAVITY_TASK_6.md). */
export function HomeSet({ compact = false }: { compact?: boolean }) {
  const parts = useMemo(
    () =>
      buildParts((b) => {
        const { width: w, depth: d, ceiling: h } = HOME
        b.plane(w, d, { rot: [-Math.PI / 2, 0, 0], at: [0, 0.01, 0], color: '#b98a5f', surface: 'wood' })
        for (const x of [-w / 2, w / 2]) b.box(0.2, h, d, { at: [x, 0, 0], color: '#efe4d6', surface: 'plaster' })
        b.box(2.1, 0.55, 1.8, { at: [3.65, 0, 0.4], color: '#efe8e2', surface: 'fabric', round: 0.08 })
      }),
    [],
  )
  return <Parts parts={parts} castShadow={!compact} />
}
