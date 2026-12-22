import { useEffect, useMemo } from 'react'

import { buildParts, seededRandom, type SceneBuilder, type Vec3 } from '../kit/builder'
import { Parts } from '../kit/Parts'
import { HOME, LAMPS, SPOTS } from '../missionLayout'
import { addFramedWindow, disposeParts, PALETTE } from '../props/kitHelpers'

/** Саксийно растение с новата повърхност `leaf`. */
function addPottedPlant(b: SceneBuilder, at: Vec3, scale = 1, compact = false) {
  b.group(at, [0, 0, 0], () => {
    b.lathe(
      [
        [0, 0],
        [0.16 * scale, 0],
        [0.23 * scale, 0.36 * scale],
        [0.245 * scale, 0.4 * scale],
        [0.245 * scale, 0.44 * scale],
        [0.21 * scale, 0.44 * scale],
        [0.2 * scale, 0.38 * scale],
        [0, 0.38 * scale],
      ],
      { segments: compact ? 12 : 18, color: PALETTE.terracotta, surface: 'matte', ao: 0.22 },
    )
    b.cylinder(0.2 * scale, 0.2 * scale, 0.03 * scale, {
      at: [0, 0.38 * scale, 0],
      segments: 12,
      color: PALETTE.homeWalnut,
      surface: 'matte',
      ao: 0,
    })
    const leafCount = compact ? 6 : 11
    for (let i = 0; i < leafCount; i += 1) {
      const ang = (i / leafCount) * Math.PI * 2 + (i % 2) * 0.22
      const tilt = 0.28 + (i % 3) * 0.22
      const len = (0.48 + (i % 3) * 0.14) * scale
      b.group([Math.cos(ang) * 0.05 * scale, 0.4 * scale, Math.sin(ang) * 0.05 * scale], [0, -ang, tilt], () => {
        b.sphere(0.11 * scale, {
          at: [0, len * 0.65, 0],
          scale: [0.44, len * 3.8, 1.05],
          segments: compact ? 8 : 10,
          color: i % 2 === 0 ? PALETTE.leafBright : PALETTE.sageMuted,
          surface: 'leaf',
          ao: 0.12,
        })
      })
    }
  })
}

/** Рамкирана абстрактна картина (без текст и лога). */
function addPainting(b: SceneBuilder, at: Vec3, rotY: number, w: number, h: number, accent: string, compact = false) {
  b.group(at, [0, rotY, 0], () => {
    b.box(w, h, 0.045, { at: [0, 0, 0], color: PALETTE.homeWalnut, surface: 'wood', round: compact ? 0 : 0.008, ao: 0.12 })
    b.box(w - 0.1, h - 0.1, 0.02, { at: [0, 0.05, 0.02], color: PALETTE.linen, surface: 'matte', ao: 0.04 })
    b.box((w - 0.16) * 0.52, (h - 0.18) * 0.65, 0.024, { at: [-w * 0.14, 0.09, 0.022], color: accent, surface: 'matte', ao: 0 })
    b.sphere(Math.min(w, h) * 0.16, {
      at: [w * 0.17, h * 0.62, 0.03],
      scale: [1, 1, 0.18],
      segments: 12,
      color: PALETTE.cushionMustard,
      surface: 'matte',
      ao: 0,
    })
  })
}

/** Завеси от двете страни на прозорец. */
function addCurtains(b: SceneBuilder, at: Vec3, rotY: number, winW: number, height: number, color: string, compact = false) {
  b.group(at, [0, rotY, 0], () => {
    b.cylinder(0.018, 0.018, winW + 0.72, {
      at: [(winW + 0.72) / 2, height + 0.12, 0.12],
      rot: [0, 0, Math.PI / 2],
      segments: 8,
      color: PALETTE.homeWalnut,
      surface: 'metal',
      ao: 0.05,
    })
    for (const side of [-1, 1]) {
      const cx = side * (winW / 2 + 0.18)
      const folds = compact ? 2 : 3
      for (let i = 0; i < folds; i += 1) {
        const fx = cx + (i - (folds - 1) / 2) * 0.11
        b.cylinder(0.068, 0.082, height + 0.1, {
          at: [fx, 0, 0.12 + (i % 2) * 0.022],
          segments: compact ? 8 : 12,
          color: i % 2 === 0 ? color : PALETTE.linenWarm,
          surface: 'fabric',
          ao: 0.16,
        })
      }
    }
  })
}

