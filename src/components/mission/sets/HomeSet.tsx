import { useEffect, useMemo } from 'react'

import { buildParts, seededRandom, type SceneBuilder, type Vec3 } from '../kit/builder'
import { Parts } from '../kit/Parts'
import { HOME, LAMPS, SPOTS } from '../missionLayout'
import { addFramedWindow, disposeParts, PALETTE } from '../props/kitHelpers'

/** Саксийно растение с приглушени маслинови/градински листа (без наситено зелено). */
function addPottedPlant(b: SceneBuilder, at: Vec3, scale = 1, compact = false) {
  b.group(at, [0, 0, 0], () => {
    // Теракотена саксия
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
      { segments: compact ? 12 : 18, color: PALETTE.terracotta, surface: 'matte', ao: 0.24 },
    )
    // Почва
    b.cylinder(0.2 * scale, 0.2 * scale, 0.03 * scale, {
      at: [0, 0.38 * scale, 0],
      segments: 12,
      color: PALETTE.woodDark,
      surface: 'matte',
      ao: 0,
    })
    // Листа
    const leafCount = compact ? 6 : 11
    for (let i = 0; i < leafCount; i += 1) {
      const ang = (i / leafCount) * Math.PI * 2 + (i % 2) * 0.2
      const tilt = 0.28 + (i % 3) * 0.2
      const len = (0.48 + (i % 3) * 0.14) * scale
      b.group([Math.cos(ang) * 0.05 * scale, 0.4 * scale, Math.sin(ang) * 0.05 * scale], [0, -ang, tilt], () => {
        b.sphere(0.11 * scale, {
          at: [0, len * 0.65, 0],
          scale: [0.42, len * 3.8, 1.05],
          segments: compact ? 8 : 10,
          color: i % 2 === 0 ? PALETTE.oliveMuted : PALETTE.sageMuted,
          surface: 'matte',
          ao: 0.12,
        })
      })
    }
  })
}

/** Рамкирана абстрактна картина (без текст и лога). */
function addPainting(b: SceneBuilder, at: Vec3, rotY: number, w: number, h: number, accent: string, compact = false) {
  b.group(at, [0, rotY, 0], () => {
    // Рамка
    b.box(w, h, 0.045, { at: [0, 0, 0], color: PALETTE.woodDark, surface: 'wood', round: compact ? 0 : 0.008, ao: 0.14 })
    // Платно
    b.box(w - 0.1, h - 0.1, 0.02, { at: [0, 0.05, 0.02], color: PALETTE.linen, surface: 'matte', ao: 0.04 })
    // Топли геометрични форми
    b.box((w - 0.16) * 0.52, (h - 0.18) * 0.65, 0.024, {
      at: [-w * 0.14, 0.09, 0.022],
      color: accent,
      surface: 'matte',
      ao: 0,
    })
    b.sphere(Math.min(w, h) * 0.16, {
      at: [w * 0.17, h * 0.62, 0.03],
      scale: [1, 1, 0.18],
      segments: 12,
      color: PALETTE.terracotta,
      surface: 'matte',
      ao: 0,
    })
  })
}

