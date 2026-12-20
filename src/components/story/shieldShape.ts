/**
 * Контурът на щита от логото (public/logo.png е растерен, затова контурът е прерисуван ръчно)
 * и разделянето му на три части — по една за всяка основна услуга.
 *
 * Координати: нормализирани, y нагоре, центърът на щита е около (0, 0).
 * Пропорции по логото: остър връх горе, наклонени „рамене“, почти прави страни
 * и закръглено дъно, което завършва в точка.
 * Файлът не зависи от three, за да се ползва и от SVG резервната картина.
 */

export type Vec2 = [number, number]

export type ShieldPiece = {
  /** 0 = Дезинфекция (ляво, черно), 1 = Дезинсекция (дясно, червено), 2 = Дератизация (долу) */
  index: number
  /** Контурът на частта, в същите координати като щита */
  polygon: Vec2[]
  /** Център на тежестта на частта */
  centroid: Vec2
  /** Единичен вектор, по който частта се отделя при разделянето */
  direction: Vec2
}

function cubic(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, steps: number): Vec2[] {
  const out: Vec2[] = []
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps
    const u = 1 - t
    out.push([
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
    ])
  }
  return out
}

function line(a: Vec2, b: Vec2, steps: number): Vec2[] {
  const out: Vec2[] = []
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
  }
  return out
}

/** Дясната половина на контура — от върха до долната точка. */
function rightHalf(): Vec2[] {
  const peak: Vec2 = [0, 1]
  const shoulder: Vec2 = [0.92, 0.74]
  const side: Vec2 = [0.86, 0.1]
  const tip: Vec2 = [0, -1.12]
  return [
    peak,
    ...line(peak, shoulder, 10),
    ...line(shoulder, side, 8),
    ...cubic(side, [0.8, -0.5], [0.38, -0.9], tip, 24),
  ]
}

/** Целият контур, обратно на часовниковата стрелка (както го очаква THREE.Shape). */
export function shieldOutline(): Vec2[] {
  const right = rightHalf()
  // Ход: връх → лява страна → дъно → дясна страна нагоре (обратно на часовниковата стрелка).
  const left = right.map(([x, y]) => [-x, y] as Vec2)
  return [...left, ...right.slice(1, -1).reverse()]
}

const CUT_CENTER: Vec2 = [0, 0.02]

const deg = (value: number) => (value * Math.PI) / 180
const dir = (angle: number): Vec2 => [Math.cos(deg(angle)), Math.sin(deg(angle))]
const cross = (a: Vec2, b: Vec2) => a[0] * b[1] - a[1] * b[0]

/** Отрязва многоъгълника с полуравнина: остават точките вляво от лъча (sign = 1) или вдясно (sign = -1). */
function clipHalfPlane(polygon: Vec2[], rayDir: Vec2, sign: 1 | -1): Vec2[] {
  const side = (p: Vec2) => sign * cross(rayDir, [p[0] - CUT_CENTER[0], p[1] - CUT_CENTER[1]])
  const out: Vec2[] = []
  for (let i = 0; i < polygon.length; i += 1) {
    const current = polygon[i]
    const next = polygon[(i + 1) % polygon.length]
    const sc = side(current)
    const sn = side(next)
    if (sc >= 0) out.push(current)
    if ((sc >= 0) !== (sn >= 0)) {
      const t = sc / (sc - sn)
      out.push([current[0] + (next[0] - current[0]) * t, current[1] + (next[1] - current[1]) * t])
    }
  }
  return out
}

function centroidOf(polygon: Vec2[]): Vec2 {
  let area = 0
  let cx = 0
  let cy = 0
  for (let i = 0; i < polygon.length; i += 1) {
    const [x0, y0] = polygon[i]
    const [x1, y1] = polygon[(i + 1) % polygon.length]
    const a = x0 * y1 - x1 * y0
    area += a
    cx += (x0 + x1) * a
    cy += (y0 + y1) * a
  }
  area *= 0.5
  return [cx / (6 * area), cy / (6 * area)]
}

/** Разрез във форма на „Y“: лъчи от центъра нагоре (90°), долу-вляво (210°) и долу-вдясно (330°). */
const WEDGES: Array<{ from: number; to: number; bisector: number }> = [
  { from: 90, to: 210, bisector: 150 }, // ляво — Дезинфекция
  { from: 330, to: 450, bisector: 30 }, // дясно — Дезинсекция
  { from: 210, to: 330, bisector: 270 }, // долу — Дератизация
]

export function shieldPieces(): ShieldPiece[] {
  const outline = shieldOutline()
  return WEDGES.map((wedge, index) => {
    let polygon = clipHalfPlane(outline, dir(wedge.from), 1)
    polygon = clipHalfPlane(polygon, dir(wedge.to), -1)
    return {
      index,
      polygon,
      centroid: centroidOf(polygon),
      direction: dir(wedge.bisector),
    }
  })
}

export function pointInPolygon([x, y]: Vec2, polygon: Vec2[]): boolean {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const [xi, yi] = polygon[i]
    const [xj, yj] = polygon[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

/** Цветовете на частите, както в логото: лявата черна, дясната червена, долната черна с червен ръб. */
export const PIECE_COLORS = [
  { face: '#111111', edge: '#c80f0f' },
  { face: '#c80f0f', edge: '#111111' },
  { face: '#1b1918', edge: '#c80f0f' },
] as const
