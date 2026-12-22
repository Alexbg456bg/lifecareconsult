import { useEffect, useMemo } from 'react'

import { buildParts, seededRandom, type SceneBuilder, type Vec3 } from '../kit/builder'
import { Parts } from '../kit/Parts'
import { FARM, LAMPS, SPOTS } from '../missionLayout'
import { addCrate, addFramedWindow, addPallet, addPendantLamp, addSack, cylX, cylZ, disposeParts, PALETTE } from '../props/kitHelpers'

/** Метален стелаж за склад. */
function addMetalRack(b: SceneBuilder, at: Vec3, rotY: number, w: number, h: number, d: number, compact: boolean) {
  b.group(at, [0, rotY, 0], () => {
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        b.box(0.055, h, 0.055, {
          at: [sx * (w / 2 - 0.03), 0, sz * (d / 2 - 0.03)],
          color: PALETTE.metalDark,
          surface: 'metal',
          ao: 0.25,
        })
      }
    }
    const levels = [0.22, 1.05, 1.88, 2.7]
    for (const ly of levels) {
      b.box(w, 0.04, d, { at: [0, ly, 0], color: PALETTE.metalMid, surface: 'metal', ao: 0.14 })
    }
    if (!compact) {
      // Диагонална разпънка отзад
      const len = Math.hypot(w - 0.1, h - 0.4)
      const ang = Math.atan2(h - 0.4, w - 0.1)
      b.box(len, 0.025, 0.02, {
        at: [0, h / 2, -d / 2 + 0.02],
        rot: [0, 0, ang],
        color: PALETTE.metalDark,
        surface: 'metal',
        ao: 0.08,
      })
    }
  })
}

/** Бали слама с канап. */
function addHayBale(b: SceneBuilder, at: Vec3, rotY: number, scale: Vec3 = [1, 1, 1], compact = false) {
  const [sx, sy, sz] = scale
  const w = 1.05 * sx
  const h = 0.52 * sy
  const d = 0.62 * sz
  b.group(at, [0, rotY, 0], () => {
    b.box(w, h, d, {
      at: [0, 0, 0],
      color: PALETTE.straw,
      surface: 'fabric',
      round: compact ? 0 : 0.055,
      tile: 0.75,
      ao: 0.26,
    })
    // Канап за стягане
    for (const tx of [-w * 0.24, w * 0.24]) {
      b.box(0.022, h + 0.015, d + 0.015, {
        at: [tx, -0.005, 0],
        color: PALETTE.woodDark,
        surface: 'matte',
        ao: 0.1,
      })
    }
  })
}

/** Метално ведро с дръжка. */
function addBucket(b: SceneBuilder, at: Vec3, rotY = 0, compact = false) {
  b.group(at, [0, rotY, 0], () => {
    b.lathe(
      [
        [0, 0],
        [0.145, 0],
        [0.185, 0.34],
        [0.195, 0.35],
        [0.175, 0.35],
        [0.135, 0.02],
        [0, 0.02],
      ],
      { segments: compact ? 12 : 16, color: PALETTE.metalLight, surface: 'metal', ao: 0.24 },
    )
    if (!compact) {
      b.tube(
        [
          [-0.18, 0.33, 0],
          [-0.15, 0.44, 0.08],
          [0, 0.48, 0.12],
          [0.15, 0.44, 0.08],
          [0.18, 0.33, 0],
        ],
        0.009,
        { color: PALETTE.metalDark, surface: 'metal', radial: 6, ao: 0 },
      )
    }
  })
}

/** Вила, подпряна до стена или бала. */
function addPitchfork(b: SceneBuilder, at: Vec3, rot: Vec3) {
  b.group(at, rot, () => {
    // Дървена дръжка
    b.cylinder(0.018, 0.02, 1.52, { at: [0, 0, 0], segments: 8, color: PALETTE.woodPine, surface: 'wood', ao: 0.15 })
    // Метална основа на зъбите
    b.box(0.24, 0.032, 0.032, { at: [0, 1.5, 0], color: PALETTE.metalDark, surface: 'metal', ao: 0.1 })
    for (const tx of [-0.1, -0.033, 0.033, 0.1]) {
      b.cylinder(0.004, 0.009, 0.26, { at: [tx, 1.52, 0], segments: 6, color: PALETTE.metalMid, surface: 'metal', ao: 0.08 })
    }
  })
}

