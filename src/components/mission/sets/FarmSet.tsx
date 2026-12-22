import { useMemo } from 'react'

import { buildParts } from '../kit/builder'
import { Parts } from '../kit/Parts'
import { FARM } from '../missionLayout'

/** ВРЕМЕННА заместваща среда — Antigravity прави истинската (docs/ANTIGRAVITY_TASK_6.md). */
export function FarmSet({ compact = false }: { compact?: boolean }) {
  const parts = useMemo(
    () =>
      buildParts((b) => {
        const { width: w, depth: d, eaves: h } = FARM
        b.plane(w, d, { rot: [-Math.PI / 2, 0, 0], at: [0, 0.01, 0], color: '#8a7a66', surface: 'concrete' })
        for (const x of [-w / 2, w / 2]) b.box(0.2, h, d, { at: [x, 0, 0], color: '#7c5236', surface: 'wood' })
      }),
    [],
  )
  return <Parts parts={parts} castShadow={!compact} />
}