/** Скрин (орехово дърво) с чекмеджета и книга отгоре. */
function addDresser(b: SceneBuilder, at: Vec3, rotY: number, compact: boolean) {
  b.group(at, [0, rotY, 0], () => {
    for (const sx of [-0.46, 0.46]) {
      for (const sz of [-0.18, 0.18]) {
        b.box(0.06, 0.12, 0.06, { at: [sx, 0, sz], color: PALETTE.homeWalnut, surface: 'wood', ao: 0.2 })
      }
    }
    b.box(1.12, 0.72, 0.48, { at: [0, 0.12, 0], color: PALETTE.homeWalnut, surface: 'wood', round: compact ? 0 : 0.015, ao: 0.16 })
    b.box(1.16, 0.04, 0.52, { at: [0, 0.84, 0], color: PALETTE.woodWarm, surface: 'wood', round: compact ? 0 : 0.01, ao: 0.1 })
    for (let i = 0; i < 3; i += 1) {
      const dy = 0.18 + i * 0.22
      b.box(1.0, 0.18, 0.025, { at: [0, dy, 0.245], color: PALETTE.woodWarm, surface: 'wood', ao: 0.06 })
      for (const kx of [-0.22, 0.22]) {
        b.sphere(0.018, { at: [kx, dy + 0.09, 0.265], segments: 8, color: PALETTE.brass, surface: 'metal', ao: 0 })
      }
    }
    // Книга и малка ваза отгоре
    b.box(0.26, 0.045, 0.19, { at: [-0.24, 0.88, 0], rot: [0, 0.22, 0], color: PALETTE.homeBlueWall, surface: 'matte', ao: 0.08 })
    b.box(0.24, 0.035, 0.17, { at: [-0.22, 0.925, 0.02], rot: [0, -0.1, 0], color: PALETTE.terracotta, surface: 'matte', ao: 0.06 })
    b.cylinder(0.06, 0.075, 0.18, { at: [0.3, 0.88, -0.04], segments: compact ? 10 : 14, color: PALETTE.linen, surface: 'gloss', ao: 0.08 })
  })
}

/** Рафт с книги и саксийка за дневната. */
function addBookshelf(b: SceneBuilder, at: Vec3, rotY: number, compact: boolean) {
  b.group(at, [0, rotY, 0], () => {
    for (const sx of [-0.46, 0.46]) {
      b.box(0.04, 1.56, 0.34, { at: [sx, 0, 0], color: PALETTE.homeWalnut, surface: 'wood', ao: 0.2 })
    }
    b.box(0.96, 1.56, 0.025, { at: [0, 0, -0.16], color: PALETTE.woodBeam, surface: 'wood', ao: 0.15 })
    const shelfYs = [0.12, 0.54, 0.96, 1.38]
    for (const sy of shelfYs) {
      b.box(0.96, 0.032, 0.34, { at: [0, sy, 0], color: PALETTE.woodWarm, surface: 'wood', ao: 0.1 })
    }
    const bookColors = [PALETTE.homeSofaPetrol, PALETTE.terracotta, PALETTE.cushionMustard, PALETTE.homeBlueWall, PALETTE.homeShutterGreen]
    for (let s = 1; s < 3; s += 1) {
      const count = compact ? 3 : 5
      for (let i = 0; i < count; i += 1) {
        const bw = 0.055 + (i % 2) * 0.015
        const bh = 0.24 + ((i + s) % 3) * 0.035
        b.box(bw, bh, 0.2, {
          at: [-0.3 + i * 0.1, shelfYs[s] + 0.032, 0.02],
          color: bookColors[(i + s * 2) % bookColors.length],
          surface: 'matte',
          ao: 0.06,
        })
      }
    }
    // Малка висяща саксия на горния рафт
    b.cylinder(0.06, 0.075, 0.12, { at: [0.22, shelfYs[3] + 0.032, 0.02], segments: 10, color: PALETTE.terracotta, surface: 'matte', ao: 0.08 })
    b.sphere(0.08, { at: [0.22, shelfYs[3] + 0.2, 0.02], scale: [1.1, 0.9, 1.0], segments: 8, color: PALETTE.leafBright, surface: 'leaf', ao: 0.08 })
  })
}