/** Прогризан чувал с разсипано зърно на SPOTS.farmSpill. */
function addGnawedSpill(b: SceneBuilder, at: Vec3, rand: () => number, compact: boolean) {
  b.group(at, [0, -0.35, 0], () => {
    // Основен чувал, леко килнат
    b.group([0.22, 0, -0.18], [0.18, 0.25, 0.32], () => {
      addSack(b, [0, 0, 0], { scale: 1.08, color: PALETTE.burlap, compact })
      // Прогризан тъмен отвор отдолу отпред
      b.sphere(0.11, { at: [-0.08, 0.16, 0.18], scale: [1.15, 0.85, 0.8], segments: 10, color: PALETTE.black, surface: 'matte', ao: 0 })
    })
    // Основна купчина разсипано зърно
    b.sphere(0.42, {
      at: [-0.08, 0.0, 0.18],
      scale: [1.35, 0.28, 1.1],
      segments: compact ? 10 : 16,
      color: PALETTE.grain,
      surface: 'matte',
      ao: 0.16,
    })
    b.sphere(0.26, {
      at: [0.12, 0.02, 0.05],
      scale: [1.2, 0.34, 1.0],
      segments: compact ? 8 : 12,
      color: PALETTE.grainDark,
      surface: 'matte',
      ao: 0.14,
    })
    // Разпръснати петна/зрънца наоколо
    const clumps = compact ? 10 : 28
    for (let i = 0; i < clumps; i += 1) {
      const ang = rand() * Math.PI * 2
      const dist = 0.28 + rand() * 0.55
      const r = 0.018 + rand() * 0.032
      b.sphere(r, {
        at: [-0.08 + Math.cos(ang) * dist, r * 0.35, 0.18 + Math.sin(ang) * dist * 0.85],
        scale: [1.3, 0.42, 1.0],
        segments: 6,
        color: rand() > 0.4 ? PALETTE.grain : PALETTE.grainDark,
        surface: 'matte',
        ao: 0.1,
      })
    }
  })
}

