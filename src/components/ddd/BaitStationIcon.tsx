/**
 * ЗАМЕСТИТЕЛ — съдържанието се изработва от Antigravity (Идея 10).
 *
 * Договор (не променяй без съгласуване с Claude Code):
 * - коренът е <svg viewBox="0 0 48 48" aria-hidden="true" className="bait-station-icon">
 * - рисува се с контур: fill="none", stroke="currentColor" (дебелината идва от CSS)
 * - входовете на кутията имат клас "bait-station__entry",
 *   индикаторът (малка точка) има клас "bait-station__indicator"
 *   — Claude Code ги анимира в src/App.css (Идея 14).
 */
export function BaitStationIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className="bait-station-icon">
      <path d="M24 5 9 11v11c0 9.5 6.3 17.4 15 21 8.7-3.6 15-11.5 15-21V11L24 5Z" />
      <path d="m17 24 5 5 9-10" />
    </svg>
  )
}