export function HomeSet({ compact = false }: { compact?: boolean }) {
  const parts = useMemo(() => {
    const rand = seededRandom(404)
    return buildParts((b) => {
      const { width: W, depth: D, ceiling: H, ridge: R, door } = HOME
      const hw = W / 2 // 5
      const hd = D / 2 // 6
      const wallT = 0.24
      const slopeAng = Math.atan2(R - H, hw)
      const roofLen = Math.hypot(hw + 0.65, R - H + 0.15)

      // --- 1. ПОД И ТАВАН ---
      b.box(W + 0.5, 0.08, D + 0.5, { at: [0, -0.08, 0], color: PALETTE.concreteDark, surface: 'concrete', tile: 1.8, ao: 0.08 })
      b.plane(W - 0.1, D - 0.1, {
        rot: [-Math.PI / 2, 0, 0],
        at: [0, 0.006, 0],
        color: PALETTE.woodFloor,
        surface: 'wood',
        tile: 1.35,
        ao: 0,
      })
      b.box(W, 0.14, D, { at: [0, H, 0], color: '#ebe7e0', surface: 'plaster', tile: 2.0, ao: 0.06 })

      // --- 2. СТРАНИЧНИ СТЕНИ (отвън светлосива мазилка; отвътре спалня прашно синьо / дневна топла охра!) ---
      for (const side of [-1, 1]) {
        // Външна носеща стена (топла светлосива мазилка)
        b.box(wallT, H + 0.12, D, {
          at: [side * (hw - wallT / 2), 0, 0],
          color: PALETTE.homeExtStucco,
          surface: 'plaster',
          tile: 1.8,
          ao: 0.16,
        })
        // Вътрешна боядисана мазилка (различен ясен цвят за спалня и дневна!)
        const innerWallColor = side === 1 ? PALETTE.homeBlueWall : PALETTE.homeOchreWall
        b.box(0.024, H, D - wallT * 2, {
          at: [side * (hw - wallT - 0.012), 0, 0],
          color: innerWallColor,
          surface: 'plaster',
          tile: 2.0,
          ao: 0.14,
        })
        // Перваз до пода и корниз до тавана
        b.box(0.055, 0.12, D - wallT * 2, { at: [side * (hw - wallT - 0.025), 0, 0], color: PALETTE.homeWalnut, surface: 'wood', ao: 0.12 })
        b.box(0.08, 0.09, D - wallT * 2, { at: [side * (hw - wallT - 0.03), H - 0.09, 0], color: PALETTE.lightWarm, surface: 'plaster', ao: 0.05 })

        // Дневни странични прозорци с ТЪМНОЗЕЛЕНИ капаци отвън!
        for (const wz of [-2.4, 2.8]) {
          if (side === 1 && wz === 2.8) continue
          addFramedWindow(b, {
            at: [side * (hw - wallT / 2), 1.05, wz],
            rotY: side === 1 ? Math.PI / 2 : -Math.PI / 2,
            w: 1.5,
            h: 1.38,
            frameDepth: wallT + 0.18,
            frameColor: PALETTE.lightWarm,
            sillColor: PALETTE.concreteLight,
            glow: true,
            view: 'trees',
            shutters: true,
            shutterColor: PALETTE.homeShutterGreen,
            compact,
          })
          addCurtains(
            b,
            [side * (hw - wallT - 0.024), 0.15, wz],
            side === 1 ? -Math.PI / 2 : Math.PI / 2,
            1.5,
            2.35,
            side === 1 ? PALETTE.linen : PALETTE.curtain,
            compact,
          )
        }
      }

      // --- 3. ПРЕДНА (+Z = 6) И ЗАДНА (−Z = −6) ФАСАДА ---
      for (const side of [-1, 1]) {
        const zWall = side * (hd - wallT / 2)
        const gable: Array<[number, number]> = [
          [-hw, 0],
          [hw, 0],
          [hw, H + 0.12],
          [0, R],
          [-hw, H + 0.12],
        ]
        const doorHole: Array<[number, number]> = [
          [-door.w / 2, 0],
          [door.w / 2, 0],
          [door.w / 2, door.h],
          [-door.w / 2, door.h],
        ]
        b.extrude(gable, wallT, {
          at: [0, 0, zWall],
          holes: [doorHole],
          color: PALETTE.homeExtStucco,
          surface: 'plaster',
          tile: 1.8,
          ao: 0.16,
        })
        // Вътрешен цветен слой на предната/задната стена (ляво охра, дясно синьо-сиво)
        const segInnerW = hw - wallT - door.w / 2
        b.box(segInnerW, H, 0.022, {
          at: [-(door.w / 2 + segInnerW / 2), 0, zWall - side * (wallT / 2 + 0.011)],
          color: PALETTE.homeOchreWall,
          surface: 'plaster',
          ao: 0.12,
        })
        b.box(segInnerW, H, 0.022, {
          at: [door.w / 2 + segInnerW / 2, 0, zWall - side * (wallT / 2 + 0.011)],
          color: PALETTE.homeBlueSide,
          surface: 'plaster',
          ao: 0.12,
        })

        // Каменен цокъл отвън
        const segW = hw - door.w / 2
        for (const sx of [-1, 1]) {
          b.box(segW, 0.42, wallT + 0.08, {
            at: [sx * (door.w / 2 + segW / 2), 0, zWall + side * 0.02],
            color: PALETTE.concrete,
            surface: 'concrete',
            tile: 1.2,
            ao: 0.22,
          })
        }
        // Каса и перваз на вратата
        b.box(0.14, door.h + 0.1, wallT + 0.14, { at: [-door.w / 2 - 0.06, 0, zWall], color: PALETTE.homeWalnut, surface: 'wood', ao: 0.15 })
        b.box(0.14, door.h + 0.1, wallT + 0.14, { at: [door.w / 2 + 0.06, 0, zWall], color: PALETTE.homeWalnut, surface: 'wood', ao: 0.15 })
        b.box(door.w + 0.28, 0.15, wallT + 0.16, { at: [0, door.h, zWall], color: PALETTE.homeWalnut, surface: 'wood', ao: 0.14 })

        // Изтривалка пред вратата
        b.box(1.55, 0.016, 0.72, { at: [0, side === -1 ? 0.14 : 0.004, side * (hd + 0.56)], color: PALETTE.homeWalnut, surface: 'matte', ao: 0.08 })
        b.box(1.42, 0.02, 0.58, { at: [0, side === -1 ? 0.142 : 0.005, side * (hd + 0.56)], color: PALETTE.burlapDark, surface: 'fabric', ao: 0 })

        // Широко отворени крила навън (без прозиране!)
        const leafW = door.w / 2 - 0.04
        for (const sx of [-1, 1]) {
          b.group([sx * (door.w / 2 + 0.03), 0.02, zWall + side * (wallT / 2 + 0.09)], [0, -sx * side * 0.25, 0], () => {
            b.box(leafW, door.h - 0.06, 0.065, {
              at: [sx * (leafW / 2), 0, 0],
              color: PALETTE.homeShutterGreen,
              surface: 'wood',
              round: compact ? 0 : 0.012,
              ao: 0.16,
            })
            // Стъклени дневни филенки (вместо плътен оранжев правоъгълник!)
            b.box(leafW - 0.34, door.h * 0.52, 0.075, {
              at: [sx * (leafW / 2), door.h * 0.34, 0],
              color: PALETTE.skyMid,
              surface: 'glow',
              ao: 0,
            })
            b.box(0.05, 0.22, 0.1, { at: [sx * (leafW - 0.16), 1.04, side * 0.03], color: PALETTE.brass, surface: 'metal', ao: 0 })
          })
        }

        // Дневни фасадни прозорци с ТЪМНОЗЕЛЕНИ капаци отвън
        for (const wx of [-3.35, 3.35]) {
          addFramedWindow(b, {
            at: [wx, 1.05, zWall],
            rotY: side === 1 ? 0 : Math.PI,
            w: 1.45,
            h: 1.38,
            frameDepth: wallT + 0.18,
            frameColor: PALETTE.lightWarm,
            sillColor: PALETTE.concreteLight,
            glow: true,
            view: 'trees',
            shutters: true,
            shutterColor: PALETTE.homeShutterGreen,
            compact,
          })
        }
        // Мансарден прозорец във фронтона
        addFramedWindow(b, {
          at: [0, 3.55, side * (hd + 0.02)],
          rotY: side === 1 ? 0 : Math.PI,
          w: 1.25,
          h: 1.15,
          frameDepth: wallT + 0.14,
          frameColor: PALETTE.lightWarm,
          sillColor: PALETTE.concreteLight,
          glow: true,
          view: 'trees',
          shutters: true,
          shutterColor: PALETTE.homeShutterGreen,
          compact,
        })
        // Външни фенери над вратите
        for (const lx of [-1.72, 1.72]) {
          b.box(0.14, 0.06, 0.16, { at: [lx, 2.66, side * (hd + 0.12)], color: PALETTE.charcoal, surface: 'metal', ao: 0.08 })
          b.sphere(0.06, { at: [lx, 2.57, side * (hd + 0.12)], segments: 10, color: PALETTE.glowWarm, surface: 'glow', ao: 0 })
        }
      }

      // --- 4. ДВУСКАТЕН ПОКРИВ + КОМИН ---
      for (const side of [-1, 1]) {
        const cx = side * (hw / 2 + 0.28)
        const cy = (H + R) / 2 + 0.08
        b.box(roofLen, 0.2, D + 1.2, {
          at: [cx, cy, 0],
          rot: [0, 0, -side * slopeAng],
          color: PALETTE.homeRoofTile,
          surface: 'matte',
          tile: 1.2,
          ao: 0.14,
        })
        if (!compact) {
          for (let ri = 0; ri < 5; ri += 1) {
            const t = (ri + 0.5) / 5
            b.box(0.12, 0.06, D + 1.22, {
              at: [side * (t * hw + 0.12), R - t * (R - H) + 0.14, 0],
              rot: [0, 0, -side * slopeAng],
              color: '#7c3d28',
              surface: 'matte',
              ao: 0.06,
            })
          }
        }
        for (const gz of [-hd - 0.58, hd + 0.58]) {
          b.box(roofLen, 0.22, 0.08, {
            at: [cx, cy - 0.04, gz],
            rot: [0, 0, -side * slopeAng],
            color: PALETTE.homeWalnut,
            surface: 'wood',
            ao: 0.1,
          })
        }
        b.box(0.13, 0.11, D + 1.15, { at: [side * (hw + 0.58), H - 0.18, 0], color: PALETTE.metalDark, surface: 'metal', ao: 0.08 })
      }
      b.box(0.36, 0.16, D + 1.24, { at: [0, R + 0.14, 0], color: '#6b3221', surface: 'matte', ao: 0.06 })
      b.box(0.92, 2.35, 0.92, { at: [2.4, R - 1.15, -1.8], color: PALETTE.terracotta, surface: 'plaster', tile: 0.9, ao: 0.14 })
      b.box(1.12, 0.14, 1.12, { at: [2.4, R + 1.18, -1.8], color: PALETTE.concreteDark, surface: 'concrete', ao: 0.12 })
      b.cylinder(0.15, 0.17, 0.32, { at: [2.4, R + 1.32, -1.8], segments: 12, color: PALETTE.charcoal, surface: 'metal', ao: 0.08 })

      // --- 5. ЗАДНА ВЕРАНДА (z = −6 до −8.4, ФОН НА ФИНАЛА!) ---
      const porchD = 2.4
      const porchMidZ = -hd - porchD / 2
      const porchEdgeZ = -hd - porchD
      b.box(W + 0.2, 0.16, porchD + 0.2, {
        at: [0, -0.02, porchMidZ],
        color: PALETTE.woodWarm,
        surface: 'wood',
        tile: 1.1,
        round: compact ? 0 : 0.015,
        ao: 0.2,
      })
      b.box(3.8, 0.1, 0.45, { at: [0, -0.04, porchEdgeZ - 0.26], color: PALETTE.woodBeam, surface: 'wood', ao: 0.16 })
      b.box(W + 0.5, 0.14, porchD + 0.5, { at: [0, H - 0.04, porchMidZ - 0.1], rot: [-0.14, 0, 0], color: PALETTE.homeRoofTile, surface: 'matte', ao: 0.14 })
      b.box(W + 0.35, 0.2, 0.16, { at: [0, H - 0.26, porchEdgeZ + 0.08], color: PALETTE.homeWalnut, surface: 'wood', ao: 0.14 })

      for (const px of [-4.75, -1.95, 1.95, 4.75]) {
        b.box(0.32, 0.38, 0.32, { at: [px, 0.12, porchEdgeZ + 0.12], color: PALETTE.concrete, surface: 'concrete', ao: 0.2 })
        b.box(0.18, H - 0.72, 0.18, { at: [px, 0.5, porchEdgeZ + 0.12], color: PALETTE.lightWarm, surface: 'matte', ao: 0.12 })
      }
      // Пощенска кутия на лявата колона на верандата (без текст)
      b.box(0.28, 0.34, 0.12, { at: [-1.95, 1.32, porchEdgeZ + 0.02], color: PALETTE.homeShutterGreen, surface: 'metal', round: compact ? 0 : 0.012, ao: 0.1 })
      b.box(0.2, 0.025, 0.135, { at: [-1.95, 1.56, porchEdgeZ + 0.02], color: PALETTE.brass, surface: 'metal', ao: 0 })

      for (const side of [-1, 1]) {
        b.box(2.8, 0.075, 0.12, { at: [side * 3.35, 0.96, porchEdgeZ + 0.12], color: PALETTE.lightWarm, surface: 'matte', ao: 0.08 })
        b.box(2.8, 0.055, 0.08, { at: [side * 3.35, 0.26, porchEdgeZ + 0.12], color: PALETTE.lightWarm, surface: 'matte', ao: 0.1 })
        const balusters = compact ? 5 : 9
        for (let i = 0; i < balusters; i += 1) {
          b.box(0.05, 0.7, 0.05, { at: [side * (2.2 + (i / (balusters - 1)) * 2.3), 0.26, porchEdgeZ + 0.12], color: PALETTE.linen, surface: 'matte', ao: 0.08 })
        }
        b.box(0.12, 0.075, porchD, { at: [side * 4.75, 0.96, porchMidZ], color: PALETTE.lightWarm, surface: 'matte', ao: 0.08 })
        b.box(0.08, 0.055, porchD, { at: [side * 4.75, 0.26, porchMidZ], color: PALETTE.lightWarm, surface: 'matte', ao: 0.1 })
        addPottedPlant(b, [side * 2.45, 0.14, porchEdgeZ + 0.55], 0.95, compact)
      }

      // --- 6. СПАЛНЯ (дясно): легло на SPOTS.bed = [3.65, 0, 0.4] ---
      // Светъл едноцветен горен ръб и долен край на матрака (z = 0.1..1.2) за дървениците!
      const [bx, , bz] = SPOTS.bed
      b.group([bx, 0, bz], [0, 0, 0], () => {
        for (const sx of [-0.95, 0.95]) {
          for (const sz of [-0.82, 0.82]) {
            b.cylinder(0.036, 0.046, 0.2, { at: [sx, 0, sz], segments: 10, color: PALETTE.homeWalnut, surface: 'wood', ao: 0.22 })
          }
        }
        b.box(2.14, 0.2, 1.86, { at: [0, 0.14, 0], color: PALETTE.homeWalnut, surface: 'wood', round: compact ? 0 : 0.025, ao: 0.18 })
        // Тапицирана табла (при x = 4.67)
        b.box(0.11, 1.22, 1.9, { at: [1.02, 0.14, 0], color: PALETTE.homeWalnut, surface: 'wood', round: compact ? 0 : 0.025, ao: 0.16 })
        b.box(0.09, 0.9, 1.72, { at: [0.95, 0.38, 0], color: '#7890a6', surface: 'fabric', round: compact ? 0 : 0.04, ao: 0.12 })
        // Матрак (горен ръб ТОЧНО y = 0.55, СВЕТЪЛ и ЕДНОЦВЕТЕН — matte без шарка!)
        b.box(2.04, 0.22, 1.76, { at: [-0.02, 0.33, 0], color: '#f2efe9', surface: 'matte', round: compact ? 0 : 0.045, ao: 0.1 })
        // Тънък кант/кедър по ръба
        b.box(2.06, 0.018, 1.78, { at: [-0.02, 0.528, 0], color: PALETTE.homeBlueWall, surface: 'matte', ao: 0 })
        // Дебела завивка с меки гънки (прибрана към таблата, за да остави долния край z = 0.1..1.2 открит!)
        b.box(0.7, 0.14, 1.86, { at: [0.02, 0.49, 0], color: PALETTE.homeBlueSide, surface: 'fabric', round: compact ? 0 : 0.06, ao: 0.12 })
        if (!compact) {
          b.box(0.22, 0.16, 1.86, { at: [0.18, 0.5, 0], rot: [0, 0, -0.08], color: '#6b849c', surface: 'fabric', round: 0.055, ao: 0.08 })
        }
        b.box(0.32, 0.155, 1.88, { at: [0.34, 0.5, 0], rot: [0, 0, -0.06], color: PALETTE.linen, surface: 'matte', round: compact ? 0 : 0.045, ao: 0.06 })
        // Меко одеяло/плед (прашно теракот)
        b.box(0.28, 0.175, 1.9, { at: [-0.36, 0.495, 0], color: PALETTE.terracotta, surface: 'fabric', round: compact ? 0 : 0.05, ao: 0.08 })
        // Меки възглавници с кант
        for (const pz of [-0.46, 0.46]) {
          b.sphere(0.28, {
            at: [0.64, 0.62, pz],
            scale: [0.82, 0.36, 1.18],
            rot: [0, (rand() - 0.5) * 0.08, 0.22],
            segments: compact ? 10 : 16,
            color: PALETTE.linen,
            surface: 'fabric',
            ao: 0.1,
          })
        }
      })

      // Килимче до леглото
      b.box(0.85, 0.014, 1.35, { at: [2.15, 0.007, 1.35], color: PALETTE.homeBlueSide, surface: 'fabric', ao: 0 })
      b.box(0.72, 0.017, 1.2, { at: [2.15, 0.008, 1.35], color: PALETTE.linen, surface: 'matte', ao: 0 })

      // Нощни шкафчета (дясното държи лампата ТОЧНО на LAMPS.home[0] = [4.45, 0.95, 1.75]!)
      const addNightstand = (at: Vec3, withGlowLamp: boolean) => {
        b.group(at, [0, 0, 0], () => {
          b.box(0.48, 0.52, 0.52, { at: [0, 0.08, 0], color: PALETTE.homeWalnut, surface: 'wood', round: compact ? 0 : 0.018, ao: 0.18 })
          for (const sx of [-0.18, 0.18]) {
            for (const sz of [-0.2, 0.2]) {
              b.cylinder(0.024, 0.03, 0.09, { at: [sx, 0, sz], segments: 8, color: PALETTE.woodDark, surface: 'wood', ao: 0.2 })
            }
          }
          for (const dy of [0.16, 0.37]) {
            b.box(0.025, 0.16, 0.44, { at: [-0.245, dy, 0], color: PALETTE.woodWarm, surface: 'wood', ao: 0.08 })
            b.sphere(0.018, { at: [-0.265, dy + 0.08, 0], segments: 8, color: PALETTE.brass, surface: 'metal', ao: 0 })
          }
          b.cylinder(0.085, 0.105, 0.2, { at: [0, 0.6, 0], segments: compact ? 10 : 16, color: PALETTE.linenDark, surface: 'gloss', ao: 0.1 })
          b.cylinder(0.016, 0.016, 0.12, { at: [0, 0.8, 0], segments: 8, color: PALETTE.brass, surface: 'metal', ao: 0 })
          b.cylinder(0.11, 0.165, 0.22, {
            at: [0, 0.85, 0],
            segments: compact ? 12 : 18,
            color: withGlowLamp ? PALETTE.glowWarm : PALETTE.linen,
            surface: withGlowLamp ? 'glow' : 'fabric',
            ao: 0,
          })
        })
      }
      addNightstand([4.45, 0, 1.75], true)
      addNightstand([4.45, 0, -0.95], false)

      // Скрин с книга и ваза
      addDresser(b, [4.38, 0, -2.55], -Math.PI / 2, compact)

      // Картина над леглото
      addPainting(b, [hw - wallT - 0.036, 1.56, 0.4], -Math.PI / 2, 1.35, 0.78, PALETTE.terracotta, compact)

      // --- 7. ДНЕВНА (ляво): диван в тъмен петрол, светъл килим, ниска маса извън килима, рафт с книги ---
      // Светъл едноцветен килим на SPOTS.rug = [-2.3, 0, -2.4] (2.8 по Z × 2.2 по X) — без шарка в средата!
      const [rx, , rz] = SPOTS.rug
      b.box(2.2, 0.016, 2.8, { at: [rx, 0.008, rz], color: PALETTE.homeRugBorder, surface: 'fabric', ao: 0 })
      b.box(1.94, 0.02, 2.52, { at: [rx, 0.009, rz], color: PALETTE.homeRugCenter, surface: 'matte', ao: 0 })

      // Диван в ТЪМЕН ПЕТРОЛ на SPOTS.sofa = [-4.2, 0, -2.4]
      const [sfx, , sfz] = SPOTS.sofa
      b.group([sfx, 0, sfz], [0, 0, 0], () => {
        for (const sx of [-0.36, 0.36]) {
          for (const sz of [-1.04, 1.04]) {
            b.cylinder(0.025, 0.034, 0.12, { at: [sx, 0, sz], segments: 8, color: PALETTE.homeWalnut, surface: 'wood', ao: 0.2 })
          }
        }
        b.box(0.88, 0.24, 2.28, { at: [0, 0.12, 0], color: PALETTE.homeSofaPetrol, surface: 'fabric', round: compact ? 0 : 0.035, ao: 0.18 })
        b.box(0.24, 0.68, 2.28, { at: [-0.34, 0.26, 0], color: PALETTE.homeSofaPetrol, surface: 'fabric', round: compact ? 0 : 0.055, ao: 0.16 })
        for (const side of [-1, 1]) {
          b.box(0.86, 0.44, 0.2, { at: [0, 0.22, side * 1.06], color: PALETTE.homeSofaPetrol, surface: 'fabric', round: compact ? 0 : 0.05, ao: 0.16 })
        }
        for (let i = -1; i <= 1; i += 1) {
          b.box(0.68, 0.15, 0.63, {
            at: [0.06, 0.34, i * 0.65],
            color: PALETTE.homeSofaCushion,
            surface: 'fabric',
            round: compact ? 0 : 0.045,
            ao: 0.1,
          })
        }
        // Меки декоративни възглавнички (горчица и теракота)
        b.sphere(0.2, { at: [-0.14, 0.64, -0.78], scale: [0.55, 0.9, 0.95], rot: [0.1, 0.35, -0.25], segments: compact ? 8 : 14, color: PALETTE.cushionRust, surface: 'fabric', ao: 0.1 })
        b.sphere(0.19, { at: [-0.14, 0.63, 0.72], scale: [0.55, 0.9, 0.95], rot: [-0.08, -0.32, -0.24], segments: compact ? 8 : 14, color: PALETTE.cushionMustard, surface: 'fabric', ao: 0.1 })
      })

      // Ниска маса ИЗВЪН килима (килимът е z ∈ [-3.8, -1.0], масата е на z = -4.55!)
      b.group([-2.2, 0, -4.55], [0, 0.08, 0], () => {
        b.cylinder(0.46, 0.44, 0.042, { at: [0, 0.38, 0], segments: compact ? 14 : 22, color: PALETTE.homeWalnut, surface: 'wood', ao: 0.12 })
        for (let i = 0; i < 3; i += 1) {
          const ang = (i / 3) * Math.PI * 2 + 0.3
          b.cylinder(0.022, 0.018, 0.38, { at: [Math.cos(ang) * 0.28, 0, Math.sin(ang) * 0.28], segments: 8, color: PALETTE.woodDark, surface: 'wood', ao: 0.18 })
        }
        // Чаша върху масата
        b.cylinder(0.042, 0.036, 0.085, { at: [0.1, 0.422, 0.05], segments: 10, color: PALETTE.homeBlueSide, surface: 'gloss', ao: 0.08 })
      })

      // Картина на свободната охрена стена вляво
      addPainting(b, [-hw + wallT + 0.036, 1.48, 0.3], Math.PI / 2, 1.25, 0.8, PALETTE.homeSofaPetrol, compact)

      // Рафт с книги и саксийка (преден план отляво, далеч от коридора!)
      addBookshelf(b, [-4.38, 0, 2.05], Math.PI / 2, compact)

      // Легло за домашен любимец + купичка + играчка на SPOTS.petBed = [-3.8, 0, 0.3]
      const [pbx, , pbz] = SPOTS.petBed
      b.lathe(
        [
          [0, 0],
          [0.4, 0],
          [0.44, 0.06],
          [0.46, 0.16],
          [0.42, 0.22],
          [0.34, 0.22],
          [0.32, 0.08],
          [0, 0.08],
        ],
        { at: [pbx, 0, pbz], segments: compact ? 14 : 22, color: PALETTE.homeSofaPetrol, surface: 'fabric', ao: 0.2 },
      )
      b.cylinder(0.32, 0.32, 0.09, { at: [pbx, 0.01, pbz], segments: compact ? 12 : 18, color: PALETTE.cushionMustard, surface: 'fabric', ao: 0.1 })
      // Купичка за вода и топка-играчка
      b.lathe(
        [
          [0, 0],
          [0.1, 0],
          [0.125, 0.085],
          [0.115, 0.085],
          [0.095, 0.02],
          [0, 0.02],
        ],
        { at: [pbx + 0.62, 0, pbz + 0.22], segments: 12, color: PALETTE.metalLight, surface: 'metal', ao: 0.14 },
      )
      b.sphere(0.055, { at: [pbx + 0.45, 0.055, pbz - 0.35], segments: 10, color: PALETTE.terracotta, surface: 'matte', ao: 0.08 })

      // Лампион на LAMPS.home[1] = [-3.9, 1.5, -4.4]
      const [flx, fly, flz] = LAMPS.home[1]
      b.cylinder(0.18, 0.21, 0.045, { at: [flx, 0, flz], segments: compact ? 12 : 18, color: PALETTE.charcoal, surface: 'metal', ao: 0.2 })
      b.cylinder(0.02, 0.022, fly - 0.1, { at: [flx, 0.045, flz], segments: 10, color: PALETTE.brass, surface: 'metal', ao: 0.1 })
      b.cylinder(0.2, 0.24, 0.28, { at: [flx, fly - 0.14, flz], segments: compact ? 12 : 20, color: PALETTE.glowWarm, surface: 'glow', ao: 0 })
      b.cylinder(0.205, 0.205, 0.02, { at: [flx, fly + 0.14, flz], segments: 14, color: PALETTE.charcoal, surface: 'metal', ao: 0 })

      // Саксийни растения вътре (`leaf` повърхност!)
      addPottedPlant(b, [-4.22, 0, 3.85], 1.15, compact)
      if (!compact) addPottedPlant(b, [4.25, 0, -4.25], 1.05, compact)
    })
  }, [compact])

  useEffect(() => () => disposeParts(parts), [parts])

  return <Parts parts={parts} castShadow={!compact} receiveShadow={!compact} />
}
