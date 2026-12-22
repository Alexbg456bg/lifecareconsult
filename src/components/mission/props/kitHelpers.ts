import type { BuiltPart, SceneBuilder, Vec3 } from '../kit/builder'

/** Гладък панел за лого на двете страни на ServiceVan (без ивици, лайсни и дръжки). */
export const VAN_LOGO_PANEL = {
  x: 1.03,
  y: 1.25,
  z: 0.7,
  width: 1.5,
  height: 1.1,
} as const

/** Обща палитра за средите и служебния бус (без чисто бяло и без наситени зелено/синьо). */
export const PALETTE = {
  // Основни акценти
  red: '#c80f0f',
  redDark: '#960d0d',
  black: '#171717',
  charcoal: '#262422',
  graphite: '#3a3734',
  lightWarm: '#f7f3ef',
  vanWhite: '#f1ece5',
  vanShade: '#dcd5cc',

  // Мазилки и бетон
  plasterWarm: '#e9dfd2',
  plasterCream: '#f0e6d8',
  plasterAged: '#d7cab9',
  plasterPanel: '#c8beb2',
  plasterPanelDark: '#afa496',
  concrete: '#9e958b',
  concreteDark: '#7d756c',
  concreteLight: '#b8afa4',
  tileFloor: '#c9bfb3',
  tileDark: '#8c8379',

  // Дървесина
  woodDark: '#5b3b24',
  woodBeam: '#6f482c',
  woodBarn: '#895b39',
  woodWarm: '#aa7a4f',
  woodFloor: '#b68659',
  woodPine: '#c9a376',
  woodCrate: '#be9565',
  woodPallet: '#a9845a',

  // Текстил и естествени материали
  straw: '#d8b778',
  strawDark: '#bd9b5d',
  grain: '#d9bc7a',
  grainDark: '#b99b58',
  burlap: '#c4ab82',
  burlapDark: '#9e8660',
  linen: '#e8dfd5',
  linenWarm: '#ddd0c2',
  linenDark: '#bfb0a0',
  terracotta: '#b36b49',
  rugBase: '#cbbdad',
  rugBorder: '#8d5b4a',
  sofaFabric: '#877a6e',
  cushionWarm: '#d9cbbd',
  cushionRust: '#9f4a3c',
  curtain: '#dfd3c5',

  // Метали и неутрални цветове
  metalDark: '#3f3d3b',
  metalMid: '#6e6a66',
  metalLight: '#a9a5a0',
  brass: '#b89456',
  copper: '#9e6243',
  oliveMuted: '#5f6a56',
  sageMuted: '#7a8370',
  slateMuted: '#636c74',

  // Светлини (surface: 'glow')
  glowWarm: '#ffd89e',
  glowWindow: '#ffcf86',
  glowSoft: '#ffe4b8',
  glowHeadlight: '#fff1d9',
  glowTail: '#ff2b1e',
  glowAmber: '#ffaa38',
} as const

/** Смята общия брой триъгълници в построените части. */
export function countTriangles(parts: BuiltPart[]): number {
  let total = 0
  for (const part of parts) {
    const pos = part.geometry.getAttribute('position')
    if (part.geometry.index) total += part.geometry.index.count / 3
    else if (pos) total += pos.count / 3
  }
  return Math.round(total)
}

/** Цилиндър, ориентиран по ос X и центриран около `at`. */
export function cylX(
  b: SceneBuilder,
  rTop: number,
  rBottom: number,
  len: number,
  at: Vec3,
  o: { color: string; surface?: 'matte' | 'plaster' | 'concrete' | 'wood' | 'metal' | 'fabric' | 'gloss' | 'glass' | 'glow'; segments?: number; ao?: number; tile?: number },
) {
  b.cylinder(rTop, rBottom, len, {
    at: [at[0] + len / 2, at[1], at[2]],
    rot: [0, 0, Math.PI / 2],
    segments: o.segments ?? 12,
    color: o.color,
    surface: o.surface ?? 'metal',
    ao: o.ao ?? 0.1,
    tile: o.tile,
  })
}