/** Завеси от двете страни на прозорец. */
function addCurtains(b: SceneBuilder, at: Vec3, rotY: number, winW: number, height: number, compact = false) {
  b.group(at, [0, rotY, 0], () => {
    // Корниз
    b.cylinder(0.018, 0.018, winW + 0.72, {
      at: [(winW + 0.72) / 2, height + 0.12, 0.12],
      rot: [0, 0, Math.PI / 2],
      segments: 8,
      color: PALETTE.woodDark,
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
          color: i % 2 === 0 ? PALETTE.curtain : PALETTE.linenWarm,
          surface: 'fabric',
          ao: 0.18,
        })
      }
    }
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
        tile: 1.3,
        ao: 0,
      })
      // Вътрешен таван (y = 2.9)
      b.box(W, 0.14, D, { at: [0, H, 0], color: PALETTE.plasterCream, surface: 'plaster', tile: 2.0, ao: 0.06 })

      // --- 2. СТРАНИЧНИ СТЕНИ (топла мазилка + первази + прозорци + завеси) ---
      for (const side of [-1, 1]) {
        b.box(wallT, H + 0.12, D, {
          at: [side * (hw - wallT / 2), 0, 0],
          color: PALETTE.plasterCream,
          surface: 'plaster',
          tile: 1.8,
          ao: 0.18,
        })
        // Перваз до пода и корниз до тавана
        b.box(0.055, 0.12, D - wallT * 2, {
          at: [side * (hw - wallT - 0.02), 0, 0],
          color: PALETTE.woodWarm,
          surface: 'wood',
          ao: 0.14,
        })
        b.box(0.08, 0.09, D - wallT * 2, {
          at: [side * (hw - wallT - 0.03), H - 0.09, 0],
          color: PALETTE.lightWarm,
          surface: 'plaster',
          ao: 0.06,
        })
        // Странични прозорци (светят топло И ОТВЪН, И ОТВЪТРЕ!)
        for (const wz of [-2.4, 2.8]) {
          if (side === 1 && wz === 2.8) continue // оставяме място над нощното шкафче
          addFramedWindow(b, {
            at: [side * (hw - wallT / 2), 1.05, wz],
            rotY: side === 1 ? Math.PI / 2 : -Math.PI / 2,
            w: 1.5,
            h: 1.38,
            frameDepth: wallT + 0.18,
            frameColor: PALETTE.lightWarm,
            sillColor: PALETTE.plasterCream,
            glow: true,
            glowColor: PALETTE.glowWindow,
            compact,
          })
          // Завеси от вътрешната страна
          addCurtains(b, [side * (hw - wallT - 0.01), 0.15, wz], side === 1 ? -Math.PI / 2 : Math.PI / 2, 1.5, 2.35, compact)
        }
      }

      // --- 3. ПРЕДНА (+Z = 6) И ЗАДНА (−Z = −6) ФАСАДА С ШИРОКО ОТВОРЕНИ ВРАТИ ---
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
          color: PALETTE.plasterCream,
          surface: 'plaster',
          tile: 1.8,
          ao: 0.18,
        })
        // Каменен цокъл отвън от двете страни на вратата
        const segW = hw - door.w / 2
        for (const sx of [-1, 1]) {
          b.box(segW, 0.42, wallT + 0.08, {
            at: [sx * (door.w / 2 + segW / 2), 0, zWall + side * 0.02],
            color: PALETTE.concreteLight,
            surface: 'concrete',
            tile: 1.2,
            ao: 0.24,
          })
        }
        // Каса и перваз на вратата
        b.box(0.14, door.h + 0.1, wallT + 0.14, { at: [-door.w / 2 - 0.06, 0, zWall], color: PALETTE.woodDark, surface: 'wood', ao: 0.16 })
        b.box(0.14, door.h + 0.1, wallT + 0.14, { at: [door.w / 2 + 0.06, 0, zWall], color: PALETTE.woodDark, surface: 'wood', ao: 0.16 })
        b.box(door.w + 0.28, 0.15, wallT + 0.16, { at: [0, door.h, zWall], color: PALETTE.woodDark, surface: 'wood', ao: 0.14 })

        // Две отворени врати, прибрани широко НАВЪН (не прозират през стената!)
        const leafW = door.w / 2 - 0.04
        for (const sx of [-1, 1]) {
          b.group([sx * (door.w / 2 + 0.03), 0.02, zWall + side * (wallT / 2 + 0.09)], [0, -sx * side * 0.25, 0], () => {
            b.box(leafW, door.h - 0.06, 0.065, {
              at: [sx * (leafW / 2), 0, 0],
              color: PALETTE.woodWarm,
              surface: 'wood',
              round: compact ? 0 : 0.012,
              ao: 0.18,
            })
            // Стъклена филенка (френска врата)
            b.box(leafW - 0.34, door.h * 0.56, 0.075, {
              at: [sx * (leafW / 2), door.h * 0.32, 0],
              color: PALETTE.glowWindow,
              surface: 'glow',
              ao: 0,
            })
            // Дръжка
            b.box(0.05, 0.22, 0.1, {
              at: [sx * (leafW - 0.16), 1.04, side * 0.03],
              color: PALETTE.brass,
              surface: 'metal',
              ao: 0,
            })
          })
        }

        // Прозорци от двете страни на фасадата (видими и ОТВЪН, и ОТВЪТРЕ!)
        for (const wx of [-3.35, 3.35]) {
          addFramedWindow(b, {
            at: [wx, 1.05, zWall],
            rotY: side === 1 ? 0 : Math.PI,
            w: 1.45,
            h: 1.38,
            frameDepth: wallT + 0.16,
            frameColor: PALETTE.woodDark,
            sillColor: PALETTE.lightWarm,
            glow: true,
            glowColor: PALETTE.glowWindow,
            compact,
          })
        }
        // Мансарден прозорец във фронтона
        addFramedWindow(b, {
          at: [0, 3.55, side * (hd + 0.02)],
          rotY: side === 1 ? 0 : Math.PI,
          w: 1.25,
          h: 1.15,
          frameDepth: wallT + 0.12,
          frameColor: PALETTE.woodDark,
          sillColor: PALETTE.lightWarm,
          glow: true,
          glowColor: PALETTE.glowSoft,
          compact,
        })
        // Външни фенери НАД отворените врати (не се пресичат с крилата!)
        for (const lx of [-1.72, 1.72]) {
          b.box(0.14, 0.06, 0.16, { at: [lx, 2.66, side * (hd + 0.12)], color: PALETTE.charcoal, surface: 'metal', ao: 0.08 })
          b.sphere(0.075, { at: [lx, 2.56, side * (hd + 0.12)], segments: 10, color: PALETTE.glowWarm, surface: 'glow', ao: 0 })
        }
      }

      // --- 4. ДВУСКАТЕН ПОКРИВ + КОМИН ---
      for (const side of [-1, 1]) {
        const cx = side * (hw / 2 + 0.28)
        const cy = (H + R) / 2 + 0.08
        b.box(roofLen, 0.2, D + 1.2, {
          at: [cx, cy, 0],
          rot: [0, 0, -side * slopeAng],
          color: '#7c4334', // топли керамични керемиди (теракота)
          surface: 'matte',
          tile: 1.2,
          ao: 0.16,
        })
        // Декоративни редове/ръбове на керемидите (само десктоп)
        if (!compact) {
          for (let ri = 0; ri < 5; ri += 1) {
            const t = (ri + 0.5) / 5
            const rx = side * (t * hw + 0.12)
            const ry = R - t * (R - H) + 0.14
            b.box(0.12, 0.06, D + 1.22, {
              at: [rx, ry, 0],
              rot: [0, 0, -side * slopeAng],
              color: '#633326',
              surface: 'matte',
              ao: 0.06,
            })
          }
        }
        // Челни дъски (fascia) и улуци
        for (const gz of [-hd - 0.58, hd + 0.58]) {
          b.box(roofLen, 0.22, 0.08, {
            at: [cx, cy - 0.04, gz],
            rot: [0, 0, -side * slopeAng],
            color: PALETTE.woodDark,
            surface: 'wood',
            ao: 0.1,
          })
        }
        b.box(0.13, 0.11, D + 1.15, { at: [side * (hw + 0.58), H - 0.18, 0], color: PALETTE.metalDark, surface: 'metal', ao: 0.08 })
      }
      // Билен капак
      b.box(0.36, 0.16, D + 1.24, { at: [0, R + 0.14, 0], color: '#542c22', surface: 'matte', ao: 0.06 })

      // Комин (тухлен/мазилка с шапка)
      b.box(0.92, 2.35, 0.92, { at: [2.4, R - 1.15, -1.8], color: PALETTE.terracotta, surface: 'plaster', tile: 0.9, ao: 0.16 })
      b.box(1.12, 0.14, 1.12, { at: [2.4, R + 1.18, -1.8], color: PALETTE.concreteDark, surface: 'concrete', ao: 0.12 })
      b.cylinder(0.15, 0.17, 0.32, { at: [2.4, R + 1.32, -1.8], segments: 12, color: PALETTE.charcoal, surface: 'metal', ao: 0.08 })

      // --- 5. ЗАДНА ВЕРАНДА (z = −6 до −8.4, ФОН НА ФИНАЛА!) ---
      const porchD = 2.4
      const porchMidZ = -hd - porchD / 2 // -7.2
      const porchEdgeZ = -hd - porchD // -8.4
      // Повдигнат дървен дек
      b.box(W + 0.2, 0.16, porchD + 0.2, {
        at: [0, -0.02, porchMidZ],
        color: PALETTE.woodWarm,
        surface: 'wood',
        tile: 1.1,
        round: compact ? 0 : 0.015,
        ao: 0.22,
      })
      // Стъпало пред верандата
      b.box(3.8, 0.1, 0.45, {
        at: [0, -0.04, porchEdgeZ - 0.26],
        color: PALETTE.woodBeam,
        surface: 'wood',
        ao: 0.18,
      })
      // Навес на верандата
      b.box(W + 0.5, 0.14, porchD + 0.5, {
        at: [0, H - 0.04, porchMidZ - 0.1],
        rot: [-0.14, 0, 0],
        color: '#7c4334',
        surface: 'matte',
        ao: 0.14,
      })
      // Челна греда на навеса
      b.box(W + 0.35, 0.2, 0.16, {
        at: [0, H - 0.26, porchEdgeZ + 0.08],
        color: PALETTE.woodDark,
        surface: 'wood',
        ao: 0.14,
      })
      // 4 дървени колони с каменни основи (оставят централния проход |x| < 1.85 напълно свободен!)
      for (const px of [-4.75, -1.95, 1.95, 4.75]) {
        b.box(0.32, 0.38, 0.32, { at: [px, 0.12, porchEdgeZ + 0.12], color: PALETTE.concrete, surface: 'concrete', ao: 0.22 })
        b.box(0.18, H - 0.72, 0.18, { at: [px, 0.5, porchEdgeZ + 0.12], color: PALETTE.lightWarm, surface: 'matte', ao: 0.14 })
      }
      // Парапет на верандата отляво и отдясно
      for (const side of [-1, 1]) {
        const railMidX = side * 3.35
        const railLen = 2.8
        b.box(railLen, 0.075, 0.12, { at: [railMidX, 0.96, porchEdgeZ + 0.12], color: PALETTE.lightWarm, surface: 'matte', ao: 0.1 })
        b.box(railLen, 0.055, 0.08, { at: [railMidX, 0.26, porchEdgeZ + 0.12], color: PALETTE.lightWarm, surface: 'matte', ao: 0.12 })
        const balusters = compact ? 5 : 9
        for (let i = 0; i < balusters; i += 1) {
          const bx = side * (2.2 + (i / (balusters - 1)) * 2.3)
          b.box(0.05, 0.7, 0.05, { at: [bx, 0.26, porchEdgeZ + 0.12], color: PALETTE.linen, surface: 'matte', ao: 0.1 })
        }
        // Страничен парапет
        b.box(0.12, 0.075, porchD, { at: [side * 4.75, 0.96, porchMidZ], color: PALETTE.lightWarm, surface: 'matte', ao: 0.1 })
        b.box(0.08, 0.055, porchD, { at: [side * 4.75, 0.26, porchMidZ], color: PALETTE.lightWarm, surface: 'matte', ao: 0.12 })
        // Саксии до стълбата
        addPottedPlant(b, [side * 2.45, 0.14, porchEdgeZ + 0.55], 0.95, compact)
      }

      // --- 6. ИНТЕРИОР ДЯСНО: ЛЕГЛО НА SPOTS.bed = [3.65, 0, 0.4] ---
      // Размер: 2.1 (по X) × 1.8 (по Z), табла при x = 4.75, горен ръб на матрака = 0.55!
      const [bx, , bz] = SPOTS.bed
      b.group([bx, 0, bz], [0, 0, 0], () => {
        // 4 дървени крака + масивна рамка
        for (const sx of [-0.95, 0.95]) {
          for (const sz of [-0.82, 0.82]) {
            b.box(0.09, 0.2, 0.09, { at: [sx, 0, sz], color: PALETTE.woodDark, surface: 'wood', ao: 0.25 })
          }
        }
        b.box(2.14, 0.2, 1.86, { at: [0, 0.14, 0], color: PALETTE.woodWarm, surface: 'wood', round: compact ? 0 : 0.02, ao: 0.2 })
        // Табла (при локален x = +1.05 => световен x = 3.65 + 1.05 = 4.70!)
        b.box(0.11, 1.18, 1.9, {
          at: [1.02, 0.14, 0],
          color: PALETTE.woodDark,
          surface: 'wood',
          round: compact ? 0 : 0.025,
          ao: 0.18,
        })
        b.box(0.08, 0.88, 1.72, {
          at: [0.96, 0.36, 0],
          color: PALETTE.sofaFabric,
          surface: 'fabric',
          round: compact ? 0 : 0.035,
          ao: 0.14,
        })
        // Матрак (горен ръб ТОЧНО y = 0.55!)
        b.box(2.04, 0.22, 1.76, {
          at: [-0.02, 0.33, 0],
          color: PALETTE.lightWarm,
          surface: 'fabric',
          round: compact ? 0 : 0.045,
          ao: 0.16,
        })
        // Видим шев/кедър (тънка кафяво-червена лента около ръба на матрака!)
        b.box(2.06, 0.02, 1.78, {
          at: [-0.02, 0.525, 0],
          color: PALETTE.cushionRust,
          surface: 'fabric',
          ao: 0,
        })
        b.box(2.06, 0.018, 1.78, {
          at: [-0.02, 0.36, 0],
          color: PALETTE.linenDark,
          surface: 'fabric',
          ao: 0,
        })
        // Отметната завивка (прибрана към таблата — долният край на матрака и шевът са открити за огледа)
        b.box(0.72, 0.14, 1.88, {
          at: [0, 0.49, 0],
          color: '#b49f8d',
          surface: 'fabric',
          round: compact ? 0 : 0.055,
          ao: 0.14,
        })
        // Отметнат горен кант от светъл лен
        b.box(0.32, 0.155, 1.89, {
          at: [0.32, 0.5, 0],
          rot: [0, 0, -0.06],
          color: PALETTE.linen,
          surface: 'fabric',
          round: compact ? 0 : 0.045,
          ao: 0.08,
        })
        // Червено-керемидено одеяло през края на леглото (малък цветен акцент)
        b.box(0.3, 0.175, 1.9, {
          at: [-0.38, 0.495, 0],
          color: PALETTE.cushionRust,
          surface: 'fabric',
          round: compact ? 0 : 0.04,
          ao: 0.1,
        })
        // 2 възглавници до таблата
        for (const pz of [-0.46, 0.46]) {
          b.box(0.46, 0.19, 0.68, {
            at: [0.64, 0.53, pz],
            rot: [0, (rand() - 0.5) * 0.08, 0.18],
            color: PALETTE.linen,
            surface: 'fabric',
            round: compact ? 0 : 0.075,
            ao: 0.14,
          })
        }
      })

      // Нощни шкафчета (дясното държи лампата на LAMPS.home[0] = [4.45, 0.95, 1.75]!)
      const addNightstand = (at: Vec3, withGlowLamp: boolean) => {
        b.group(at, [0, 0, 0], () => {
          b.box(0.48, 0.52, 0.52, { at: [0, 0.08, 0], color: PALETTE.woodWarm, surface: 'wood', round: compact ? 0 : 0.015, ao: 0.2 })
          for (const sx of [-0.18, 0.18]) {
            for (const sz of [-0.2, 0.2]) {
              b.box(0.05, 0.09, 0.05, { at: [sx, 0, sz], color: PALETTE.woodDark, surface: 'wood', ao: 0.22 })
            }
          }
          // Чекмеджета + дръжки
          for (const dy of [0.16, 0.37]) {
            b.box(0.025, 0.16, 0.44, { at: [-0.245, dy, 0], color: PALETTE.woodPine, surface: 'wood', ao: 0.08 })
            b.sphere(0.018, { at: [-0.265, dy + 0.08, 0], segments: 8, color: PALETTE.brass, surface: 'metal', ao: 0 })
          }
          // Нощна лампа (обща височина на крушката y = 0.95!)
          b.cylinder(0.09, 0.11, 0.2, { at: [0, 0.6, 0], segments: compact ? 10 : 16, color: PALETTE.linenDark, surface: 'gloss', ao: 0.12 })
          b.cylinder(0.016, 0.016, 0.12, { at: [0, 0.8, 0], segments: 8, color: PALETTE.brass, surface: 'metal', ao: 0 })
          // Абажур
          b.cylinder(0.11, 0.17, 0.24, {
            at: [0, 0.85, 0],
            segments: compact ? 12 : 18,
            color: withGlowLamp ? PALETTE.glowWarm : PALETTE.linen,
            surface: withGlowLamp ? 'glow' : 'fabric',
            ao: 0,
          })
        })
      }
      addNightstand([4.45, 0, 1.75], true) // ТОЧНО LAMPS.home[0] = [4.45, 0.95, 1.75]
      addNightstand([4.45, 0, -0.95], false)

      // Картина над леглото
      addPainting(b, [hw - wallT - 0.02, 1.52, 0.4], -Math.PI / 2, 1.35, 0.78, PALETTE.sageMuted, compact)

      // --- 7. ИНТЕРИОР ЛЯВО: ДИВАН, КИЛИМ, ЛЕГЛО ЗА ЛЮБИМЕЦ, ЛАМПИОН, РАСТЕНИЕ ---
      // Килим на SPOTS.rug = [-2.3, 0, -2.4] (2.8 по Z × 2.2 по X)
      const [rx, , rz] = SPOTS.rug
      b.box(2.2, 0.016, 2.8, { at: [rx, 0.008, rz], color: PALETTE.rugBorder, surface: 'fabric', ao: 0 })
      b.box(1.9, 0.02, 2.5, { at: [rx, 0.009, rz], color: PALETTE.rugBase, surface: 'fabric', tile: 0.8, ao: 0 })
      if (!compact) {
        b.box(1.2, 0.022, 1.8, { at: [rx, 0.01, rz], color: PALETTE.linenWarm, surface: 'fabric', ao: 0 })
      }

      // Диван на SPOTS.sofa = [-4.2, 0, -2.4] (до лявата стена, гледа към +X)
      const [sfx, , sfz] = SPOTS.sofa
      b.group([sfx, 0, sfz], [0, 0, 0], () => {
        // Крачета
        for (const sx of [-0.36, 0.36]) {
          for (const sz of [-1.04, 1.04]) {
            b.box(0.06, 0.12, 0.06, { at: [sx, 0, sz], color: PALETTE.woodDark, surface: 'wood', ao: 0.22 })
          }
        }
        // Основа + облегалка + подлакътници
        b.box(0.88, 0.24, 2.28, { at: [0, 0.12, 0], color: PALETTE.sofaFabric, surface: 'fabric', round: compact ? 0 : 0.03, ao: 0.2 })
        b.box(0.24, 0.68, 2.28, { at: [-0.34, 0.26, 0], color: PALETTE.sofaFabric, surface: 'fabric', round: compact ? 0 : 0.05, ao: 0.18 })
        for (const side of [-1, 1]) {
          b.box(0.86, 0.44, 0.2, { at: [0, 0.22, side * 1.06], color: PALETTE.sofaFabric, surface: 'fabric', round: compact ? 0 : 0.045, ao: 0.18 })
        }
        // 3 възглавници за сядане
        for (let i = -1; i <= 1; i += 1) {
          b.box(0.68, 0.15, 0.63, {
            at: [0.06, 0.34, i * 0.65],
            color: '#9c8e80',
            surface: 'fabric',
            round: compact ? 0 : 0.04,
            ao: 0.12,
          })
        }
        // Декоративни възглавнички (малък червен/теракотен акцент)
        b.box(0.18, 0.38, 0.38, {
          at: [-0.14, 0.5, -0.78],
          rot: [0.1, 0.35, -0.25],
          color: PALETTE.cushionRust,
          surface: 'fabric',
          round: compact ? 0 : 0.06,
          ao: 0.12,
        })
        b.box(0.18, 0.36, 0.36, {
          at: [-0.14, 0.5, 0.72],
          rot: [-0.08, -0.32, -0.24],
          color: PALETTE.cushionWarm,
          surface: 'fabric',
          round: compact ? 0 : 0.06,
          ao: 0.12,
        })
      })

      // Картина на свободната стена вляво (извън прозореца зад дивана!)
      addPainting(b, [-hw + wallT + 0.02, 1.48, 0.3], Math.PI / 2, 1.25, 0.8, PALETTE.woodWarm, compact)

      // Легло за домашен любимец на SPOTS.petBed = [-3.8, 0, 0.3]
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
        { at: [pbx, 0, pbz], segments: compact ? 14 : 22, color: PALETTE.linenDark, surface: 'fabric', ao: 0.22 },
      )
      b.cylinder(0.32, 0.32, 0.09, { at: [pbx, 0.01, pbz], segments: compact ? 12 : 18, color: PALETTE.cushionRust, surface: 'fabric', ao: 0.12 })

      // Лампион на LAMPS.home[1] = [-3.9, 1.5, -4.4]
      const [flx, fly, flz] = LAMPS.home[1]
      b.cylinder(0.18, 0.21, 0.045, { at: [flx, 0, flz], segments: compact ? 12 : 18, color: PALETTE.charcoal, surface: 'metal', ao: 0.2 })
      b.cylinder(0.02, 0.022, fly - 0.1, { at: [flx, 0.045, flz], segments: 10, color: PALETTE.brass, surface: 'metal', ao: 0.1 })
      // Абажур + светеща крушка ТОЧНО на [-3.9, 1.5, -4.4]
      b.cylinder(0.2, 0.24, 0.3, { at: [flx, fly - 0.15, flz], segments: compact ? 12 : 20, color: PALETTE.glowWarm, surface: 'glow', ao: 0 })
      b.cylinder(0.205, 0.205, 0.02, { at: [flx, fly + 0.145, flz], segments: 14, color: PALETTE.charcoal, surface: 'metal', ao: 0 })

      // Саксийни растения вътре
      addPottedPlant(b, [-4.22, 0, 3.65], 1.15, compact)
      if (!compact) {
        addPottedPlant(b, [4.25, 0, -4.25], 1.05, compact)
      }

      // Малък нисък шкаф / пейка до входа отляво (обогатява предния ъгъл, далеч от коридора!)
      if (!compact) {
        b.group([-4.15, 0, 2.25], [0, Math.PI / 2, 0], () => {
          b.box(1.1, 0.44, 0.42, { at: [0, 0.08, 0], color: PALETTE.woodWarm, surface: 'wood', round: 0.015, ao: 0.2 })
          for (const lx of [-0.46, 0.46]) {
            b.box(0.06, 0.1, 0.34, { at: [lx, 0, 0], color: PALETTE.woodDark, surface: 'wood', ao: 0.2 })
          }
          // Кутия с червен акцент
          b.box(0.32, 0.18, 0.26, { at: [-0.26, 0.52, 0], color: PALETTE.linen, surface: 'matte', ao: 0.1 })
          b.box(0.33, 0.04, 0.27, { at: [-0.26, 0.68, 0], color: PALETTE.red, surface: 'matte', ao: 0.05 })
        })
      }
    })
  }, [compact])

  useEffect(() => () => disposeParts(parts), [parts])

  return <Parts parts={parts} castShadow={!compact} receiveShadow={!compact} />
}
