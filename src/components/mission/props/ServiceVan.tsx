import { useEffect, useMemo } from 'react'

import { buildParts, seededRandom } from '../kit/builder'
import { Parts } from '../kit/Parts'
import { cylX, cylZ, disposeParts, PALETTE } from './kitHelpers'

/**
 * Служебен бус (среден клас ~5.4 м по z, предница към −Z, начало: центърът на земята).
 *
 * Гладък панел за лого на двете страни (без ивици, лайсни и дръжки):
 * - център: x = ±1.03, y = 1.25, z = +0.70
 * - размер: 1.50 м (z ∈ [−0.05, +1.45]) × 1.10 м (y ∈ [0.70, 1.80])
 */
export function ServiceVan({ compact = false }: { compact?: boolean }) {
  const parts = useMemo(() => {
    const rand = seededRandom(101)
    return buildParts((b) => {
      const halfW = 1.03
      const bodyW = halfW * 2 // 2.06 м
      const roofY = 2.46
      const floorY = 0.48
      const rearZ = 2.54
      const frontZ = -2.68

      const bayZ0 = 0.28
      const bayZ1 = rearZ + 0.01
      const bayD = bayZ1 - bayZ0
      const bayMidZ = (bayZ0 + bayZ1) / 2
      const bayW = bodyW - 0.16 // 1.90 м вътрешна ширина (стени по 0.08 м до ±1.03)
      const bayH = 1.82

      // --- 1. ПРОФИЛ НА КАБИНАТА И ПРЕДНАТА ЧАСТ (z = frontZ .. bayZ0) ---
      // Задната част (z = bayZ0 .. rearZ) е КУХА, за да се вижда оборудването през отворените врати!
      const cabOutline: Array<[number, number]> = [
        [bayZ0 + 0.04, 0.36],
        [bayZ0 + 0.04, roofY - 0.04],
        [-0.95, roofY - 0.04],
        [-1.28, 2.31], // челен скос над стъклото
        [-1.68, 1.44], // основа на предното стъкло
        [-2.38, 1.22], // капак
        [-2.62, 1.05], // нос
        [frontZ, 0.86],
        [frontZ, 0.36],
      ]
      b.group([0, 0, 0], [0, -Math.PI / 2, 0], () => {
        b.extrude(cabOutline, bodyW - 0.12, {
          at: [0, 0, 0],
          color: PALETTE.vanWhite,
          surface: 'gloss',
          bevel: compact ? 0.02 : 0.04,
          ao: 0.16,
        })
      })

      // Странични стени на товарното отделение (outer face ТОЧНО x = ±1.03, без z-fighting!)
      // Така зоната за лого z ∈ [-0.05, 1.45], y ∈ [0.70, 1.80] е абсолютно гладка и равна.
      for (const side of [-1, 1]) {
        // Цял гладък външен лист от z = -0.56 до z = rearZ + 0.02
        b.box(0.08, 1.62, rearZ + 0.58, {
          at: [side * (halfW - 0.04), 0.7, (rearZ + 0.02 - 0.56) / 2],
          color: PALETTE.vanWhite,
          surface: 'gloss',
          ao: 0.08,
        })
        // Плътен долен праг под товарното отделение (y = 0.36..0.70)
        b.box(0.08, 0.34, bayD + 0.04, {
          at: [side * (halfW - 0.04), 0.36, bayMidZ],
          color: PALETTE.vanWhite,
          surface: 'gloss',
          ao: 0.16,
        })
        // Долна черна защитна лайсна (под панела: y = 0.28..0.52)
        b.box(0.05, 0.24, 2.38, {
          at: [side * (halfW + 0.005), 0.28, 0.14],
          color: PALETTE.charcoal,
          surface: 'matte',
          round: compact ? 0 : 0.015,
          ao: 0.22,
        })
        // Фирмена червена ивица — МИНАВА ПОД панела за лого (y = 0.56..0.64)
        b.box(0.025, 0.08, 2.42, {
          at: [side * (halfW + 0.008), 0.56, 0.14],
          color: PALETTE.red,
          surface: 'gloss',
          ao: 0.05,
        })
        // Горна червена ивица НАД панела (y = 1.94..2.005) — не докосва логото (max y = 1.80)
        b.box(0.022, 0.065, 3.04, {
          at: [side * (halfW + 0.008), 1.94, 0.96],
          color: PALETTE.red,
          surface: 'gloss',
          ao: 0.05,
        })
        // Закръглен горен ръб на покрива отстрани
        b.box(0.14, 0.16, rearZ + 0.58, {
          at: [side * (halfW - 0.08), roofY - 0.16, (rearZ + 0.02 - 0.56) / 2],
          color: PALETTE.vanWhite,
          surface: 'gloss',
          round: compact ? 0 : 0.05,
          ao: 0.08,
        })
        // Фуга на предна врата (при z = -0.82, далеч от логото z ∈ [-0.05, 1.45])
        b.box(0.016, 1.46, 0.014, {
          at: [side * (halfW + 0.006), 0.56, -0.82],
          color: PALETTE.vanShade,
          surface: 'matte',
          ao: 0,
        })
        // Фуга на плъзгаща врата — пред панела при z = -0.22
        b.box(0.016, 1.62, 0.014, {
          at: [side * (halfW + 0.006), 0.52, -0.22],
          color: PALETTE.vanShade,
          surface: 'matte',
          ao: 0,
        })
        // Черна дръжка на предната врата
        b.box(0.045, 0.055, 0.18, {
          at: [side * (halfW + 0.018), 1.16, -0.95],
          color: PALETTE.black,
          surface: 'matte',
          round: 0.012,
          ao: 0.15,
        })
        // Черна дръжка на плъзгащата врата (при z = -0.32, извън панела)
        b.box(0.045, 0.13, 0.05, {
          at: [side * (halfW + 0.018), 1.14, -0.32],
          color: PALETTE.black,
          surface: 'matte',
          round: 0.01,
          ao: 0.15,
        })
        // Странично стъкло на кабината
        b.box(0.035, 0.56, 0.72, {
          at: [side * (halfW + 0.002), 1.48, -1.26],
          color: PALETTE.charcoal,
          surface: 'matte',
          round: 0.01,
          ao: 0.1,
        })
        b.box(0.042, 0.48, 0.62, {
          at: [side * (halfW + 0.004), 1.52, -1.25],
          color: PALETTE.slateMuted,
          surface: 'glass',
          ao: 0,
        })
        // Скосено предно триъгълно прозорче
        b.box(0.035, 0.34, 0.24, {
          at: [side * (halfW + 0.001), 1.52, -1.68],
          rot: [-0.36, 0, 0],
          color: PALETTE.slateMuted,
          surface: 'glass',
          ao: 0,
        })
        // Огледало за обратно виждане (двойно рамо)
        b.box(0.24, 0.045, 0.06, {
          at: [side * (halfW + 0.11), 1.42, -1.52],
          color: PALETTE.black,
          surface: 'matte',
          ao: 0.15,
        })
        b.box(0.11, 0.28, 0.09, {
          at: [side * (halfW + 0.22), 1.36, -1.52],
          color: PALETTE.black,
          surface: 'matte',
          round: compact ? 0 : 0.02,
          ao: 0.2,
        })
        // Малък мигач в огледалото
        b.box(0.06, 0.025, 0.02, {
          at: [side * (halfW + 0.22), 1.49, -1.57],
          color: PALETTE.glowAmber,
          surface: 'glow',
          ao: 0,
        })
        // Странични оранжеви габарити (под панела)
        b.box(0.02, 0.032, 0.09, {
          at: [side * (halfW + 0.025), 0.38, 0.55],
          color: PALETTE.glowAmber,
          surface: 'glow',
          ao: 0,
        })
        b.box(0.02, 0.032, 0.09, {
          at: [side * (halfW + 0.025), 0.38, 2.2],
          color: PALETTE.glowAmber,
          surface: 'glow',
          ao: 0,
        })
        // Калници / арки над колелата (задното колело е на z = 1.92 — ИЗВЪН панела за лого z ∈ [-0.05, 1.45]!)
        for (const wz of [-1.68, 1.92]) {
          // Тъмен вътрешен отвор (калник)
          cylX(b, 0.43, 0.43, 0.24, [side * (halfW - 0.1), 0.38, wz], {
            color: PALETTE.black,
            surface: 'matte',
            segments: compact ? 14 : 20,
            ao: 0,
          })
          // Външен пластмасов ръб на арката (оставя чист марж от зоната за лого z ∈ [-0.05, 1.45]!)
          b.box(0.055, 0.055, 0.76, {
            at: [side * (halfW + 0.01), 0.76, wz],
            color: PALETTE.charcoal,
            surface: 'matte',
            round: compact ? 0 : 0.018,
            ao: 0.2,
          })
          b.box(0.055, 0.32, 0.065, {
            at: [side * (halfW + 0.01), 0.44, wz - 0.38],
            color: PALETTE.charcoal,
            surface: 'matte',
            round: compact ? 0 : 0.015,
            ao: 0.2,
          })
          b.box(0.055, 0.32, 0.065, {
            at: [side * (halfW + 0.01), 0.44, wz + 0.38],
            color: PALETTE.charcoal,
            surface: 'matte',
            round: compact ? 0 : 0.015,
            ao: 0.2,
          })
        }
      }

      // --- 2. ШАСИ И ДЪНО ---
      b.box(bodyW - 0.22, 0.16, 4.9, {
        at: [0, 0.28, -0.05],
        color: PALETTE.black,
        surface: 'matte',
        ao: 0.3,
      })

      // --- 3. ПРЕДНИЦА (−Z) ---
      // Предно панорамно стъкло (тъмно опушено стъкло върху черен борд)
      b.box(bodyW - 0.2, 0.94, 0.06, {
        at: [0, 1.47, -1.49],
        rot: [0.42, 0, 0],
        color: PALETTE.black,
        surface: 'matte',
        round: compact ? 0 : 0.015,
        ao: 0.08,
      })
      b.box(bodyW - 0.32, 0.8, 0.03, {
        at: [0, 1.54, -1.53],
        rot: [0.42, 0, 0],
        color: '#2e363e',
        surface: 'gloss',
        ao: 0,
      })
      // Чистачки
      if (!compact) {
        for (const wx of [-0.42, 0.28]) {
          b.box(0.56, 0.022, 0.022, {
            at: [wx, 1.48, -1.68],
            rot: [0, 0.06, -0.08],
            color: PALETTE.black,
            surface: 'matte',
            ao: 0,
          })
        }
      }
      // Тъмен радиатор (решетка без емблема!)
      b.box(1.16, 0.34, 0.08, {
        at: [0, 0.69, frontZ - 0.015],
        color: PALETTE.black,
        surface: 'matte',
        round: compact ? 0 : 0.02,
        ao: 0.15,
      })
      for (let i = 0; i < 3; i += 1) {
        b.box(1.06, 0.028, 0.03, {
          at: [0, 0.75 + i * 0.095, frontZ - 0.055],
          color: PALETTE.graphite,
          surface: 'metal',
          ao: 0.1,
        })
      }
      // Червена акцентна линия в предната решетка
      b.box(1.06, 0.03, 0.032, {
        at: [0, 0.99, frontZ - 0.055],
        color: PALETTE.red,
        surface: 'gloss',
        ao: 0,
      })
      // Предна броня
      b.box(bodyW + 0.06, 0.32, 0.24, {
        at: [0, 0.26, frontZ + 0.02],
        color: PALETTE.charcoal,
        surface: 'matte',
        round: compact ? 0 : 0.04,
        ao: 0.25,
      })
      // Празен правоъгълник за регистрационен номер (без текст)
      b.box(0.52, 0.12, 0.025, {
        at: [0, 0.39, frontZ - 0.11],
        color: PALETTE.lightWarm,
        surface: 'matte',
        ao: 0.08,
      })
      // Фарове (glow топло бяло) + халогени
      for (const side of [-1, 1]) {
        b.box(0.36, 0.2, 0.07, {
          at: [side * 0.78, 0.82, frontZ - 0.01],
          color: PALETTE.black,
          surface: 'matte',
          round: 0.02,
          ao: 0.1,
        })
        b.box(0.29, 0.13, 0.04, {
          at: [side * 0.78, 0.855, frontZ - 0.04],
          color: PALETTE.glowHeadlight,
          surface: 'glow',
          ao: 0,
        })
        b.cylinder(0.055, 0.055, 0.055, {
          at: [side * 0.78, 0.38, frontZ - 0.125],
          rot: [Math.PI / 2, 0, 0],
          segments: 12,
          color: PALETTE.glowHeadlight,
          surface: 'glow',
          ao: 0,
        })
        // Горни предни габарити над стъклото
        b.box(0.11, 0.045, 0.04, {
          at: [side * 0.74, 2.34, -1.2],
          color: PALETTE.glowAmber,
          surface: 'glow',
          ao: 0,
        })
      }
      // Тънки ребра по капака
      if (!compact) {
        for (const side of [-1, 1]) {
          b.box(0.045, 0.022, 0.62, {
            at: [side * 0.48, 1.24, -2.06],
            rot: [0.3, 0, 0],
            color: PALETTE.vanShade,
            surface: 'gloss',
            ao: 0.1,
          })
        }
      }

      // --- 4. КОЛЕЛА И ДЖАНТИ (y = 0 допира земята) ---
      const wheelR = 0.38
      const wheelW = 0.24
      for (const side of [-1, 1]) {
        for (const wz of [-1.68, 1.92]) {
          const wx = side * 0.94
          // Гума
          cylX(b, wheelR, wheelR, wheelW, [wx, wheelR, wz], {
            color: PALETTE.black,
            surface: 'matte',
            segments: compact ? 16 : 24,
            ao: 0.2,
          })
          // Страничен профил на гумата (лека закръгленост)
          cylX(b, 0.24, 0.24, wheelW + 0.02, [wx, wheelR, wz], {
            color: PALETTE.graphite,
            surface: 'metal',
            segments: compact ? 14 : 20,
            ao: 0.12,
          })
          // Джанта (метална)
          const rimX = side * (0.94 + side * 0.12)
          cylX(b, 0.23, 0.23, 0.03, [rimX, wheelR, wz], {
            color: PALETTE.metalLight,
            surface: 'metal',
            segments: compact ? 14 : 20,
            ao: 0.08,
          })
          // Спици
          const spokes = compact ? 5 : 5
          for (let i = 0; i < spokes; i += 1) {
            const ang = (i / spokes) * Math.PI * 2
            b.box(0.032, 0.18, 0.055, {
              at: [rimX + side * 0.015, wheelR + Math.sin(ang) * 0.11, wz + Math.cos(ang) * 0.11],
              rot: [ang + Math.PI / 2, 0, 0],
              color: PALETTE.vanShade,
              surface: 'metal',
              ao: 0.06,
            })
          }
          // Централна капачка
          cylX(b, 0.06, 0.06, 0.04, [rimX + side * 0.022, wheelR, wz], {
            color: PALETTE.charcoal,
            surface: 'metal',
            segments: 12,
            ao: 0.08,
          })
          // Калобран зад гумата
          b.box(0.24, 0.22, 0.02, {
            at: [wx, 0.14, wz + 0.44],
            color: PALETTE.black,
            surface: 'matte',
            ao: 0.15,
          })
        }
      }

      // --- 5. ЗАДНА ЧАСТ (+Z) — ОТВОРЕНИ ВРАТИ И ТОВАРНО ОТДЕЛЕНИЕ ---
      // Външен таван над кухия багажник
      b.box(bodyW - 0.14, 0.14, bayD + 0.04, {
        at: [0, roofY - 0.14, bayMidZ],
        color: PALETTE.vanWhite,
        surface: 'gloss',
        ao: 0.08,
      })

      // Преградна стена към кабината (bulkhead)
      b.box(bayW, bayH, 0.08, {
        at: [0, floorY, bayZ0],
        color: PALETTE.charcoal,
        surface: 'matte',
        ao: 0.3,
      })
      // Тъмно покритие на пода на отворената задна зона (подава се малко назад като рамка)
      b.box(bayW + 0.02, 0.05, bayD, {
        at: [0, floorY, bayMidZ],
        color: PALETTE.graphite,
        surface: 'matte',
        ao: 0.2,
      })
      // Вътрешни облицовани стени + таван (видими през отворените врати)
      for (const side of [-1, 1]) {
        b.box(0.05, bayH, bayD, {
          at: [side * (bayW / 2), floorY, bayMidZ],
          color: PALETTE.plasterPanel,
          surface: 'matte',
          ao: 0.28,
        })
      }
      b.box(bayW + 0.08, 0.06, bayD, {
        at: [0, floorY + bayH - 0.06, bayMidZ],
        color: PALETTE.linen,
        surface: 'matte',
        ao: 0.15,
      })
      // Вътрешна LED лента на тавана (glow)
      b.box(0.08, 0.025, 1.25, {
        at: [0, floorY + bayH - 0.085, bayMidZ + 0.2],
        color: PALETTE.glowSoft,
        surface: 'glow',
        ao: 0,
      })

      // Портална рамка на задния отвор (черно уплътнение + червен акцент горе)
      b.box(0.11, bayH + 0.12, 0.14, { at: [-halfW + 0.055, floorY - 0.04, rearZ + 0.02], color: PALETTE.vanWhite, surface: 'gloss', ao: 0.15 })
      b.box(0.11, bayH + 0.12, 0.14, { at: [halfW - 0.055, floorY - 0.04, rearZ + 0.02], color: PALETTE.vanWhite, surface: 'gloss', ao: 0.15 })
      b.box(bodyW, 0.18, 0.14, { at: [0, floorY + bayH, rearZ + 0.02], color: PALETTE.vanWhite, surface: 'gloss', ao: 0.12 })
      // Черно гумено уплътнение
      b.box(0.04, bayH, 0.04, { at: [-bayW / 2 + 0.02, floorY, rearZ + 0.08], color: PALETTE.black, surface: 'matte', ao: 0 })
      b.box(0.04, bayH, 0.04, { at: [bayW / 2 - 0.02, floorY, rearZ + 0.08], color: PALETTE.black, surface: 'matte', ao: 0 })
      b.box(bayW, 0.04, 0.04, { at: [0, floorY + bayH - 0.04, rearZ + 0.08], color: PALETTE.black, surface: 'matte', ao: 0 })

      // Задна стъпаловидна броня + стопове
      b.box(bodyW + 0.08, 0.24, 0.28, {
        at: [0, 0.26, rearZ + 0.1],
        color: PALETTE.charcoal,
        surface: 'matte',
        round: compact ? 0 : 0.03,
        ao: 0.25,
      })
      for (const side of [-1, 1]) {
        // Вертикален стоп отстрани на отвора
        b.box(0.12, 0.56, 0.08, {
          at: [side * (halfW - 0.03), 0.72, rearZ + 0.07],
          color: PALETTE.black,
          surface: 'matte',
          round: 0.015,
          ao: 0.1,
        })
        b.box(0.075, 0.26, 0.04, {
          at: [side * (halfW - 0.03), 0.98, rearZ + 0.1],
          color: PALETTE.glowTail,
          surface: 'glow',
          ao: 0,
        })
        b.box(0.075, 0.11, 0.04, {
          at: [side * (halfW - 0.03), 0.85, rearZ + 0.1],
          color: PALETTE.glowAmber,
          surface: 'glow',
          ao: 0,
        })
        b.box(0.075, 0.09, 0.04, {
          at: [side * (halfW - 0.03), 0.74, rearZ + 0.1],
          color: PALETTE.glowHeadlight,
          surface: 'glow',
          ao: 0,
        })
      }
      // Горен трети стоп
      b.box(0.46, 0.05, 0.04, {
        at: [0, 2.38, rearZ + 0.09],
        color: PALETTE.glowTail,
        surface: 'glow',
        ao: 0,
      })

      // Две ОТВОРЕНИ задни врати (на панти при x = ±0.98, z = rearZ + 0.06)
      for (const side of [-1, 1]) {
        const doorW = bayW / 2
        const doorH = bayH - 0.02
        const openAngle = side === -1 ? -Math.PI * 0.68 : Math.PI * 0.68 // отворени ~122° встрани
        b.group([side * (halfW - 0.05), floorY + 0.01, rearZ + 0.07], [0, openAngle, 0], () => {
          const cx = -side * (doorW / 2)
          // Крило
          b.box(doorW, doorH, 0.075, {
            at: [cx, 0, 0],
            color: PALETTE.vanWhite,
            surface: 'gloss',
            round: compact ? 0 : 0.018,
            ao: 0.16,
          })
          // Вътрешна сива кора
          b.box(doorW - 0.12, doorH * 0.52, 0.025, {
            at: [cx, 0.09, -0.042],
            color: PALETTE.plasterPanelDark,
            surface: 'matte',
            ao: 0.12,
          })
          // Задно прозорче в горната половина на вратата
          b.box(doorW - 0.22, 0.58, 0.03, {
            at: [cx, 1.06, -0.035],
            color: PALETTE.charcoal,
            surface: 'matte',
            ao: 0.1,
          })
          b.box(doorW - 0.28, 0.52, 0.088, {
            at: [cx, 1.09, 0],
            color: PALETTE.slateMuted,
            surface: 'glass',
            ao: 0,
          })
          // Червена външна ивица и дръжка
          b.box(doorW - 0.04, 0.085, 0.016, {
            at: [cx, 0.08, 0.042],
            color: PALETTE.red,
            surface: 'gloss',
            ao: 0,
          })
          b.box(0.05, 0.16, 0.04, {
            at: [-side * (doorW - 0.14), 0.72, 0.055],
            color: PALETTE.black,
            surface: 'matte',
            round: 0.008,
            ao: 0.12,
          })
          // Панти
          for (const hy of [0.28, 1.46]) {
            b.box(0.11, 0.065, 0.09, {
              at: [-side * 0.04, hy, 0.025],
              color: PALETTE.metalDark,
              surface: 'metal',
              ao: 0.12,
            })
          }
        })
      }

      // --- 6. ОБОРУДВАНЕ В ТОВАРНОТО ОТДЕЛЕНИЕ (стелаж, туби, куфари, пръскачка) ---
      // Дълбокият багажник е от x ∈ [-0.88, +0.88], z ∈ [0.35, 2.48]
      // Стелаж по лявата стена
      const rackX = -0.64
      const rackZ0 = 0.65
      const rackZ1 = 2.38
      const rackW = 0.44
      const rackD = rackZ1 - rackZ0
      const rackMidZ = (rackZ0 + rackZ1) / 2
      // 4 вертикални профила
      for (const px of [rackX - rackW / 2, rackX + rackW / 2]) {
        for (const pz of [rackZ0, rackZ1]) {
          b.box(0.035, 1.56, 0.035, { at: [px, floorY + 0.05, pz], color: PALETTE.metalDark, surface: 'metal', ao: 0.15 })
        }
      }
      // 3 рафта
      const shelfYs = [floorY + 0.42, floorY + 0.92, floorY + 1.42]
      for (const sy of shelfYs) {
        b.box(rackW + 0.02, 0.032, rackD + 0.02, { at: [rackX, sy, rackMidZ], color: PALETTE.metalMid, surface: 'metal', ao: 0.15 })
        // Предпазен борд
        b.box(0.018, 0.055, rackD, { at: [rackX + rackW / 2, sy + 0.03, rackMidZ], color: PALETTE.red, surface: 'metal', ao: 0.05 })
      }

      // Туби (бяло-бежови с черна капачка и червена лента)
      const jerryPositions: Array<{ x: number; y: number; z: number; s: number }> = [
        { x: -0.64, y: shelfYs[0] + 0.032, z: 2.1, s: 1.0 },
        { x: -0.64, y: shelfYs[0] + 0.032, z: 1.78, s: 0.96 },
        { x: -0.64, y: shelfYs[0] + 0.032, z: 1.45, s: 1.02 },
        ...(compact
          ? []
          : [
              { x: -0.64, y: shelfYs[1] + 0.032, z: 2.02, s: 0.85 },
              { x: -0.64, y: shelfYs[1] + 0.032, z: 1.72, s: 0.88 },
              { x: 0.56, y: floorY + 0.05, z: 2.14, s: 1.15 },
              { x: 0.58, y: floorY + 0.05, z: 1.82, s: 1.12 },
            ]),
      ]
      for (const j of jerryPositions) {
        b.group([j.x, j.y, j.z], [0, (rand() - 0.5) * 0.18, 0], () => {
          b.box(0.2 * j.s, 0.34 * j.s, 0.26 * j.s, {
            at: [0, 0, 0],
            color: PALETTE.linen,
            surface: 'gloss',
            round: compact ? 0 : 0.03,
            ao: 0.18,
          })
          // Червен пояс/етикет (без текст)
          b.box(0.206 * j.s, 0.09 * j.s, 0.19 * j.s, {
            at: [0, 0.12 * j.s, 0],
            color: PALETTE.red,
            surface: 'matte',
            ao: 0.05,
          })
          // Капачка
          b.cylinder(0.032 * j.s, 0.036 * j.s, 0.045 * j.s, {
            at: [0, 0.34 * j.s, 0.07 * j.s],
            segments: 10,
            color: PALETTE.black,
            surface: 'matte',
            ao: 0.1,
          })
        })
      }

      // Професионални куфари (черни с червени закопчалки)
      const casePositions: Array<{ x: number; y: number; z: number; w: number; h: number; d: number; ry: number }> = [
        { x: -0.64, y: shelfYs[1] + 0.032, z: 1.1, w: 0.34, h: 0.22, d: 0.44, ry: 0.04 },
        { x: 0.24, y: floorY + 0.05, z: 2.15, w: 0.48, h: 0.18, d: 0.36, ry: -0.1 },
        { x: 0.24, y: floorY + 0.23, z: 2.12, w: 0.44, h: 0.17, d: 0.32, ry: 0.08 },
        ...(compact ? [] : [{ x: -0.64, y: shelfYs[2] + 0.032, z: 1.88, w: 0.32, h: 0.2, d: 0.42, ry: -0.05 }]),
      ]
      for (const c of casePositions) {
        b.group([c.x, c.y, c.z], [0, c.ry, 0], () => {
          b.box(c.w, c.h, c.d, {
            at: [0, 0, 0],
            color: PALETTE.charcoal,
            surface: 'matte',
            round: compact ? 0 : 0.02,
            ao: 0.2,
          })
          // Закопчалки (червени акценти)
          for (const side of [-1, 1]) {
            b.box(0.045, 0.05, 0.025, {
              at: [side * (c.w * 0.28), c.h * 0.55, c.d / 2 + 0.008],
              color: PALETTE.red,
              surface: 'gloss',
              ao: 0,
            })
          }
          // Дръжка
          b.box(0.14, 0.028, 0.028, {
            at: [0, c.h * 0.58, c.d / 2 + 0.022],
            color: PALETTE.black,
            surface: 'matte',
            ao: 0,
          })
        })
      }

      // Метална пръскачка вдясно
      b.cylinder(0.13, 0.13, 0.52, {
        at: [0.64, floorY + 0.05, 1.38],
        segments: compact ? 12 : 18,
        color: PALETTE.metalLight,
        surface: 'metal',
        ao: 0.18,
      })
      b.cylinder(0.045, 0.045, 0.12, {
        at: [0.64, floorY + 0.57, 1.38],
        segments: 10,
        color: PALETTE.red,
        surface: 'gloss',
        ao: 0.08,
      })
      if (!compact) {
        b.tube(
          [
            [0.64, floorY + 0.62, 1.38],
            [0.54, floorY + 0.85, 1.48],
            [0.44, floorY + 0.58, 1.56],
            [0.52, floorY + 0.36, 1.66],
          ],
          0.012,
          { color: PALETTE.black, surface: 'matte', radial: 6, ao: 0 },
        )
      }

      // --- 7. ПОКРИВЕН БАГАЖНИК ---
      for (const side of [-1, 1]) {
        b.box(0.05, 0.08, 3.1, {
          at: [side * 0.78, roofY, 0.75],
          color: PALETTE.black,
          surface: 'metal',
          ao: 0.1,
        })
      }
      for (const gz of [-0.55, 0.45, 1.45, 2.2]) {
        b.box(1.66, 0.04, 0.06, {
          at: [0, roofY + 0.06, gz],
          color: PALETTE.metalDark,
          surface: 'metal',
          ao: 0.08,
        })
      }
      // Напречна стълба на покрива (само десктоп)
      if (!compact) {
        for (const lx of [-0.56, -0.18]) {
          b.box(0.036, 0.065, 3.35, {
            at: [lx, roofY + 0.1, 0.76],
            color: PALETTE.metalLight,
            surface: 'metal',
            ao: 0.08,
          })
        }
        for (let i = 0; i < 10; i += 1) {
          cylX(b, 0.014, 0.014, 0.38, [-0.37, roofY + 0.132, -0.7 + i * 0.32], {
            color: PALETTE.metalMid,
            surface: 'metal',
            segments: 8,
            ao: 0,
          })
        }
      }
      // Задна ауспухова тръба под бронята
      if (!compact) {
        cylZ(b, 0.03, 0.03, 0.38, [-0.62, 0.25, rearZ - 0.04], {
          color: PALETTE.metalMid,
          surface: 'metal',
          segments: 10,
          ao: 0.05,
        })
      }
    })
  }, [compact])

  useEffect(() => () => disposeParts(parts), [parts])

  return <Parts parts={parts} castShadow={!compact} receiveShadow={!compact} />
}