/** Цилиндър, ориентиран по ос Z и центриран около `at`. */
export function cylZ(
  b: SceneBuilder,
  rTop: number,
  rBottom: number,
  len: number,
  at: Vec3,
  o: { color: string; surface?: 'matte' | 'plaster' | 'concrete' | 'wood' | 'metal' | 'fabric' | 'gloss' | 'glass' | 'glow'; segments?: number; ao?: number; tile?: number },
) {
  b.cylinder(rTop, rBottom, len, {
    at: [at[0], at[1], at[2] - len / 2],
    rot: [Math.PI / 2, 0, 0],
    segments: o.segments ?? 12,
    color: o.color,
    surface: o.surface ?? 'metal',
    ao: o.ao ?? 0.1,
    tile: o.tile,
  })
}

/** Освобождава GPU буферите (за useEffect cleanup). */
export function disposeParts(parts: BuiltPart[]) {
  for (const part of parts) part.geometry.dispose()
}

/** Декоративен прозорец с рамка, перваз, делители и светещо стъкло (glow) или полупрозрачно стъкло. */
export function addFramedWindow(
  b: SceneBuilder,
  opts: {
    at: Vec3
    rotY?: number
    w: number
    h: number
    frameDepth?: number
    frameColor?: string
    sillColor?: string
    glow?: boolean
    glowColor?: string
    mullions?: boolean
    sill?: boolean
    compact?: boolean
  },
) {
  const {
    at,
    rotY = 0,
    w,
    h,
    frameDepth = 0.14,
    frameColor = PALETTE.woodDark,
    sillColor = PALETTE.plasterCream,
    glow = true,
    glowColor = PALETTE.glowWindow,
    mullions = true,
    sill = true,
    compact = false,
  } = opts
  const ft = 0.065
  const paneD = Math.max(0.03, frameDepth - 0.04)
  b.group(at, [0, rotY, 0], () => {
    // Стъкло (пробива през дебелината на стената, за да се вижда и отвън, и отвътре!)
    b.box(w - ft * 1.6, h - ft * 1.6, paneD, {
      at: [0, ft * 0.8, 0],
      color: glow ? glowColor : PALETTE.slateMuted,
      surface: glow ? 'glow' : 'glass',
      ao: 0,
    })
    // Външна рамка
    b.box(w, ft, frameDepth, { at: [0, 0, 0], color: frameColor, surface: 'wood', ao: 0.15 })
    b.box(w, ft, frameDepth, { at: [0, h - ft, 0], color: frameColor, surface: 'wood', ao: 0.12 })
    b.box(ft, h - ft * 2, frameDepth, { at: [-w / 2 + ft / 2, ft, 0], color: frameColor, surface: 'wood', ao: 0.15 })
    b.box(ft, h - ft * 2, frameDepth, { at: [w / 2 - ft / 2, ft, 0], color: frameColor, surface: 'wood', ao: 0.15 })
    // Делители (видни от двете страни!)
    if (mullions && !compact) {
      b.box(0.038, h - ft * 2, paneD + 0.025, { at: [0, ft, 0], color: frameColor, surface: 'wood', ao: 0.08 })
      b.box(w - ft * 2, 0.038, paneD + 0.025, { at: [0, h * 0.56, 0], color: frameColor, surface: 'wood', ao: 0.08 })
    }
    // Перваз
    if (sill) {
      b.box(w + 0.18, 0.06, frameDepth + 0.14, {
        at: [0, -0.05, 0.04],
        color: sillColor,
        surface: 'plaster',
        round: compact ? 0 : 0.012,
        ao: 0.2,
      })
    }
  })
}

