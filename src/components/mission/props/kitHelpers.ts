import type { BuiltPart, SceneBuilder, Vec3 } from '../kit/builder'
import type { Surface } from '../kit/surfaces'

/** Гладък панел за лого на двете страни на ServiceVan (без ивици, лайсни и дръжки). */
export const VAN_LOGO_PANEL = {
  x: 1.03,
  y: 1.25,
  z: 0.7,
  width: 1.5,
  height: 1.1,
} as const

/** Обща палитра за Задание 7: ясни, различими цветове за всяка среда (контраст за белите техници и тъмните вредители). */
export const PALETTE = {
  // Основни акценти
  red: '#c80f0f',
  redDark: '#960d0d',
  black: '#171717',
  charcoal: '#262422',
  graphite: '#3a3734',
  lightWarm: '#f4f1ec',
  vanWhite: '#f0ece6',
  vanShade: '#d5cfc7',

  // Общи мазилки и бетон
  plasterWarm: '#e6dfd5',
  plasterCream: '#eee8df',
  plasterAged: '#d2cabf',
  plasterPanel: '#c4cbd1',
  plasterPanelDark: '#9fa8b0',
  concrete: '#a8a9a5',
  concreteDark: '#7c7e7a',
  concreteLight: '#c4c7c4',
  tileFloor: '#e5e2dc',
  tileDark: '#8e8a84',

  // --- Среда 1: ФЕРМА И СКЛАД ---
  farmWoodHoney: '#b88248',
  farmWoodWarm: '#9e6a37',
  farmWoodDark: '#674223',
  farmPlinthGreen: '#7b927a',
  farmRackGreen: '#2f4e3c',
  farmGalvanized: '#b6bec2',
  farmFloor: '#cbc4b5', // светъл, спокоен под за добра видимост на мишките

  // --- Среда 2: БЛОК (ВХОД) ---
  blockDadoGreen: '#68826d', // мътнозелен цокъл до 1.4 м
  blockWallGrey: '#cdd4da', // светлосиво горе
  blockShaftLight: '#c9d0d6', // светъл гръб на шахтата за контраст на хлебарките!
  blockMailboxBlue: '#3b6c9c', // сини пощенски кутии
  blockTerrazzo: '#c3c8cc',
  blockTerrazzoBorder: '#8d969e',

  // --- Среда 2: БЛОК (КУХНЯ) ---
  kitchenCabinetGreen: '#5a7b64', // градинско зелено
  kitchenCabinetShade: '#4a6853',
  kitchenWallBlueGrey: '#6e8599', // синьо-сива стена
  kitchenCounterWhite: '#f0ede7', // бял плот
  kitchenBacksplash: '#e2e7ea', // светъл фаянс
  kitchenFloorLight: '#d8b79e', // спокойна светла теракота (добра за мравки!)
  kitchenFloorWarm: '#c89678',

  // --- Среда 3: КЪЩА (СПАЛНЯ, ДНЕВНА, ОТВЪН) ---
  homeBlueWall: '#5b7996', // прашно синьо зад леглото
  homeBlueSide: '#869db2', // по-меко синьо-сиво
  homeOchreWall: '#c99056', // топла охра/горчица за дневната
  homeSofaPetrol: '#2a5664', // диван в тъмен петрол
  homeSofaCushion: '#356675',
  homeRugCenter: '#eeeae2', // светла спокойна среда за бълхите
  homeRugBorder: '#2a5664',
  homeWalnut: '#5c3c24', // орехово дърво
  homeExtStucco: '#d2d7dc', // топла светлосива фасадна мазилка
  homeShutterGreen: '#2e513f', // тъмнозелени капаци
  homeRoofTile: '#9e5137', // керемиди

  // Дървесина (обща)
  woodDark: '#563922',
  woodBeam: '#6d472b',
  woodBarn: '#a4703e',
  woodWarm: '#a67649',
  woodFloor: '#b68557',
  woodPine: '#cca576',
  woodCrate: '#c29968',
  woodPallet: '#af8a5d',

  // Текстил и естествени материали
  straw: '#dbb972',
  strawDark: '#bf9b54',
  grain: '#e2c57e',
  grainDark: '#c4a459',
  burlap: '#c9af84',
  burlapDark: '#a0875d',
  linen: '#efebe4',
  linenWarm: '#e0d6c8',
  linenDark: '#bfb4a5',
  terracotta: '#b86846',
  rugBase: '#ece7de',
  rugBorder: '#2e5662',
  sofaFabric: '#2c5866',
  cushionWarm: '#e8decb',
  cushionRust: '#b0513f',
  cushionMustard: '#d49d4a',
  curtain: '#e9e2d6',

  // Метали и растения
  metalDark: '#3f4244',
  metalMid: '#73797e',
  metalLight: '#b8bfc4',
  brass: '#c49d52',
  copper: '#b06944',
  oliveMuted: '#58704f',
  sageMuted: '#728c68',
  leafBright: '#4d7649',
  slateMuted: '#63717d',

  // Дневни прозорци (небе + силует)
  skyTop: '#7cb5e4',
  skyMid: '#aed4ef',
  skyLow: '#deecf5',
  silhouetteTree: '#567554',
  silhouetteBlock: '#7a8a99',

  // Светлини (surface: 'glow', по-компактни и топли)
  glowWarm: '#ffdca6',
  glowWindow: '#b9daf0',
  glowSoft: '#ffe6bd',
  glowHeadlight: '#fff4df',
  glowTail: '#ff2b1e',
  glowAmber: '#ffad3d',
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
  o: { color: string; surface?: Surface; segments?: number; ao?: number; tile?: number },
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
  o: { color: string; surface?: Surface; segments?: number; ao?: number; tile?: number },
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

/**
 * Дневен прозорец: рамка, перваз, делители, бледосиньо небе с преливане отгоре надолу,
 * силует на дървета или съседен блок отвън, лек отблясък и по избор външни капаци.
 * Пробива през дебелината на стената, за да се вижда и отвън, и отвътре.
 */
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
    view?: 'trees' | 'block' | 'dark'
    shutters?: boolean
    shutterColor?: string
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
    frameColor = PALETTE.lightWarm,
    sillColor = PALETTE.lightWarm,
    glow = true,
    view = 'trees',
    shutters = false,
    shutterColor = PALETTE.homeShutterGreen,
    mullions = true,
    sill = true,
    compact = false,
  } = opts
  const ft = 0.068
  const innerW = w - ft * 1.6
  const innerH = h - ft * 1.6
  const paneD = Math.max(0.03, frameDepth - 0.05)

  b.group(at, [0, rotY, 0], () => {
    if (glow && view !== 'dark') {
      // Дневна небесна преливка на 3 ивици (видима и отвътре, и отвън)
      const h1 = innerH * 0.34
      const h2 = innerH * 0.34
      const h3 = innerH - h1 - h2
      b.box(innerW, h3, paneD, { at: [0, ft * 0.8 + h1 + h2, 0], color: PALETTE.skyTop, surface: 'glow', ao: 0 })
      b.box(innerW, h2, paneD, { at: [0, ft * 0.8 + h1, 0], color: PALETTE.skyMid, surface: 'glow', ao: 0 })
      b.box(innerW, h1, paneD, { at: [0, ft * 0.8, 0], color: PALETTE.skyLow, surface: 'glow', ao: 0 })

      // Силует отвън (дървета или съседен блок) — само на десктоп или просто тяло на телефон
      if (!compact) {
        if (view === 'trees') {
          b.sphere(innerW * 0.24, {
            at: [-innerW * 0.26, ft * 0.8 + innerH * 0.14, 0],
            scale: [1.1, 0.8, Math.max(0.3, paneD * 1.6)],
            segments: 8,
            color: PALETTE.silhouetteTree,
            surface: 'matte',
            ao: 0,
          })
          b.sphere(innerW * 0.28, {
            at: [innerW * 0.24, ft * 0.8 + innerH * 0.18, 0],
            scale: [1.15, 0.88, Math.max(0.3, paneD * 1.6)],
            segments: 8,
            color: PALETTE.oliveMuted,
            surface: 'matte',
            ao: 0,
          })
          b.box(innerW, innerH * 0.11, paneD + 0.008, {
            at: [0, ft * 0.8, 0],
            color: PALETTE.silhouetteTree,
            surface: 'matte',
            ao: 0,
          })
        } else {
          // Силует на съседен блок
          b.box(innerW * 0.42, innerH * 0.48, paneD + 0.008, {
            at: [-innerW * 0.24, ft * 0.8, 0],
            color: PALETTE.silhouetteBlock,
            surface: 'matte',
            ao: 0,
          })
          b.box(innerW * 0.34, innerH * 0.32, paneD + 0.008, {
            at: [innerW * 0.26, ft * 0.8, 0],
            color: '#91a0ad',
            surface: 'matte',
            ao: 0,
          })
        }
        // Тънък диагонален отблясък
        b.box(0.08, innerH * 0.92, paneD + 0.012, {
          at: [-innerW * 0.18, ft * 0.8 + innerH * 0.04, 0],
          rot: [0, 0, -0.35],
          color: '#f2f8fc',
          surface: 'glass',
          ao: 0,
        })
      }
    } else {
      // Неосветен/тъмен прозорец (отвън на панелен блок)
      b.box(innerW, innerH, paneD, {
        at: [0, ft * 0.8, 0],
        color: '#465868',
        surface: 'gloss',
        ao: 0,
      })
    }

    // Външна рамка
    b.box(w, ft, frameDepth, { at: [0, 0, 0], color: frameColor, surface: 'matte', ao: 0.12 })
    b.box(w, ft, frameDepth, { at: [0, h - ft, 0], color: frameColor, surface: 'matte', ao: 0.1 })
    b.box(ft, h - ft * 2, frameDepth, { at: [-w / 2 + ft / 2, ft, 0], color: frameColor, surface: 'matte', ao: 0.12 })
    b.box(ft, h - ft * 2, frameDepth, { at: [w / 2 - ft / 2, ft, 0], color: frameColor, surface: 'matte', ao: 0.12 })

    // Делители (видни от двете страни)
    if (mullions && !compact) {
      b.box(0.036, h - ft * 2, paneD + 0.03, { at: [0, ft, 0], color: frameColor, surface: 'matte', ao: 0.06 })
      b.box(w - ft * 2, 0.036, paneD + 0.03, { at: [0, h * 0.58, 0], color: frameColor, surface: 'matte', ao: 0.06 })
    }

    // Перваз
    if (sill) {
      b.box(w + 0.18, 0.065, frameDepth + 0.14, {
        at: [0, -0.055, 0.03],
        color: sillColor,
        surface: 'concrete',
        round: compact ? 0 : 0.012,
        ao: 0.18,
      })
    }

    // Външни декоративни капаци (например за къщата)
    if (shutters) {
      const shW = Math.min(0.46, w * 0.34)
      for (const side of [-1, 1]) {
        const sx = side * (w / 2 + shW / 2 + 0.03)
        b.box(shW, h - 0.04, 0.045, {
          at: [sx, 0.02, frameDepth / 2 + 0.015],
          color: shutterColor,
          surface: 'wood',
          round: compact ? 0 : 0.01,
          ao: 0.16,
        })
        if (!compact) {
          for (let li = 0; li < 5; li += 1) {
            b.box(shW - 0.08, 0.032, 0.056, {
              at: [sx, 0.16 + li * ((h - 0.34) / 4), frameDepth / 2 + 0.018],
              color: '#223e30',
              surface: 'matte',
              ao: 0,
            })
          }
        }
      }
    }
  })
}

