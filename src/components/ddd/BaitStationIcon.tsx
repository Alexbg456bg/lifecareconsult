/**
 * Икона на професионална заключена дератизационна кутия (мониторингова станция).
 *
 * Договор с Claude Code:
 * - коренът е <svg viewBox="0 0 48 48" aria-hidden="true" className="bait-station-icon">
 * - рисува се само с контур: fill="none", stroke="currentColor" (дебелината идва от CSS)
 * - входовете имат клас "bait-station__entry"
 * - индикаторната точка има клас "bait-station__indicator"
 * - без собствени анимации в компонента
 */
export function BaitStationIcon() {
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      className="bait-station-icon"
      fill="none"
      stroke="currentColor"
    >
      {/* Горна заключваща скоба на капака */}
      <path d="M20.5 13V10a3.5 3.5 0 0 1 7 0v3" />

      {/* Корпус на станцията със скосен капак */}
      <path d="M4.5 34V21.5c0-1.2.4-2.3 1.2-3.1l3.6-3.8c.9-.9 2.1-1.6 3.5-1.6h22.4c1.4 0 2.6.7 3.5 1.6l3.6 3.8c.8.8 1.2 1.9 1.2 3.1V34a3 3 0 0 1-3 3h-33a3 3 0 0 1-3-3Z" />

      {/* Линия на капака */}
      <path d="M5 20.5h38" />

      {/* Основна опорна повърхност */}
      <path d="M3.5 37h41" />

      {/* Два странични входа (тунели) */}
      <path className="bait-station__entry" d="M11 37v-6.5a3.5 3.5 0 0 1 7 0V37" />
      <path className="bait-station__entry" d="M30 37v-6.5a3.5 3.5 0 0 1 7 0V37" />

      {/* Дискретен индикатор за мониторинг */}
      <circle className="bait-station__indicator" cx="24" cy="29" r="1.8" />
    </svg>
  )
}
