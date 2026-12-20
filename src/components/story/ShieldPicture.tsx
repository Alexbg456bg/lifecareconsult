import { PIECE_COLORS, shieldPieces } from './shieldShape'

const pieces = shieldPieces()

/**
 * Плоска SVG картина на щита от логото (същите 3 части като в 3D сцената).
 * spread: 0 = сглобен щит, 1 = разделен на трите части.
 * Ползва се като резерва без WebGL, докато 3D кодът се зарежда, и за „кацането“ в глава 5.
 */
export function ShieldPicture({ spread = 0, className = 'story-shield__picture' }: { spread?: number; className?: string }) {
  const offset = 0.32 * Math.min(1, Math.max(0, spread))
  return (
    <svg className={className} viewBox="-1.6 -1.35 3.2 2.85" aria-hidden="true">
      <g transform="scale(1,-1)">
        {pieces.map((piece) => {
          const [dx, dy] = piece.direction
          return (
            <polygon
              key={piece.index}
              points={piece.polygon.map(([x, y]) => `${x.toFixed(3)},${y.toFixed(3)}`).join(' ')}
              transform={`translate(${(dx * offset).toFixed(3)} ${(dy * offset).toFixed(3)})`}
              fill={PIECE_COLORS[piece.index].face}
              stroke={PIECE_COLORS[piece.index].edge}
              strokeWidth={0.03}
              strokeLinejoin="round"
            />
          )
        })}
      </g>
    </svg>
  )
}