/** Висяща индустриална/битова лампа с по-малко топло петно (`glow`). Без реални светлини! */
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
  b.cylinder(0.06, 0.075, 0.035, { at: [x, ceilingY - 0.035, z], segments: 12, color: shadeColor, surface: 'metal', ao: 0.1 })
  b.cylinder(0.012, 0.012, cordLen, { at: [x, y + 0.12, z], segments: 8, color: PALETTE.black, surface: 'matte', ao: 0 })
  b.cylinder(0.035, 0.048, 0.08, { at: [x, y + 0.07, z], segments: 12, color: shadeColor, surface: 'metal', ao: 0.1 })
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
    { at: [x, y, z], segments: o.compact ? 14 : 20, color: shadeColor, surface: 'metal', ao: 0.15 },
  )
  // По-малка и по-елегантна крушка (точно на зададената координата от LAMPS)
  b.sphere(0.048, { at: [x, y - 0.01, z], segments: 10, color: o.glowColor ?? PALETTE.glowWarm, surface: 'glow', ao: 0 })
}

/** Дървено пале (1.2 × 0.8 м, h = 0.14 м), по избор с лента за стягане. */
export function addPallet(b: SceneBuilder, at: Vec3, rotY = 0, compact = false, strapped = false) {
  b.group(at, [0, rotY, 0], () => {
    for (const bx of [-0.52, 0, 0.52]) {
      if (compact) {
        b.box(0.11, 0.095, 0.8, { at: [bx, 0, 0], color: PALETTE.farmWoodDark, surface: 'wood', tile: 0.8, ao: 0.26 })
      } else {
        for (const bz of [-0.34, 0, 0.34]) {
          b.box(0.11, 0.095, 0.12, { at: [bx, 0, bz], color: PALETTE.farmWoodDark, surface: 'wood', tile: 0.6, ao: 0.28 })
        }
        b.box(0.11, 0.022, 0.8, { at: [bx, 0.095, 0], color: PALETTE.woodPallet, surface: 'wood', tile: 0.8, ao: 0.16 })
      }
    }
    const topY = compact ? 0.095 : 0.117
    const slats = compact ? 4 : 6
    for (let i = 0; i < slats; i += 1) {
      const bz = -0.34 + (i / (slats - 1)) * 0.68
      b.box(1.2, 0.023, 0.095, { at: [0, topY, bz], color: i % 2 ? PALETTE.woodPallet : PALETTE.woodCrate, surface: 'wood', tile: 0.9, ao: 0.12 })
    }
    if (strapped && !compact) {
      for (const sx of [-0.32, 0.32]) {
        b.box(0.02, 0.028, 0.82, { at: [sx, topY + 0.022, 0], color: PALETTE.farmRackGreen, surface: 'matte', ao: 0 })
      }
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
  const trim = o.trimColor ?? PALETTE.farmWoodWarm
  b.group(at, [0, rotY, 0], () => {
    if (o.chewed) {
      b.box(w, h, d, { at: [0, 0, 0], color: col, surface: 'wood', tile: 0.8, ao: 0.25 })
      b.sphere(0.085, { at: [w / 2 - 0.025, 0.075, d / 2 - 0.025], scale: [1.1, 0.9, 1.05], segments: 10, color: PALETTE.black, surface: 'matte', ao: 0 })
      b.box(0.09, 0.018, 0.04, { at: [w / 2 + 0.01, 0.005, d / 2 + 0.04], rot: [0, 0.5, 0.15], color: PALETTE.woodPine, surface: 'wood', ao: 0.14 })
      b.box(0.06, 0.012, 0.025, { at: [w / 2 + 0.07, 0.003, d / 2 - 0.03], rot: [0, -0.7, 0.05], color: PALETTE.woodPine, surface: 'wood', ao: 0.14 })
    } else {
      b.box(w, h, d, { at: [0, 0, 0], color: col, surface: 'wood', tile: 0.8, ao: 0.25, round: o.compact ? 0 : 0.012 })
    }
    const t = 0.028
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        b.box(t * 2, h, t * 2, {
          at: [sx * (w / 2 - t * 0.4), 0, sz * (d / 2 - t * 0.4)],
          color: trim,
          surface: 'wood',
          tile: 0.7,
          ao: 0.2,
        })
      }
    }
    if (!o.compact) {
      for (const sy of [0.03, h - 0.07]) {
        b.box(w + 0.02, 0.04, 0.025, { at: [0, sy, d / 2 + 0.004], color: trim, surface: 'wood', tile: 0.7, ao: 0.14 })
        b.box(w + 0.02, 0.04, 0.025, { at: [0, sy, -d / 2 - 0.004], color: trim, surface: 'wood', tile: 0.7, ao: 0.14 })
      }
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

/** Пълен чувал със зърно (зебло) с гънки, завързано гърло и етикет без текст. */
export function addSack(
  b: SceneBuilder,
  at: Vec3,
  o: { rotY?: number; scale?: number; lying?: boolean; color?: string; label?: boolean; compact?: boolean } = {},
) {
  const s = o.scale ?? 1
  const col = o.color ?? PALETTE.burlap
  b.group(at, [0, o.rotY ?? 0, 0], () => {
    if (o.lying) {
      b.sphere(0.24 * s, {
        at: [0, 0.15 * s, 0],
        scale: [1.55, 0.68, 1.05],
        segments: o.compact ? 10 : 16,
        color: col,
        surface: 'fabric',
        ao: 0.24,
      })
      // Зашит/завързан край и шев
      b.box(0.08 * s, 0.1 * s, 0.34 * s, {
        at: [0.33 * s, 0.1 * s, 0],
        color: PALETTE.burlapDark,
        surface: 'fabric',
        round: o.compact ? 0 : 0.02,
        ao: 0.18,
      })
      if (o.label && !o.compact) {
        b.box(0.18 * s, 0.012 * s, 0.14 * s, { at: [0, 0.29 * s, 0.04 * s], color: PALETTE.farmRackGreen, surface: 'matte', ao: 0 })
      }
    } else {
      // Леки гънки по височината на чувала
      b.lathe(
        [
          [0.0, 0.0],
          [0.215 * s, 0.0],
          [0.265 * s, 0.11 * s],
          [0.252 * s, 0.24 * s],
          [0.262 * s, 0.36 * s],
          [0.228 * s, 0.49 * s],
          [0.19 * s, 0.59 * s],
          [0.095 * s, 0.67 * s],
          [0.082 * s, 0.72 * s],
          [0.135 * s, 0.8 * s],
          [0.0, 0.79 * s],
        ],
        { segments: o.compact ? 10 : 16, color: col, surface: 'fabric', ao: 0.24 },
      )
      // Връв около гърлото
      b.cylinder(0.096 * s, 0.096 * s, 0.032 * s, {
        at: [0, 0.68 * s, 0],
        segments: 10,
        color: PALETTE.farmWoodDark,
        surface: 'fabric',
        ao: 0.1,
      })
      // Етикет без текст
      if (o.label && !o.compact) {
        b.box(0.15 * s, 0.12 * s, 0.025 * s, { at: [0, 0.3 * s, 0.245 * s], color: PALETTE.lightWarm, surface: 'matte', ao: 0 })
        b.box(0.13 * s, 0.035 * s, 0.028 * s, { at: [0, 0.37 * s, 0.247 * s], color: PALETTE.farmRackGreen, surface: 'matte', ao: 0 })
      }
    }
  })
}