/** Висяща индустриална/битова лампа с тяло и крушка (surface: 'glow'). Без реални светлини! */
export function addPendantLamp(
  b: SceneBuilder,
  bulbAt: Vec3,
  ceilingY: number,
  o: { shadeRadius?: number; shadeColor?: string; glowColor?: string; compact?: boolean } = {},
) {
  const [x, y, z] = bulbAt
  const r = o.shadeRadius ?? 0.22
  const shadeColor = o.shadeColor ?? PALETTE.charcoal
  const cordLen = Math.max(0.08, ceilingY - (y + 0.12))
  // Розетка и кабел
  b.cylinder(0.06, 0.075, 0.035, { at: [x, ceilingY - 0.035, z], segments: 12, color: shadeColor, surface: 'metal', ao: 0.1 })
  b.cylinder(0.012, 0.012, cordLen, { at: [x, y + 0.12, z], segments: 8, color: PALETTE.black, surface: 'matte', ao: 0 })
  // Патрон
  b.cylinder(0.035, 0.048, 0.08, { at: [x, y + 0.07, z], segments: 12, color: shadeColor, surface: 'metal', ao: 0.1 })
  // Абажур (конус с ръб)
  b.lathe(
    [
      [0.045, 0.14],
      [r * 0.45, 0.12],
      [r * 0.85, 0.04],
      [r, 0.0],
      [r - 0.012, 0.0],
      [r * 0.82, 0.032],
      [r * 0.42, 0.108],
      [0.038, 0.125],
    ],
    { at: [x, y + 0.0, z], segments: o.compact ? 14 : 20, color: shadeColor, surface: 'metal', ao: 0.15 },
  )
  // Светеща крушка (точно на зададената координата от LAMPS)
  b.sphere(0.065, { at: [x, y, z], segments: 10, color: o.glowColor ?? PALETTE.glowWarm, surface: 'glow', ao: 0 })
}

/** Дървено пале (1.2 × 0.8 м, h = 0.14 м). */
export function addPallet(b: SceneBuilder, at: Vec3, rotY = 0, compact = false) {
  b.group(at, [0, rotY, 0], () => {
    // 3 греди/трупчета
    for (const bx of [-0.52, 0, 0.52]) {
      if (compact) {
        b.box(0.11, 0.095, 0.8, { at: [bx, 0, 0], color: PALETTE.woodDark, surface: 'wood', tile: 0.8, ao: 0.28 })
      } else {
        for (const bz of [-0.34, 0, 0.34]) {
          b.box(0.11, 0.095, 0.12, { at: [bx, 0, bz], color: PALETTE.woodDark, surface: 'wood', tile: 0.6, ao: 0.3 })
        }
        b.box(0.11, 0.022, 0.8, { at: [bx, 0.095, 0], color: PALETTE.woodPallet, surface: 'wood', tile: 0.8, ao: 0.18 })
      }
    }
    const topY = compact ? 0.095 : 0.117
    const slats = compact ? 4 : 6
    for (let i = 0; i < slats; i += 1) {
      const bz = -0.34 + (i / (slats - 1)) * 0.68
      b.box(1.2, 0.023, 0.095, { at: [0, topY, bz], color: i % 2 ? PALETTE.woodPallet : PALETTE.woodCrate, surface: 'wood', tile: 0.9, ao: 0.14 })
    }
  })
}

