import { useEffect, useMemo } from 'react'

import { buildParts, seededRandom } from '../kit/builder'
import { Parts } from '../kit/Parts'
import { cylX, cylZ, disposeParts, PALETTE } from './kitHelpers'

/**
 * Модерен служебен бус (~5.4 м по z, предница към −Z, начало: центърът на земята).
 *
 * Гладък панел за лого на двете страни (без ивици, лайсни, фуги и дръжки):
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
      const bayW = bodyW - 0.16 // 1.90 м
      const bayH = 1.82

      // --- 1. ПО-ЗАОБЛЕН ПРОФИЛ НА КАБИНАТА (z = frontZ .. bayZ0) ---
      const cabOutline: Array<[number, number]> = [
        [bayZ0 + 0.04, 0.36],
        [bayZ0 + 0.04, roofY - 0.06],
        [-0.86, roofY - 0.06],
        [-1.08, roofY - 0.12], // мек скос на покрива
        [-1.24, 2.28], // горен край на предното стъкло
        [-1.66, 1.44], // основа на предното стъкло
        [-2.05, 1.34], // плавен капак
        [-2.42, 1.2],
        [-2.6, 1.04], // заоблен нос
        [frontZ, 0.88],
        [frontZ, 0.36],
      ]
      b.group([0, 0, 0], [0, -Math.PI / 2, 0], () => {
        b.extrude(cabOutline, bodyW - 0.12, {
          at: [0, 0, 0],
          color: PALETTE.vanWhite,
          surface: 'gloss',
          bevel: compact ? 0.025 : 0.055,
          ao: 0.12,
        })
      })

      // Странични стени (външна равнина ТОЧНО x = ±1.03 за панела за лого!)
      for (const side of [-1, 1]) {
        // Гладък външен лист (зоната z ∈ [-0.05, 1.45], y ∈ [0.70, 1.80] остава 100% чиста!)
        b.box(0.08, 1.62, rearZ + 0.58, {
          at: [side * (halfW - 0.04), 0.7, (rearZ + 0.02 - 0.56) / 2],
          color: PALETTE.vanWhite,
          surface: 'gloss',
          ao: 0.06,
        })
        // Долен праг под товарното отделение
        b.box(0.08, 0.34, bayD + 0.04, {
          at: [side * (halfW - 0.04), 0.36, bayMidZ],
          color: PALETTE.vanWhite,
          surface: 'gloss',
          ao: 0.14,
        })
        // Долна черна защитна лайсна (под панела)
        b.box(0.05, 0.24, 2.38, {
          at: [side * (halfW + 0.005), 0.28, 0.14],
          color: PALETTE.charcoal,
          surface: 'matte',
          round: compact ? 0 : 0.015,
          ao: 0.2,
        })
        // Червена фирмена ивица ПОД панела (y = 0.56..0.635)
        b.box(0.025, 0.075, 2.42, {
          at: [side * (halfW + 0.008), 0.56, 0.14],
          color: PALETTE.red,
          surface: 'gloss',
          ao: 0.04,
        })
        // Горна червена ивица НАД панела (y = 1.94..2.00)
        b.box(0.022, 0.06, 3.04, {
          at: [side * (halfW + 0.008), 1.94, 0.96],
          color: PALETTE.red,
          surface: 'gloss',
          ao: 0.04,
        })
        // Закръглен горен ръб на покрива
        b.box(0.16, 0.18, rearZ + 0.58, {
          at: [side * (halfW - 0.08), roofY - 0.18, (rearZ + 0.02 - 0.56) / 2],
          color: PALETTE.vanWhite,
          surface: 'gloss',
          round: compact ? 0 : 0.065,
          ao: 0.06,
        })
        // Фуга на предна врата (z = -0.82)
        b.box(0.016, 1.46, 0.014, { at: [side * (halfW + 0.006), 0.56, -0.82], color: PALETTE.vanShade, surface: 'matte', ao: 0 })
        // Фуга на плъзгаща врата (z = -0.22, извън зоната на логото!)
        b.box(0.016, 1.62, 0.014, { at: [side * (halfW + 0.006), 0.52, -0.22], color: PALETTE.vanShade, surface: 'matte', ao: 0 })
        // Дръжка на предната врата
        b.box(0.048, 0.052, 0.18, { at: [side * (halfW + 0.02), 1.16, -0.95], color: PALETTE.black, surface: 'matte', round: 0.014, ao: 0.14 })
        // Дръжка на плъзгащата врата (при z = -0.32, извън панела)
        b.box(0.048, 0.14, 0.048, { at: [side * (halfW + 0.02), 1.14, -0.32], color: PALETTE.black, surface: 'matte', round: 0.012, ao: 0.14 })

        // Странично стъкло на кабината (тъмно тонирано с отблясък!)
        b.box(0.036, 0.58, 0.74, {
          at: [side * (halfW + 0.004), 1.46, -1.26],
          color: PALETTE.charcoal,
          surface: 'matte',
          round: compact ? 0 : 0.015,
          ao: 0.08,
        })
        b.box(0.042, 0.5, 0.64, {
          at: [side * (halfW + 0.006), 1.5, -1.25],
          color: '#21313d',
          surface: 'gloss',
          ao: 0,
        })
        // Малко триъгълно предно стъкло
        b.box(0.038, 0.34, 0.25, {
          at: [side * (halfW + 0.003), 1.5, -1.69],
          rot: [-0.36, 0, 0],
          color: '#21313d',
          surface: 'gloss',
          ao: 0,
        })
        // Аеродинамично огледало за обратно виждане (двойно рамо)
        b.box(0.24, 0.045, 0.055, { at: [side * (halfW + 0.1), 1.42, -1.52], color: PALETTE.black, surface: 'matte', ao: 0.12 })
        b.box(0.11, 0.27, 0.09, {
          at: [side * (halfW + 0.22), 1.36, -1.52],
          color: PALETTE.charcoal,
          surface: 'matte',
          round: compact ? 0 : 0.028,
          ao: 0.16,
        })
        b.box(0.06, 0.022, 0.022, { at: [side * (halfW + 0.22), 1.48, -1.57], color: PALETTE.glowAmber, surface: 'glow', ao: 0 })

        // Странични оранжеви габарити (под панела)
        b.box(0.02, 0.03, 0.09, { at: [side * (halfW + 0.025), 0.38, 0.55], color: PALETTE.glowAmber, surface: 'glow', ao: 0 })
        b.box(0.02, 0.03, 0.09, { at: [side * (halfW + 0.025), 0.38, 2.24], color: PALETTE.glowAmber, surface: 'glow', ao: 0 })

        // Вежди / арки над колелата (задното колело е на z = 1.92 — оставя чист марж от логото z ∈ [-0.05, 1.45]!)
        for (const wz of [-1.68, 1.92]) {
          cylX(b, 0.43, 0.43, 0.25, [side * (halfW - 0.1), 0.38, wz], {
            color: PALETTE.black,
            surface: 'matte',
            segments: compact ? 14 : 22,
            ao: 0,
          })
          // Заоблена горна и странични вежди
          b.box(0.055, 0.055, 0.72, {
            at: [side * (halfW + 0.012), 0.765, wz],
            color: PALETTE.charcoal,
            surface: 'matte',
            round: compact ? 0 : 0.02,
            ao: 0.18,
          })
          b.box(0.055, 0.32, 0.065, {
            at: [side * (halfW + 0.012), 0.44, wz - 0.38],
            color: PALETTE.charcoal,
            surface: 'matte',
            round: compact ? 0 : 0.018,
            ao: 0.18,
          })
          b.box(0.055, 0.32, 0.065, {
            at: [side * (halfW + 0.012), 0.44, wz + 0.38],
            color: PALETTE.charcoal,
            surface: 'matte',
            round: compact ? 0 : 0.018,
            ao: 0.18,
          })
        }
      }

      // --- 2. ШАСИ И ДЪНО ---
      b.box(bodyW - 0.22, 0.16, 4.9, { at: [0, 0.28, -0.05], color: PALETTE.black, surface: 'matte', ao: 0.28 })

      // --- 3. МОДЕРНА ПРЕДНИЦА (−Z) с ЯСНО наклонено панорамно стъкло! ---
      // Изчислен наклон на cabOutline: от (-1.66, 1.44) до (-1.24, 2.28) => dx=0.42, dy=0.84, ъгъл atan2(0.42, 0.84) ≈ 0.463 rad!
      // Поставяме стъклото с 6 см НАВЪН пред скоса, за да НЕ се скрива в екструзията!
      const wsAngle = Math.atan2(0.42, 0.84)
      b.group([0, 1.84, -1.53], [wsAngle, 0, 0], () => {
        // Черна гумена рамка
        b.box(bodyW - 0.16, 0.96, 0.065, {
          at: [0, -0.48, 0],
          color: PALETTE.black,
          surface: 'matte',
          round: compact ? 0 : 0.018,
          ao: 0.08,
        })
        // Тъмно синьо-сиво отразяващо панорамно стъкло
        b.box(bodyW - 0.28, 0.84, 0.04, {
          at: [0, -0.42, -0.025],
          color: '#20313d',
          surface: 'gloss',
          ao: 0,
        })
        // Дискретен светъл отблясък през стъклото (само десктоп)
        if (!compact) {
          b.box(0.24, 0.78, 0.046, {
            at: [-0.36, -0.39, -0.028],
            rot: [0, 0, -0.28],
            color: '#9dbbd1',
            surface: 'glass',
            ao: 0,
          })
        }
      })

      // Чистачки в долната част на предното стъкло
      if (!compact) {
        for (const wx of [-0.42, 0.28]) {
          b.box(0.56, 0.024, 0.028, { at: [wx, 1.46, -1.72], rot: [0, 0.05, -0.07], color: PALETTE.black, surface: 'matte', ao: 0 })
        }
      }

      // Черна предна решетка с ламели и червена акцентна линия (БЕЗ марка/текст!)
      b.box(1.18, 0.36, 0.1, { at: [0, 0.68, frontZ - 0.04], color: PALETTE.black, surface: 'matte', round: compact ? 0 : 0.025, ao: 0.14 })
      for (let i = 0; i < 3; i += 1) {
        b.box(1.08, 0.026, 0.035, { at: [0, 0.74 + i * 0.095, frontZ - 0.088], color: PALETTE.metalMid, surface: 'metal', ao: 0.08 })
      }
      b.box(1.08, 0.028, 0.036, { at: [0, 0.99, frontZ - 0.088], color: PALETTE.red, surface: 'gloss', ao: 0 })

      // Заоблена предна броня + долен въздухозаборник
      b.box(bodyW + 0.08, 0.34, 0.28, { at: [0, 0.25, frontZ + 0.01], color: PALETTE.charcoal, surface: 'matte', round: compact ? 0 : 0.055, ao: 0.22 })
      b.box(1.1, 0.12, 0.06, { at: [0, 0.3, frontZ - 0.115], color: PALETTE.black, surface: 'matte', ao: 0.1 })

      // Регистрационна табела БЕЗ текст (черна рамка + светло поле)
      b.box(0.56, 0.145, 0.028, { at: [0, 0.42, frontZ - 0.128], color: PALETTE.black, surface: 'matte', ao: 0.06 })
      b.box(0.52, 0.115, 0.032, { at: [0, 0.435, frontZ - 0.132], color: PALETTE.lightWarm, surface: 'matte', ao: 0 })

      // Модерни фарове (тъмен корпус + LED дневна ивица + проектор) + халогени
      for (const side of [-1, 1]) {
        b.box(0.38, 0.22, 0.1, { at: [side * 0.78, 0.81, frontZ - 0.035], color: PALETTE.black, surface: 'matte', round: compact ? 0 : 0.025, ao: 0.1 })
        // LED дневна лента
        b.box(0.31, 0.036, 0.04, { at: [side * 0.78, 0.96, frontZ - 0.075], color: PALETTE.glowHeadlight, surface: 'glow', ao: 0 })
        // Основна светлина / рефлектор
        b.cylinder(0.055, 0.055, 0.045, {
          at: [side * 0.74, 0.87, frontZ - 0.07],
          rot: [Math.PI / 2, 0, 0],
          segments: 12,
          color: PALETTE.glowHeadlight,
          surface: 'glow',
          ao: 0,
        })
        b.cylinder(0.038, 0.038, 0.045, {
          at: [side * 0.86, 0.87, frontZ - 0.07],
          rot: [Math.PI / 2, 0, 0],
          segments: 10,
          color: PALETTE.metalLight,
          surface: 'metal',
          ao: 0,
        })
        // Халоген в бронята
        b.cylinder(0.052, 0.052, 0.055, {
          at: [side * 0.8, 0.37, frontZ - 0.135],
          rot: [Math.PI / 2, 0, 0],
          segments: 12,
          color: PALETTE.glowHeadlight,
          surface: 'glow',
          ao: 0,
        })
        // Горни оранжеви габарити
        b.box(0.11, 0.042, 0.04, { at: [side * 0.74, 2.34, -1.16], color: PALETTE.glowAmber, surface: 'glow', ao: 0 })
      }
      // Леки релефни линии по капака
      if (!compact) {
        for (const side of [-1, 1]) {
          b.box(0.045, 0.024, 0.56, { at: [side * 0.48, 1.25, -2.08], rot: [0.3, 0, 0], color: PALETTE.vanShade, surface: 'gloss', ao: 0.08 })
        }
      }

      // --- 4. КОЛЕЛА И АЛУМИНИЕВИ ДЖАНТИ (y = 0 допира земята) ---
      const wheelR = 0.38
      const wheelW = 0.24
      for (const side of [-1, 1]) {
        for (const wz of [-1.68, 1.92]) {
          const wx = side * 0.94
          // Гума
          cylX(b, wheelR, wheelR, wheelW, [wx, wheelR, wz], {
            color: PALETTE.charcoal,
            surface: 'matte',
            segments: compact ? 16 : 24,
            ao: 0.18,
          })
          // Вътрешен спирачен диск
          cylX(b, 0.24, 0.24, wheelW + 0.015, [wx, wheelR, wz], {
            color: PALETTE.metalDark,
            surface: 'metal',
            segments: compact ? 14 : 20,
            ao: 0.1,
          })
          const rimX = side * (0.94 + side * 0.12)
          // Външен борд на джантата
          cylX(b, 0.245, 0.245, 0.028, [rimX, wheelR, wz], {
            color: PALETTE.metalLight,
            surface: 'metal',
            segments: compact ? 14 : 22,
            ao: 0.06,
          })
          cylX(b, 0.195, 0.195, 0.032, [rimX + side * 0.002, wheelR, wz], {
            color: PALETTE.graphite,
            surface: 'metal',
            segments: compact ? 14 : 20,
            ao: 0.04,
          })
          // 6 спици
          for (let i = 0; i < 6; i += 1) {
            const ang = (i / 6) * Math.PI * 2
            b.box(0.03, 0.19, 0.048, {
              at: [rimX + side * 0.016, wheelR + Math.sin(ang) * 0.11, wz + Math.cos(ang) * 0.11],
              rot: [ang + Math.PI / 2, 0, 0],
              color: PALETTE.metalLight,
              surface: 'metal',
              ao: 0.04,
            })
          }
          // Централна капачка
          cylX(b, 0.058, 0.058, 0.042, [rimX + side * 0.024, wheelR, wz], {
            color: PALETTE.charcoal,
            surface: 'metal',
            segments: 12,
            ao: 0.06,
          })
          // Калобран
          b.box(0.24, 0.22, 0.02, { at: [wx, 0.14, wz + 0.44], color: PALETTE.black, surface: 'matte', ao: 0.14 })
        }
      }

      // --- 5. ЗАДНА ЧАСТ (+Z) — ОТВОРЕНИ ВРАТИ И ТОВАРНО ОТДЕЛЕНИЕ ---
      b.box(bodyW - 0.14, 0.14, bayD + 0.04, { at: [0, roofY - 0.14, bayMidZ], color: PALETTE.vanWhite, surface: 'gloss', ao: 0.06 })
      b.box(bayW, bayH, 0.08, { at: [0, floorY, bayZ0], color: PALETTE.charcoal, surface: 'matte', ao: 0.26 })
      b.box(bayW + 0.02, 0.05, bayD, { at: [0, floorY, bayMidZ], color: PALETTE.graphite, surface: 'matte', ao: 0.18 })
      for (const side of [-1, 1]) {
        b.box(0.05, bayH, bayD, { at: [side * (bayW / 2), floorY, bayMidZ], color: PALETTE.plasterPanel, surface: 'matte', ao: 0.22 })
      }
      b.box(bayW + 0.08, 0.06, bayD, { at: [0, floorY + bayH - 0.06, bayMidZ], color: PALETTE.linen, surface: 'matte', ao: 0.14 })
      b.box(0.08, 0.025, 1.25, { at: [0, floorY + bayH - 0.085, bayMidZ + 0.2], color: PALETTE.glowSoft, surface: 'glow', ao: 0 })

      // Заден портал и уплътнение
      b.box(0.11, bayH + 0.12, 0.14, { at: [-halfW + 0.055, floorY - 0.04, rearZ + 0.02], color: PALETTE.vanWhite, surface: 'gloss', ao: 0.14 })
      b.box(0.11, bayH + 0.12, 0.14, { at: [halfW - 0.055, floorY - 0.04, rearZ + 0.02], color: PALETTE.vanWhite, surface: 'gloss', ao: 0.14 })
      b.box(bodyW, 0.18, 0.14, { at: [0, floorY + bayH, rearZ + 0.02], color: PALETTE.vanWhite, surface: 'gloss', ao: 0.1 })
      b.box(0.04, bayH, 0.04, { at: [-bayW / 2 + 0.02, floorY, rearZ + 0.08], color: PALETTE.black, surface: 'matte', ao: 0 })
      b.box(0.04, bayH, 0.04, { at: [bayW / 2 - 0.02, floorY, rearZ + 0.08], color: PALETTE.black, surface: 'matte', ao: 0 })
      b.box(bayW, 0.04, 0.04, { at: [0, floorY + bayH - 0.04, rearZ + 0.08], color: PALETTE.black, surface: 'matte', ao: 0 })

      // Задна броня + стопове
      b.box(bodyW + 0.08, 0.24, 0.28, { at: [0, 0.26, rearZ + 0.1], color: PALETTE.charcoal, surface: 'matte', round: compact ? 0 : 0.03, ao: 0.22 })
      for (const side of [-1, 1]) {
        b.box(0.12, 0.56, 0.08, { at: [side * (halfW - 0.03), 0.72, rearZ + 0.07], color: PALETTE.black, surface: 'matte', round: 0.015, ao: 0.1 })
        b.box(0.075, 0.26, 0.04, { at: [side * (halfW - 0.03), 0.98, rearZ + 0.1], color: PALETTE.glowTail, surface: 'glow', ao: 0 })
        b.box(0.075, 0.11, 0.04, { at: [side * (halfW - 0.03), 0.85, rearZ + 0.1], color: PALETTE.glowAmber, surface: 'glow', ao: 0 })
        b.box(0.075, 0.09, 0.04, { at: [side * (halfW - 0.03), 0.74, rearZ + 0.1], color: PALETTE.glowHeadlight, surface: 'glow', ao: 0 })
      }
      b.box(0.46, 0.05, 0.04, { at: [0, 2.38, rearZ + 0.09], color: PALETTE.glowTail, surface: 'glow', ao: 0 })

      // Отворени задни врати
      for (const side of [-1, 1]) {
        const doorW = bayW / 2
        const doorH = bayH - 0.02
        const openAngle = side === -1 ? -Math.PI * 0.68 : Math.PI * 0.68
        b.group([side * (halfW - 0.05), floorY + 0.01, rearZ + 0.07], [0, openAngle, 0], () => {
          const cx = -side * (doorW / 2)
          b.box(doorW, doorH, 0.075, { at: [cx, 0, 0], color: PALETTE.vanWhite, surface: 'gloss', round: compact ? 0 : 0.018, ao: 0.14 })
          b.box(doorW - 0.12, doorH * 0.52, 0.025, { at: [cx, 0.09, -0.042], color: PALETTE.plasterPanelDark, surface: 'matte', ao: 0.1 })
          b.box(doorW - 0.22, 0.58, 0.03, { at: [cx, 1.06, -0.035], color: PALETTE.charcoal, surface: 'matte', ao: 0.08 })
          b.box(doorW - 0.28, 0.52, 0.088, { at: [cx, 1.09, 0], color: '#21313d', surface: 'gloss', ao: 0 })
          b.box(doorW - 0.04, 0.08, 0.016, { at: [cx, 0.08, 0.042], color: PALETTE.red, surface: 'gloss', ao: 0 })
          b.box(0.05, 0.16, 0.04, { at: [-side * (doorW - 0.14), 0.72, 0.055], color: PALETTE.black, surface: 'matte', round: 0.008, ao: 0.12 })
          for (const hy of [0.28, 1.46]) {
            b.box(0.11, 0.065, 0.09, { at: [-side * 0.04, hy, 0.025], color: PALETTE.metalDark, surface: 'metal', ao: 0.12 })
          }
        })
      }

      // --- 6. ОБОРУДВАНЕ В ТОВАРНОТО ОТДЕЛЕНИЕ ---
      const rackX = -0.64
      const rackZ0 = 0.65
      const rackZ1 = 2.38
      const rackW = 0.44
      const rackD = rackZ1 - rackZ0
      const rackMidZ = (rackZ0 + rackZ1) / 2
      for (const px of [rackX - rackW / 2, rackX + rackW / 2]) {
        for (const pz of [rackZ0, rackZ1]) {
          b.box(0.035, 1.56, 0.035, { at: [px, floorY + 0.05, pz], color: PALETTE.metalDark, surface: 'metal', ao: 0.14 })
        }
      }
      const shelfYs = [floorY + 0.42, floorY + 0.92, floorY + 1.42]
      for (const sy of shelfYs) {
        b.box(rackW + 0.02, 0.032, rackD + 0.02, { at: [rackX, sy, rackMidZ], color: PALETTE.metalMid, surface: 'metal', ao: 0.14 })
        b.box(0.018, 0.055, rackD, { at: [rackX + rackW / 2, sy + 0.03, rackMidZ], color: PALETTE.red, surface: 'metal', ao: 0.04 })
      }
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
          b.box(0.2 * j.s, 0.34 * j.s, 0.26 * j.s, { at: [0, 0, 0], color: PALETTE.linen, surface: 'gloss', round: compact ? 0 : 0.03, ao: 0.16 })
          b.box(0.206 * j.s, 0.09 * j.s, 0.19 * j.s, { at: [0, 0.12 * j.s, 0], color: PALETTE.red, surface: 'matte', ao: 0.04 })
          b.cylinder(0.032 * j.s, 0.036 * j.s, 0.045 * j.s, { at: [0, 0.34 * j.s, 0.07 * j.s], segments: 10, color: PALETTE.black, surface: 'matte', ao: 0.08 })
        })
      }
      const casePositions: Array<{ x: number; y: number; z: number; w: number; h: number; d: number; ry: number }> = [
        { x: -0.64, y: shelfYs[1] + 0.032, z: 1.1, w: 0.34, h: 0.22, d: 0.44, ry: 0.04 },
        { x: 0.24, y: floorY + 0.05, z: 2.15, w: 0.48, h: 0.18, d: 0.36, ry: -0.1 },
        { x: 0.24, y: floorY + 0.23, z: 2.12, w: 0.44, h: 0.17, d: 0.32, ry: 0.08 },
        ...(compact ? [] : [{ x: -0.64, y: shelfYs[2] + 0.032, z: 1.88, w: 0.32, h: 0.2, d: 0.42, ry: -0.05 }]),
      ]
      for (const c of casePositions) {
        b.group([c.x, c.y, c.z], [0, c.ry, 0], () => {
          b.box(c.w, c.h, c.d, { at: [0, 0, 0], color: PALETTE.charcoal, surface: 'matte', round: compact ? 0 : 0.02, ao: 0.18 })
          for (const side of [-1, 1]) {
            b.box(0.045, 0.05, 0.025, { at: [side * (c.w * 0.28), c.h * 0.55, c.d / 2 + 0.008], color: PALETTE.red, surface: 'gloss', ao: 0 })
          }
          b.box(0.14, 0.028, 0.028, { at: [0, c.h * 0.58, c.d / 2 + 0.022], color: PALETTE.black, surface: 'matte', ao: 0 })
        })
      }
      b.cylinder(0.13, 0.13, 0.52, { at: [0.64, floorY + 0.05, 1.38], segments: compact ? 12 : 18, color: PALETTE.metalLight, surface: 'metal', ao: 0.16 })
      b.cylinder(0.045, 0.045, 0.12, { at: [0.64, floorY + 0.57, 1.38], segments: 10, color: PALETTE.red, surface: 'gloss', ao: 0.06 })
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
        b.box(0.05, 0.08, 3.1, { at: [side * 0.78, roofY, 0.75], color: PALETTE.black, surface: 'metal', ao: 0.1 })
      }
      for (const gz of [-0.55, 0.45, 1.45, 2.2]) {
        b.box(1.66, 0.04, 0.06, { at: [0, roofY + 0.06, gz], color: PALETTE.metalDark, surface: 'metal', ao: 0.08 })
      }
      if (!compact) {
        for (const lx of [-0.56, -0.18]) {
          b.box(0.036, 0.065, 3.35, { at: [lx, roofY + 0.1, 0.76], color: PALETTE.metalLight, surface: 'metal', ao: 0.08 })
        }
        for (let i = 0; i < 10; i += 1) {
          cylX(b, 0.014, 0.014, 0.38, [-0.37, roofY + 0.132, -0.7 + i * 0.32], { color: PALETTE.metalMid, surface: 'metal', segments: 8, ao: 0 })
        }
        cylZ(b, 0.03, 0.03, 0.38, [-0.62, 0.25, rearZ - 0.04], { color: PALETTE.metalMid, surface: 'metal', segments: 10, ao: 0.05 })
      }
    })
  }, [compact])

  useEffect(() => () => disposeParts(parts), [parts])

  return <Parts parts={parts} castShadow={!compact} receiveShadow={!compact} />
}
