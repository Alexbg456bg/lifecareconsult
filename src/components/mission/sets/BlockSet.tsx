import { useMemo } from 'react'

import { buildParts } from '../kit/builder'
import { Parts } from '../kit/Parts'
import { BLOCK } from '../missionLayout'

/** ВРЕМЕННА заместваща среда — Antigravity прави истинската (docs/ANTIGRAVITY_TASK_6.md). */
export function BlockSet({ compact = false }: { compact?: boolean }) {
  const parts = useMemo(
    () =>
      buildParts((b) => {
        const { width: w, depth: d, storey: h } = BLOCK
        b.plane(w, d, { rot: [-Math.PI / 2, 0, 0], at: [0, 0.01, 0], color: '#a39b92', surface: 'concrete' })
        for (const x of [-w / 2, w / 2]) b.box(0.2, h, d, { at: [x, 0, 0], color: '#c9beb2', surface: 'plaster' })
      }),
    [],
  )
  return <Parts parts={parts} castShadow={!compact} />
}