export function FarmSet({ compact = false }: { compact?: boolean }) {
  const parts = useMemo(() => {
    const rand = seededRandom(202)
    return buildParts((b) => {
      const { width: W, depth: D, eaves: E, ridge: R, door } = FARM
      const hw = W / 2 // 7
      const hd = D / 2 // 8
      const wallT = 0.24
      const plinthH = 0.48
      const slopeAng = Math.atan2(R - E, hw)
      const roofLen = Math.hypot(hw + 0.65, R - E + 0.2)

      // --- 1. ПОД ---
      b.box(W + 0.6, 0.08, D + 0.6, { at: [0, -0.08, 0], color: PALETTE.concreteDark, surface: 'concrete', tile: 2.2, ao: 0.1 })
      b.plane(W - 0.1, D - 0.1, {
        rot: [-Math.PI / 2, 0, 0],
        at: [0, 0.006, 0],
        color: '#8f8271',
        surface: 'concrete',
        tile: 2.0,
        ao: 0,
      })

      // --- 2. СТРАНИЧНИ СТЕНИ (дървена обшивка + бетонен цокъл + прозорци) ---
      for (const side of [-1, 1]) {
        // Цокъл
        b.box(wallT + 0.06, plinthH, D + 0.1, {
          at: [side * (hw - wallT / 2), 0, 0],
          color: PALETTE.concrete,
          surface: 'concrete',
          tile: 1.5,
          ao: 0.28,
        })
        // Основна дървена стена
        b.box(wallT, E - plinthH, D, {
          at: [side * (hw - wallT / 2), plinthH, 0],
          color: PALETTE.woodBarn,
          surface: 'wood',
          tile: 1.6,
          ao: 0.22,
        })
        // Вертикални конструктивни колони отвън и отвътре
        for (const pz of [-7.6, -4.8, -1.6, 1.6, 4.8, 7.6]) {
          b.box(0.24, E, 0.24, {
            at: [side * (hw - 0.26), 0, pz],
            color: PALETTE.woodDark,
            surface: 'wood',
            tile: 1.2,
            ao: 0.25,
          })
          // Външни летви
          if (!compact) {
            b.box(0.05, E - plinthH, 0.1, {
              at: [side * (hw + 0.025), plinthH, pz],
              color: PALETTE.woodDark,
              surface: 'wood',
              ao: 0.12,
            })
          }
        }
        // Странични прозорци с топло glow стъкло (видими отвътре и отвън)
        for (const wz of [-3.2, 3.2]) {
          addFramedWindow(b, {
            at: [side * (hw - wallT / 2), 2.1, wz],
            rotY: side === 1 ? Math.PI / 2 : -Math.PI / 2,
            w: 1.45,
            h: 1.25,
            frameDepth: wallT + 0.18,
            frameColor: PALETTE.woodDark,
            sillColor: PALETTE.concreteLight,
            glow: true,
            glowColor: PALETTE.glowWindow,
            compact,
          })
        }
        // Надлъжна горна греда (mauerlat)
        b.box(0.3, 0.24, D + 0.2, {
          at: [side * (hw - 0.18), E - 0.12, 0],
          color: PALETTE.woodDark,
          surface: 'wood',
          ao: 0.18,
        })
      }

      // --- 3. ФАСАДНИ СТЕНИ (+Z вход и −Z изход) с отворени врати ---
      for (const side of [-1, 1]) {
        const zWall = side * (hd - wallT / 2)
        const gableOutline: Array<[number, number]> = [
          [-hw, 0],
          [hw, 0],
          [hw, E],
          [0, R],
          [-hw, E],
        ]
        const doorHole: Array<[number, number]> = [
          [-door.w / 2, 0],
          [door.w / 2, 0],
          [door.w / 2, door.h],
          [-door.w / 2, door.h],
        ]
        b.extrude(gableOutline, wallT, {
          at: [0, 0, zWall],
          holes: [doorHole],
          color: PALETTE.woodBarn,
          surface: 'wood',
          tile: 1.5,
          ao: 0.24,
        })
        // Каменен цокъл от двете страни на вратата
        const segW = hw - door.w / 2
        for (const sx of [-1, 1]) {
          b.box(segW, plinthH, wallT + 0.06, {
            at: [sx * (door.w / 2 + segW / 2), 0, zWall],
            color: PALETTE.concrete,
            surface: 'concrete',
            tile: 1.4,
            ao: 0.28,
          })
        }
        // Масивна рамка на вратата
        const frameZ = zWall + side * 0.04
        b.box(0.22, door.h + 0.16, wallT + 0.16, { at: [-door.w / 2 - 0.08, 0, frameZ], color: PALETTE.woodDark, surface: 'wood', ao: 0.2 })
        b.box(0.22, door.h + 0.16, wallT + 0.16, { at: [door.w / 2 + 0.08, 0, frameZ], color: PALETTE.woodDark, surface: 'wood', ao: 0.2 })
        b.box(door.w + 0.42, 0.24, wallT + 0.18, { at: [0, door.h, frameZ], color: PALETTE.woodDark, surface: 'wood', ao: 0.18 })
        // Праг
        b.box(door.w + 0.2, 0.04, wallT + 0.28, { at: [0, 0, zWall], color: PALETTE.concreteDark, surface: 'concrete', ao: 0.15 })

        // Прозорец на тавана над вратата
        addFramedWindow(b, {
          at: [0, 5.1, zWall],
          rotY: side === 1 ? 0 : Math.PI,
          w: 1.5,
          h: 1.25,
          frameDepth: wallT + 0.18,
          frameColor: PALETTE.woodDark,
          sillColor: PALETTE.woodPine,
          glow: true,
          glowColor: PALETTE.glowWindow,
          compact,
        })

        // Червена лампа-фенер до входа (видимо тяло без светлина)
        b.box(0.14, 0.06, 0.14, { at: [-door.w / 2 - 0.45, 2.72, side * (hd + 0.14)], color: PALETTE.black, surface: 'metal', ao: 0.1 })
        b.sphere(0.08, { at: [-door.w / 2 - 0.45, 2.62, side * (hd + 0.14)], segments: 10, color: PALETTE.glowWarm, surface: 'glow', ao: 0 })

        // ОТВОРЕНИ крила на плевнята, прибрани встрани (|x| > 2.2 остава НАПЪЛНО СВОБОДНО!)
        const leafW = door.w / 2 - 0.05
        const leafH = door.h - 0.06
        for (const sx of [-1, 1]) {
          // Прибрани плътно към външната фасада (извън отвора)
          const doorX = sx * (door.w / 2 + leafW / 2 + 0.18)
          const doorZ = side * (hd + 0.11)
          b.group([doorX, 0.02, doorZ], [0, 0, 0], () => {
            b.box(leafW, leafH, 0.09, { at: [0, 0, 0], color: PALETTE.woodBeam, surface: 'wood', tile: 1.1, ao: 0.25 })
            // Рамкови летви + X-разпънка
            b.box(leafW, 0.14, 0.12, { at: [0, 0.08, 0], color: PALETTE.woodDark, surface: 'wood', ao: 0.15 })
            b.box(leafW, 0.14, 0.12, { at: [0, leafH - 0.22, 0], color: PALETTE.woodDark, surface: 'wood', ao: 0.15 })
            b.box(leafW, 0.12, 0.12, { at: [0, leafH * 0.48, 0], color: PALETTE.woodDark, surface: 'wood', ao: 0.12 })
            const diag = Math.hypot(leafW - 0.18, leafH * 0.44)
            const ang = Math.atan2(leafH * 0.44, leafW - 0.18)
            b.box(diag, 0.1, 0.11, { at: [0, leafH * 0.26, 0], rot: [0, 0, ang], color: PALETTE.woodDark, surface: 'wood', ao: 0.1 })
            b.box(diag, 0.1, 0.11, { at: [0, leafH * 0.72, 0], rot: [0, 0, -ang], color: PALETTE.woodDark, surface: 'wood', ao: 0.1 })
            // Малък червен акцент (обков/дръжка)
            b.box(0.06, 0.26, 0.15, {
              at: [-sx * (leafW / 2 - 0.22), 1.32, side * 0.02],
              color: PALETTE.red,
              surface: 'metal',
              ao: 0.05,
            })
            // Метални панти
            for (const hy of [0.55, leafH - 0.65]) {
              b.box(0.45, 0.08, 0.13, {
                at: [-sx * (leafW / 2 - 0.16), hy, side * 0.01],
                color: PALETTE.black,
                surface: 'metal',
                ao: 0.05,
              })
            }
          })
        }
      }

      // --- 4. ДВУСКАТЕН ПОКРИВ И ВИДИМИ ФЕРМИ ---
      // Двете скатове
      for (const side of [-1, 1]) {
        const cx = side * (hw / 2 + 0.26)
        const cy = (E + R) / 2 + 0.02
        b.box(roofLen, 0.22, D + 1.15, {
          at: [cx, cy, 0],
          rot: [0, 0, -side * slopeAng],
          color: '#3c322c',
          surface: 'matte',
          tile: 1.5,
          ao: 0.18,
        })
        // Вътрешна дървена ламперия под покрива
        b.box(roofLen - 0.5, 0.07, D - 0.1, {
          at: [side * (hw / 2), (E + R) / 2 - 0.1, 0],
          rot: [0, 0, -side * slopeAng],
          color: PALETTE.woodWarm,
          surface: 'wood',
          tile: 1.5,
          ao: 0.1,
        })
        // Фронтонни челни дъски (fascia)
        for (const gz of [-hd - 0.54, hd + 0.54]) {
          b.box(roofLen, 0.24, 0.07, {
            at: [cx, cy - 0.05, gz],
            rot: [0, 0, -side * slopeAng],
            color: PALETTE.woodDark,
            surface: 'wood',
            ao: 0.12,
          })
        }
        // Улуци и водосточни тръби
        b.box(0.14, 0.12, D + 1.1, {
          at: [side * (hw + 0.62), E - 0.3, 0],
          color: PALETTE.metalDark,
          surface: 'metal',
          ao: 0.1,
        })
        for (const dz of [-hd + 0.35, hd - 0.35]) {
          b.cylinder(0.055, 0.055, E - 0.3, {
            at: [side * (hw + 0.12), 0, dz],
            segments: 10,
            color: PALETTE.metalDark,
            surface: 'metal',
            ao: 0.16,
          })
        }
      }
      // Билен капак + централна билна греда
      b.box(0.45, 0.18, D + 1.2, { at: [0, R + 0.1, 0], color: PALETTE.charcoal, surface: 'metal', ao: 0.08 })
      b.box(0.24, 0.32, D - 0.1, { at: [0, R - 0.38, 0], color: PALETTE.woodDark, surface: 'wood', ao: 0.14 })

      // Надлъжни столици (purlins)
      if (!compact) {
        for (const side of [-1, 1]) {
          b.box(0.18, 0.2, D - 0.1, {
            at: [side * 3.5, E + (R - E) * 0.5 - 0.2, 0],
            color: PALETTE.woodBeam,
            surface: 'wood',
            ao: 0.12,
          })
        }
      }

      // Видими дървени ферми (над y = 4.65 — далеч над коридора 0..3 м!)
      for (const tz of [-4.8, -1.6, 1.6, 4.8]) {
        // Главна хоризонтална греда (тигло)
        b.box(W - 0.4, 0.24, 0.2, { at: [0, E - 0.02, tz], color: PALETTE.woodDark, surface: 'wood', ao: 0.16 })
        // Централен поп (king post)
        b.box(0.2, R - E - 0.18, 0.2, { at: [0, E + 0.18, tz], color: PALETTE.woodBeam, surface: 'wood', ao: 0.12 })
        // Две подкосни греди и паянти по ъглите
        for (const side of [-1, 1]) {
          b.box(2.3, 0.15, 0.16, {
            at: [side * 1.15, E + 0.9, tz],
            rot: [0, 0, side * 0.62],
            color: PALETTE.woodBeam,
            surface: 'wood',
            ao: 0.1,
          })
          // Ъглова паянта от стената към хоризонталната греда
          b.box(1.3, 0.16, 0.16, {
            at: [side * (hw - 0.68), E - 0.52, tz],
            rot: [0, 0, side * 0.78],
            color: PALETTE.woodDark,
            surface: 'wood',
            ao: 0.14,
          })
        }
      }

      // --- 5. ЛАМПИ (координатите са ТОЧНО от LAMPS.farm, БЕЗ реални светлини!) ---
      for (const lampAt of LAMPS.farm) {
        addPendantLamp(b, lampAt, E + 0.1, { shadeRadius: 0.28, shadeColor: PALETTE.charcoal, glowColor: PALETTE.glowWarm, compact })
      }

      // --- 6. РАЗДЕЛИТЕЛНА ПРЕГРАДА НА z = 0 (оставя широк централен проход |x| < 2.3) ---
      // Само отляво: отдясно парапетът закриваше поставянето на дератизационната кутия от камерата.
      for (const side of [-1]) {
        const px0 = side * 2.45
        const px1 = side * (hw - 0.35)
        const midX = (px0 + px1) / 2
        const segLen = Math.abs(px1 - px0)
        // Крайна колонка на прохода
        b.box(0.16, 1.5, 0.16, { at: [px0, 0, 0], color: PALETTE.woodDark, surface: 'wood', ao: 0.25 })
        b.box(0.16, 1.5, 0.16, { at: [side * 4.6, 0, 0], color: PALETTE.woodDark, surface: 'wood', ao: 0.25 })
        // 3 хоризонтални парапетни дъски
        for (const ry of [0.32, 0.78, 1.24]) {
          b.box(segLen, 0.14, 0.055, { at: [midX, ry, 0], color: PALETTE.woodWarm, surface: 'wood', ao: 0.18 })
        }
      }

      // --- 7. ПРЕДНА ПОЛОВИНА (z > 0): ПРЕГРАДИ, БАЛИ СЛАМА, ХРАНИЛКА, ВЕДРА, ВИЛА ---
      // Парапети на преградата отляво (x = -2.55, z = 1.6..6.0) — оставя SPOTS.farmStations [-4.4, 0, 2.4] свободно!
      for (const pz of [1.4, 3.6, 5.8]) {
        b.box(0.14, 1.26, 0.14, { at: [-2.55, 0, pz], color: PALETTE.woodDark, surface: 'wood', ao: 0.24 })
      }
      for (const ry of [0.3, 0.7, 1.1]) {
        b.box(0.055, 0.12, 4.4, { at: [-2.55, ry, 3.6], color: PALETTE.woodWarm, surface: 'wood', ao: 0.18 })
      }
      // Напречна ограда отляво на z = 5.8
      b.box(4.2, 0.12, 0.055, { at: [-4.65, 1.1, 5.8], color: PALETTE.woodWarm, surface: 'wood', ao: 0.16 })
      b.box(4.2, 0.12, 0.055, { at: [-4.65, 0.65, 5.8], color: PALETTE.woodWarm, surface: 'wood', ao: 0.16 })

      // Бали слама (отляво, далеч от [-4.4, 0, 2.4] и от коридора |x| < 1.5!)
      addHayBale(b, [-5.6, 0, 4.9], 0.05, [1.1, 1.0, 1.0], compact)
      addHayBale(b, [-4.35, 0, 4.95], -0.04, [1.0, 1.0, 1.05], compact)
      addHayBale(b, [-5.5, 0.52, 4.88], 0.08, [1.0, 0.96, 0.98], compact)
      addHayBale(b, [-5.85, 0, 3.65], Math.PI / 2 - 0.06, [1.05, 1.0, 1.0], compact)
      if (!compact) {
        addHayBale(b, [-4.4, 0.52, 5.0], -0.1, [0.92, 0.95, 0.95], compact)
      }
      // Още бали отдясно в предната половина (x > 3.6, z > 2.4)
      addHayBale(b, [5.5, 0, 5.4], -0.06, [1.1, 1.0, 1.05], compact)
      addHayBale(b, [5.5, 0.52, 5.35], 0.08, [1.0, 0.95, 1.0], compact)
      addHayBale(b, [5.65, 0, 4.05], Math.PI / 2 + 0.05, [1.05, 1.0, 1.0], compact)
      addHayBale(b, [4.25, 0, 5.3], 0.14, [1.0, 1.0, 1.0], compact)
      // Кръгла бала слама (акцент отдясно)
      cylZ(b, 0.62, 0.62, 0.95, [5.35, 0.62, 2.75], { color: PALETTE.strawDark, surface: 'fabric', segments: compact ? 14 : 22, ao: 0.24 })

      // Дървена хранилка отляво (покрай парапета, далеч от [-4.4, 0, 2.4])
      b.group([-3.25, 0, 4.05], [0, Math.PI / 2 + 0.03, 0], () => {
        for (const lx of [-0.75, 0.75]) {
          b.box(0.08, 0.66, 0.54, { at: [lx, 0, 0], color: PALETTE.woodDark, surface: 'wood', ao: 0.25 })
        }
        b.box(1.68, 0.06, 0.52, { at: [0, 0.34, 0], color: PALETTE.woodBeam, surface: 'wood', ao: 0.2 })
        b.box(1.68, 0.28, 0.05, { at: [0, 0.36, 0.25], rot: [0.22, 0, 0], color: PALETTE.woodWarm, surface: 'wood', ao: 0.16 })
        b.box(1.68, 0.28, 0.05, { at: [0, 0.36, -0.25], rot: [-0.22, 0, 0], color: PALETTE.woodWarm, surface: 'wood', ao: 0.16 })
        // Слама вътре
        b.box(1.52, 0.18, 0.4, { at: [0, 0.4, 0], color: PALETTE.straw, surface: 'fabric', round: compact ? 0 : 0.04, ao: 0.12 })
      })

      // Метални ведра
      addBucket(b, [-2.95, 0, 2.25], 0.3, compact)
      addBucket(b, [3.15, 0, 4.55], -0.4, compact)
      if (!compact) addBucket(b, [3.55, 0, 4.25], 0.8, compact)

      // Вила, подпряна наклонено до балите отдясно (четлива дръжка + широки зъби)
      addPitchfork(b, [4.62, 0, 4.45], [-0.36, -0.5, 0.22])

      // --- 8. ЩЕТИ ОТ ГРИЗАЧИ (зима/склад, около SPOTS.farmSpill = [3.3, 0, 0.6]) ---
      // Прогризан чувал с разсипано зърно
      addGnawedSpill(b, SPOTS.farmSpill, rand, compact)

      // Прогризана каса наблизо — завъртяна така, че прогризаният ъгъл да гледа към камерата/коридора!
      addCrate(b, [4.65, 0, 1.38], [0.76, 0.62, 0.64], -2.65, { chewed: true, compact })
      addCrate(b, [5.42, 0, 1.55], [0.68, 0.56, 0.6], 0.08, { compact })

      // Нагризан кабел по стената и пода до зоната на щетите (x = 6.72..4.6, z = 0.2..1.7)
      b.tube(
        [
          [6.7, 2.35, 0.95],
          [6.72, 1.15, 0.95],
          [6.68, 0.2, 0.95],
          [6.2, 0.04, 0.92],
          [5.4, 0.025, 0.88],
          [4.65, 0.025, 0.72],
        ],
        0.022,
        { color: PALETTE.black, surface: 'matte', radial: 6, ao: 0.05 },
      )
      // Оголена медна сърцевина / нагризано място по кабела
      b.sphere(0.03, { at: [5.7, 0.032, 0.89], scale: [2.4, 0.9, 0.9], segments: 8, color: PALETTE.copper, surface: 'metal', ao: 0 })
      b.box(0.09, 0.012, 0.03, { at: [5.72, 0.005, 0.94], rot: [0, 0.4, 0], color: PALETTE.charcoal, surface: 'matte', ao: 0 })

      // --- 9. ЗАДНА ПОЛОВИНА (z < 0): СКЛАД (палети, чували, каси, стелажи) ---
      // Свободни петна за дератизационни кутии: [4.5, 0, -0.9] и [-3.6, 0, -5]
      // Леви метални стелажи
      addMetalRack(b, [-5.85, 0, -2.5], Math.PI / 2, 2.6, 3.0, 0.75, compact)
      addMetalRack(b, [-5.85, 0, -5.6], Math.PI / 2, 2.4, 3.0, 0.75, compact)
      // Десни метални стелажи
      addMetalRack(b, [5.85, 0, -3.1], -Math.PI / 2, 2.8, 3.0, 0.75, compact)
      addMetalRack(b, [5.85, 0, -6.1], -Math.PI / 2, 2.4, 3.0, 0.75, compact)

      // Предмети по стелажите
      addCrate(b, [-5.85, 0.26, -1.9], [0.6, 0.46, 0.56], 0.04, { compact })
      addCrate(b, [-5.85, 1.09, -2.65], [0.58, 0.44, 0.52], -0.05, { compact })
      addSack(b, [-5.85, 1.09, -1.85], { scale: 0.75, rotY: 0.3, compact })
      addCrate(b, [-5.85, 1.92, -2.3], [0.62, 0.46, 0.55], 0.06, { compact })
      // Червена инструментална кутия като акцент
      b.box(0.46, 0.26, 0.28, { at: [-5.85, 1.92, -3.15], rot: [0, 0.12, 0], color: PALETTE.red, surface: 'metal', round: 0.015, ao: 0.15 })
      addCrate(b, [5.85, 0.26, -2.5], [0.62, 0.48, 0.58], -0.04, { compact })
      addCrate(b, [5.85, 1.09, -3.45], [0.6, 0.46, 0.55], 0.06, { compact })
      addSack(b, [5.85, 1.92, -2.6], { scale: 0.78, rotY: -0.2, compact })
      if (!compact) {
        addCrate(b, [-5.85, 1.09, -5.2], [0.6, 0.48, 0.56], 0.03, { compact })
        addSack(b, [-5.85, 0.26, -6.0], { scale: 0.75, rotY: 0.5, compact })
        addCrate(b, [5.85, 1.09, -5.8], [0.58, 0.44, 0.54], -0.05, { compact })
        // Туби по долния рафт
        for (const gz of [-3.5, -3.82]) {
          b.box(0.24, 0.36, 0.28, { at: [5.85, 0.26, gz], color: PALETTE.linen, surface: 'gloss', round: 0.025, ao: 0.15 })
          b.box(0.25, 0.09, 0.2, { at: [5.85, 0.38, gz], color: PALETTE.red, surface: 'matte', ao: 0.05 })
        }
      }

      // Палети с чували и каси в задната половина (|x| > 2.25 — напълно чист коридор!)
      // Пале 1: ляво близо до z = -2.2
      addPallet(b, [-3.3, 0, -2.1], 0.05, compact)
      addSack(b, [-3.55, 0.14, -2.25], { scale: 0.92, rotY: 0.2, compact })
      addSack(b, [-3.02, 0.14, -2.18], { scale: 0.88, rotY: -0.3, compact })
      addSack(b, [-3.3, 0.14, -1.82], { scale: 0.9, rotY: 1.4, lying: true, compact })
      if (!compact) addSack(b, [-3.28, 0.42, -2.05], { scale: 0.85, rotY: 0.8, lying: true, compact })

      // Пале 2: ляво най-отзад (далеч от [-3.6, 0, -5]!)
      addPallet(b, [-3.6, 0, -6.5], -0.06, compact)
      addCrate(b, [-3.85, 0.14, -6.55], [0.64, 0.56, 0.6], 0.04, { compact })
      addCrate(b, [-3.2, 0.14, -6.45], [0.58, 0.5, 0.56], -0.08, { compact })
      addCrate(b, [-3.78, 0.7, -6.52], [0.56, 0.46, 0.54], 0.1, { compact })

      // Пале 3: дясно (z = -3.4, далеч от [4.5, 0, -0.9]!)
      addPallet(b, [3.35, 0, -3.4], -0.04, compact)
      addCrate(b, [3.08, 0.14, -3.42], [0.62, 0.54, 0.58], 0.06, { compact })
      addCrate(b, [3.68, 0.14, -3.38], [0.56, 0.48, 0.54], -0.05, { compact })
      addSack(b, [3.15, 0.68, -3.4], { scale: 0.8, rotY: 0.4, compact })

      // Пале 4: дясно отзад (z = -6.0)
      addPallet(b, [3.4, 0, -6.0], 0.07, compact)
      addSack(b, [3.18, 0.14, -6.1], { scale: 0.94, rotY: -0.2, compact })
      addSack(b, [3.68, 0.14, -5.92], { scale: 0.9, rotY: 0.5, compact })
      addSack(b, [3.35, 0.14, -5.65], { scale: 0.85, rotY: 1.2, lying: true, compact })

      // Малка метална бъчва до десния ъгъл
      b.cylinder(0.29, 0.29, 0.88, { at: [6.05, 0, -0.6], segments: compact ? 14 : 20, color: PALETTE.redDark, surface: 'metal', ao: 0.26 })
      for (const ry of [0.24, 0.62]) {
        b.cylinder(0.302, 0.302, 0.03, { at: [6.05, ry, -0.6], segments: compact ? 14 : 20, color: PALETTE.charcoal, surface: 'metal', ao: 0.1 })
      }
      // Още един малък детайл отляво — легнала дъска/буре
      cylX(b, 0.28, 0.28, 0.72, [-4.3, 0.28, -3.7], { color: PALETTE.woodDark, surface: 'wood', segments: compact ? 12 : 16, ao: 0.22 })
      // Добавяме лека ръчна рандомизация чрез rand за малки стружки/зрънца в ъглите
      if (!compact) {
        for (let i = 0; i < 6; i += 1) {
          b.box(0.08 + rand() * 0.1, 0.015, 0.05, {
            at: [-3.4 + rand() * 1.1, 0.004, 4.1 + rand() * 0.9],
            rot: [0, rand() * Math.PI, 0],
            color: PALETTE.straw,
            surface: 'fabric',
            ao: 0.05,
          })
        }
      }
    })
  }, [compact])

  useEffect(() => () => disposeParts(parts), [parts])

  return <Parts parts={parts} castShadow={!compact} receiveShadow={!compact} />
}
