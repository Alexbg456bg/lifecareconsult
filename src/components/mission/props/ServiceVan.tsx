import { useMemo } from 'react'

import { buildParts } from '../kit/builder'
import { Parts } from '../kit/Parts'

/** ВРЕМЕНЕН заместващ бус — Antigravity прави истинския (docs/ANTIGRAVITY_TASK_6.md). */
export function ServiceVan({ compact = false }: { compact?: boolean }) {
  const parts = useMemo(() => buildParts((b) => b.box(2, 2.1, 5.2, { at: [0, 0.3, 0], color: '#f4f1ee', surface: 'gloss', round: 0.25 })), [])
  return <Parts parts={parts} castShadow={!compact} />
}