/** Дървена каса с рамкови летви. */
export function addCrate(
  b: SceneBuilder,
  at: Vec3,
  size: Vec3,
  rotY = 0,
  o: { color?: string; trimColor?: string; chewed?: boolean; compact?: boolean } = {},
) {
  const [w, h, d] = size
  const col = o.color ?? PALETTE.woodCrate
  const trim = o.trimColor ?? PALETTE.woodWarm
  b.group(at, [0, rotY, 0], () => {
    if (o.chewed) {
      // Основен обем, оставен леко отстъпен в предния десен долен ъгъл (+X, +Z) за нагризан ефект
      b.box(w, h, d, { at: [0, 0, 0], color: col, surface: 'wood', tile: 0.8, ao: 0.28 })
      // Тъмна "нагризана" кухина + дървени трески около ъгъла
      b.sphere(0.085, { at: [w / 2 - 0.025, 0.075, d / 2 - 0.025], scale: [1.1, 0.9, 1.05], segments: 10, color: PALETTE.black, surface: 'matte', ao: 0 })
      b.box(0.09, 0.018, 0.04, { at: [w / 2 + 0.01, 0.005, d / 2 + 0.04], rot: [0, 0.5, 0.15], color: PALETTE.woodPine, surface: 'wood', ao: 0.15 })
      b.box(0.06, 0.012, 0.025, { at: [w / 2 + 0.07, 0.003, d / 2 - 0.03], rot: [0, -0.7, 0.05], color: PALETTE.woodPine, surface: 'wood', ao: 0.15 })
      b.box(0.045, 0.012, 0.02, { at: [w / 2 - 0.04, 0.003, d / 2 + 0.09], rot: [0, 1.1, 0.05], color: PALETTE.woodPine, surface: 'wood', ao: 0.15 })
    } else {
      b.box(w, h, d, { at: [0, 0, 0], color: col, surface: 'wood', tile: 0.8, ao: 0.28, round: o.compact ? 0 : 0.01 })
    }
    // Ъглови и хоризонтални летви
    const t = 0.028
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        b.box(t * 2, h, t * 2, {
          at: [sx * (w / 2 - t * 0.4), 0, sz * (d / 2 - t * 0.4)],
          color: trim,
          surface: 'wood',
          tile: 0.7,
          ao: 0.22,
        })
      }
    }
    if (!o.compact) {
      for (const sy of [0.03, h - 0.07]) {
        b.box(w + 0.02, 0.04, 0.025, { at: [0, sy, d / 2 + 0.004], color: trim, surface: 'wood', tile: 0.7, ao: 0.16 })
        b.box(w + 0.02, 0.04, 0.025, { at: [0, sy, -d / 2 - 0.004], color: trim, surface: 'wood', tile: 0.7, ao: 0.16 })
      }
      // Диагонална летва на предната стена
      const diag = Math.hypot(w - 0.08, h - 0.08)
      const angle = Math.atan2(h - 0.08, w - 0.08)
      b.box(diag, 0.042, 0.02, {
        at: [0, h / 2 - 0.021, d / 2 + 0.008],
        rot: [0, 0, angle],
        color: trim,
        surface: 'wood',
        ao: 0.12,
      })
    }
  })
}

/** Пълен чувал със зърно (зебло) с завързано гърло или легнал. */
export function addSack(
  b: SceneBuilder,
  at: Vec3,
  o: { rotY?: number; scale?: number; lying?: boolean; color?: string; compact?: boolean } = {},
) {
  const s = o.scale ?? 1
  const col = o.color ?? PALETTE.burlap
  b.group(at, [0, o.rotY ?? 0, 0], () => {
    if (o.lying) {
      b.sphere(0.24 * s, {
        at: [0, 0.15 * s, 0],
        scale: [1.55, 0.68, 1.05],
        segments: o.compact ? 10 : 14,
        color: col,
        surface: 'fabric',
        ao: 0.25,
      })
      // Зашит/завързан край
      b.box(0.08 * s, 0.1 * s, 0.34 * s, {
        at: [0.33 * s, 0.1 * s, 0],
        color: PALETTE.burlapDark,
        surface: 'fabric',
        round: o.compact ? 0 : 0.02,
        ao: 0.2,
      })
    } else {
      b.lathe(
        [
          [0.0, 0.0],
          [0.21 * s, 0.0],
          [0.26 * s, 0.14 * s],
          [0.25 * s, 0.36 * s],
          [0.2 * s, 0.56 * s],
          [0.1 * s, 0.66 * s],
          [0.08 * s, 0.72 * s],
          [0.13 * s, 0.8 * s],
          [0.0, 0.79 * s],
        ],
        { segments: o.compact ? 10 : 14, color: col, surface: 'fabric', ao: 0.26 },
      )
      // Връв около гърлото
      b.cylinder(0.095 * s, 0.095 * s, 0.03 * s, {
        at: [0, 0.68 * s, 0],
        segments: 10,
        color: PALETTE.woodDark,
        surface: 'fabric',
        ao: 0.1,
      })
    }
  })
}
