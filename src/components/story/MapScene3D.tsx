/**
 * ЗАМЕСТИТЕЛ — изработва се от Antigravity (глава 5: 3D карта). Виж docs/ANTIGRAVITY_TASK_3.md.
 *
 * Договор (не променяй без съгласуване с Claude Code):
 * - Самостоятелен компонент: рендира собствен <Canvas> (@react-three/fiber) в обвивка с клас "map3d".
 * - Данни: src/data/northBulgariaMap.ts (пътищата на 14-те области; Плевен е id 'BG-15').
 * - `progress` (0..1) идва отвън от скрола (Claude Code го подава чрез GSAP ScrollTrigger).
 *   0 = плоска тъмна карта; ~0.5 = областите се издигат; 1 = Плевен е вдигнат и червен,
 *   а щитът е „кацнал“ върху него.
 * - `reducedMotion` = true → статично крайно състояние, без анимация.
 * - Без нови текстове извън имената на областите.
 */
export type MapScene3DProps = {
  progress: number
  reducedMotion?: boolean
}

export function MapScene3D(props: MapScene3DProps) {
  void props
  return null
}
