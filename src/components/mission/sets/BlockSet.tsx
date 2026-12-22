import { useEffect, useMemo } from 'react'

import { buildParts, seededRandom, type SceneBuilder, type Vec3 } from '../kit/builder'
import { Parts } from '../kit/Parts'
import { BLOCK, LAMPS, SPOTS } from '../missionLayout'
import { addFramedWindow, addPendantLamp, cylZ, disposeParts, PALETTE } from '../props/kitHelpers'

/** Кухненски стол с облегалка. */
function addChair(b: SceneBuilder, at: Vec3, rotY: number, compact: boolean) {
  b.group(at, [0, rotY, 0], () => {
    // 4 крака
    for (const sx of [-0.19, 0.19]) {
      for (const sz of [-0.19, 0.19]) {
        const h = sz < 0 ? 0.88 : 0.45
        b.box(0.036, h, 0.036, { at: [sx, 0, sz], color: PALETTE.woodDark, surface: 'wood', ao: 0.2 })
      }
    }
    // Седалка
    b.box(0.44, 0.045, 0.44, { at: [0, 0.45, 0], color: PALETTE.woodWarm, surface: 'wood', round: compact ? 0 : 0.012, ao: 0.15 })
    // Облегалка (2 напречни летви)
    b.box(0.42, 0.11, 0.03, { at: [0, 0.72, -0.19], color: PALETTE.woodWarm, surface: 'wood', round: compact ? 0 : 0.008, ao: 0.1 })
    if (!compact) {
      b.box(0.42, 0.08, 0.028, { at: [0, 0.58, -0.19], color: PALETTE.woodWarm, surface: 'wood', ao: 0.08 })
    }
  })
}

export function BlockSet({ compact = false }: { compact?: boolean }) {
  const parts = useMemo(() => {
    const rand = seededRandom(303)
    return buildParts((b) => {
      const { width: W, depth: D, storey: H, facadeHeight: FH, door, innerWallZ, innerDoor, exit } = BLOCK
      const hw = W / 2 // 5
      const hd = D / 2 // 8
      const wallT = 0.26

      // --- 1. ПОДОВЕ И ТАВАН НА ПРИЗЕМНИЯ ЕТАЖ (y = 0..3.0) ---
      // Външна/основна плоча
      b.box(W + 0.5, 0.08, D + 0.5, { at: [0, -0.08, 0], color: PALETTE.concreteDark, surface: 'concrete', tile: 2.0, ao: 0.08 })
      // Под на входа (z > innerWallZ): терацо/мозайка
      const entD = hd - innerWallZ
      const entMidZ = (hd + innerWallZ) / 2
      b.plane(W - 0.1, entD, {
        rot: [-Math.PI / 2, 0, 0],
        at: [0, 0.006, entMidZ],
        color: PALETTE.concreteLight,
        surface: 'concrete',
        tile: 1.4,
        ao: 0,
      })
      // Под на кухнята (z < innerWallZ): топли керамични плочки
      const kitD = innerWallZ + hd
      const kitMidZ = (innerWallZ - hd) / 2
      b.plane(W - 0.1, kitD, {
        rot: [-Math.PI / 2, 0, 0],
        at: [0, 0.006, kitMidZ],
        color: PALETTE.tileFloor,
        surface: 'plaster',
        tile: 1.2,
        ao: 0,
      })
      // Декоративен бордюр в кухнята (по-тъмни квадрати по диагонал, пестеливо)
      if (!compact) {
        for (let ix = -4; ix <= 4; ix += 2) {
          for (let iz = -7; iz <= -1; iz += 2) {
            b.box(0.85, 0.004, 0.85, {
              at: [ix, 0.007, iz],
              color: PALETTE.plasterAged,
              surface: 'matte',
              ao: 0,
            })
          }
        }
      }
      // Таван на приземния етаж (y = 3.0)
      b.box(W, 0.24, D, { at: [0, H, 0], color: PALETTE.plasterCream, surface: 'plaster', tile: 2.2, ao: 0.06 })

      // --- 2. СТРАНИЧНИ СТЕНИ (приземен етаж + горна панелна фасада) ---
      for (const side of [-1, 1]) {
        // Вътрешна стена приземен етаж (вход + кухня)
        b.box(wallT, H, D, {
          at: [side * (hw - wallT / 2), 0, 0],
          color: PALETTE.plasterWarm,
          surface: 'plaster',
          tile: 1.8,
          ao: 0.22,
        })
        // Боядисан цокъл (dado) във входа (y = 0..1.15)
        b.box(0.03, 1.15, entD, {
          at: [side * (hw - wallT - 0.015), 0, entMidZ],
          color: '#a99f93',
          surface: 'plaster',
          ao: 0.22,
        })
        // Тънка червено-кафява лента над цокъла
        b.box(0.038, 0.045, entD, {
          at: [side * (hw - wallT - 0.018), 1.15, entMidZ],
          color: PALETTE.woodBeam,
          surface: 'wood',
          ao: 0.05,
        })
        // Перваз до пода в кухнята
        b.box(0.05, 0.11, kitD, {
          at: [side * (hw - wallT - 0.02), 0, kitMidZ],
          color: PALETTE.woodDark,
          surface: 'wood',
          ao: 0.16,
        })
      }

      // --- 3. ПРЕДНА (+Z) И ЗАДНА (−Z) СТЕНА НА ПРИЗЕМНИЯ ЕТАЖ С ОТВОРЕНИ ВРАТИ ---
      const makeDoorWall = (z: number, openW: number, openH: number, outwardSign: 1 | -1, isFront: boolean) => {
        const outline: Array<[number, number]> = [
          [-hw, 0],
          [hw, 0],
          [hw, H],
          [-hw, H],
        ]
        const hole: Array<[number, number]> = [
          [-openW / 2, 0],
          [openW / 2, 0],
          [openW / 2, openH],
          [-openW / 2, openH],
        ]
        b.extrude(outline, wallT, {
          at: [0, 0, z],
          holes: [hole],
          color: isFront ? PALETTE.plasterPanel : PALETTE.plasterWarm,
          surface: 'plaster',
          tile: 1.8,
          ao: 0.22,
        })
        // Каса/рамка на входа
        b.box(0.14, openH + 0.1, wallT + 0.12, { at: [-openW / 2 - 0.06, 0, z], color: PALETTE.charcoal, surface: 'metal', ao: 0.16 })
        b.box(0.14, openH + 0.1, wallT + 0.12, { at: [openW / 2 + 0.06, 0, z], color: PALETTE.charcoal, surface: 'metal', ao: 0.16 })
        b.box(openW + 0.28, 0.14, wallT + 0.14, { at: [0, openH, z], color: PALETTE.charcoal, surface: 'metal', ao: 0.12 })
        // Отворени крила, прибрани широко НАВЪН (не прозират през стената!)
        const leafW = openW / 2 - 0.04
        for (const sx of [-1, 1]) {
          b.group([sx * (openW / 2 + 0.02), 0.02, z + outwardSign * (wallT / 2 + 0.08)], [0, -sx * outwardSign * 0.22, 0], () => {
            b.box(leafW, openH - 0.06, 0.065, {
              at: [sx * (leafW / 2), 0, 0],
              color: isFront ? PALETTE.charcoal : PALETTE.woodDark,
              surface: isFront ? 'metal' : 'wood',
              ao: 0.2,
            })
            b.box(leafW - 0.26, openH * 0.45, 0.075, {
              at: [sx * (leafW / 2), openH * 0.42, 0],
              color: PALETTE.slateMuted,
              surface: 'glass',
              ao: 0,
            })
            b.box(0.04, 0.28, 0.09, {
              at: [sx * (leafW - 0.16), 1.05, outwardSign * 0.03],
              color: PALETTE.red,
              surface: 'metal',
              ao: 0,
            })
          })
        }
      }

      makeDoorWall(hd - wallT / 2, door.w, door.h, 1, true)
      makeDoorWall(-hd + wallT / 2, exit.w, exit.h, -1, false)

      // Козирка над главния вход (+Z)
      b.box(4.2, 0.22, 1.55, { at: [0, 3.02, hd + 0.72], color: PALETTE.concrete, surface: 'concrete', round: compact ? 0 : 0.02, ao: 0.2 })
      b.box(4.26, 0.08, 0.14, { at: [0, 3.16, hd + 1.46], color: PALETTE.red, surface: 'matte', ao: 0.06 })
      for (const sx of [-1.75, 1.75]) {
        b.box(0.14, 3.02, 0.14, { at: [sx, 0, hd + 1.32], color: PALETTE.metalDark, surface: 'metal', ao: 0.22 })
      }
      // Стъпало/рампа пред входа
      b.box(4.4, 0.06, 1.25, { at: [0, -0.04, hd + 0.65], color: PALETTE.concrete, surface: 'concrete', ao: 0.18 })

      // --- 4. ПАНЕЛНА ФАСАДА НА 5 ЕТАЖА (y = 3.24..15.6) ---
      const upperH = FH - (H + 0.24) // 12.36 м (4 горни етажа)
      // Основен обем на горните етажи (не е кух — вижда се само отвън!)
      b.box(W, upperH, D, {
        at: [0, H + 0.24, 0],
        color: PALETTE.plasterPanel,
        surface: 'plaster',
        tile: 2.5,
        ao: 0.12,
      })
      // Покривен парапет на 5-ия етаж
      b.box(W + 0.3, 0.55, D + 0.3, { at: [0, FH, 0], color: PALETTE.concrete, surface: 'concrete', ao: 0.14 })
      b.box(W + 0.38, 0.1, D + 0.38, { at: [0, FH + 0.55, 0], color: PALETTE.metalDark, surface: 'metal', ao: 0.08 })
      // Асансьорна надстройка на покрива
      b.box(3.4, 2.1, 3.8, { at: [-1.4, FH + 0.55, 0.5], color: PALETTE.plasterPanelDark, surface: 'plaster', ao: 0.14 })

      // Етажни пояси, балкони и прозорци на +Z и −Z фасади (4 горни етажа)
      for (const face of [1, -1]) {
        const fz = face * hd
        for (let floor = 1; floor <= 4; floor += 1) {
          const fy = floor * H + 0.24
          // Хоризонтална панелна фуга
          b.box(W + 0.06, 0.08, 0.08, { at: [0, fy, fz], color: PALETTE.plasterPanelDark, surface: 'concrete', ao: 0.08 })

          // Балкон отляво и отдясно (в средата има прозорец на стълбището)
          for (const bx of [-2.85, 2.85]) {
            const isLit = rand() > 0.38
            // Плоча на балкона
            b.box(3.0, 0.18, 1.15, { at: [bx, fy, fz + face * 0.56], color: PALETTE.concreteLight, surface: 'concrete', ao: 0.18 })
            // Парапет на балкона
            b.box(3.0, 0.96, 0.1, {
              at: [bx, fy + 0.18, fz + face * 1.09],
              color: floor % 2 === 0 ? PALETTE.plasterWarm : PALETTE.terracotta,
              surface: 'plaster',
              ao: 0.14,
            })
            b.box(3.04, 0.06, 0.14, { at: [bx, fy + 1.14, fz + face * 1.09], color: PALETTE.metalDark, surface: 'metal', ao: 0.06 })
            // Странични стенички на балкона
            if (!compact) {
              for (const sx of [-1.46, 1.46]) {
                b.box(0.08, 0.96, 1.1, {
                  at: [bx + sx, fy + 0.18, fz + face * 0.54],
                  color: PALETTE.plasterPanelDark,
                  surface: 'concrete',
                  ao: 0.12,
                })
              }
            }
            // Прозорец/балконска врата
            addFramedWindow(b, {
              at: [bx, fy + 0.72, fz + face * 0.03],
              rotY: face === 1 ? 0 : Math.PI,
              w: 1.75,
              h: 1.45,
              frameDepth: 0.12,
              frameColor: PALETTE.lightWarm,
              sillColor: PALETTE.concrete,
              glow: isLit,
              glowColor: PALETTE.glowWindow,
              mullions: !compact,
              sill: false,
              compact,
            })
          }
          // Централен стълбищен прозорец (свети топло!)
          addFramedWindow(b, {
            at: [0, fy + 0.65, fz + face * 0.04],
            rotY: face === 1 ? 0 : Math.PI,
            w: 1.3,
            h: 1.8,
            frameDepth: 0.12,
            frameColor: PALETTE.charcoal,
            sillColor: PALETTE.concrete,
            glow: true,
            glowColor: PALETTE.glowSoft,
            mullions: false,
            sill: true,
            compact,
          })
        }
        // Странични фуги на панелите
        if (!compact) {
          for (const fx of [-3.3, 0, 3.3]) {
            b.box(0.06, upperH, 0.05, { at: [fx, H + 0.24, fz + face * 0.01], color: PALETTE.plasterPanelDark, surface: 'concrete', ao: 0.05 })
          }
        }
      }

      // Странични прозорци на горните етажи (x = ±5)
      if (!compact) {
        for (const side of [-1, 1]) {
          for (let floor = 1; floor <= 4; floor += 1) {
            const fy = floor * H + 0.24
            for (const wz of [-4.5, 4.5]) {
              addFramedWindow(b, {
                at: [side * (hw + 0.02), fy + 0.9, wz],
                rotY: side === 1 ? Math.PI / 2 : -Math.PI / 2,
                w: 1.4,
                h: 1.35,
                frameDepth: 0.12,
                frameColor: PALETTE.lightWarm,
                sillColor: PALETTE.concrete,
                glow: rand() > 0.55,
                glowColor: PALETTE.glowWindow,
                mullions: false,
                sill: true,
                compact: true,
              })
            }
          }
        }
      }

      // --- 5. ВЪТРЕШНА СТЕНА МЕЖДУ ВХОДА И КУХНЯТА (z = innerWallZ = 0.6) ---
      const innerOutline: Array<[number, number]> = [
        [-hw + wallT, 0],
        [hw - wallT, 0],
        [hw - wallT, H],
        [-hw + wallT, H],
      ]
      const innerHole: Array<[number, number]> = [
        [-innerDoor.w / 2, 0],
        [innerDoor.w / 2, 0],
        [innerDoor.w / 2, innerDoor.h],
        [-innerDoor.w / 2, innerDoor.h],
      ]
      b.extrude(innerOutline, 0.2, {
        at: [0, 0, innerWallZ],
        holes: [innerHole],
        color: PALETTE.plasterWarm,
        surface: 'plaster',
        tile: 1.8,
        ao: 0.2,
      })
      // Дървена каса на вътрешната врата + широко отворени крила встрани
      b.box(0.11, innerDoor.h + 0.06, 0.28, { at: [-innerDoor.w / 2 - 0.04, 0, innerWallZ], color: PALETTE.woodDark, surface: 'wood', ao: 0.15 })
      b.box(0.11, innerDoor.h + 0.06, 0.28, { at: [innerDoor.w / 2 + 0.04, 0, innerWallZ], color: PALETTE.woodDark, surface: 'wood', ao: 0.15 })
      b.box(innerDoor.w + 0.2, 0.11, 0.28, { at: [0, innerDoor.h, innerWallZ], color: PALETTE.woodDark, surface: 'wood', ao: 0.12 })
      // Отворено крило, прибрано плътно вляво навътре към кухнята (извън |x| < 1.12!)
      b.group([-innerDoor.w / 2 - 0.04, 0.02, innerWallZ - 0.14], [0, Math.PI * 0.9, 0], () => {
        b.box(1.05, innerDoor.h - 0.06, 0.055, { at: [0.525, 0, 0], color: PALETTE.woodWarm, surface: 'wood', ao: 0.16 })
        b.box(0.03, 0.14, 0.12, { at: [0.92, 1.02, 0], color: PALETTE.metalDark, surface: 'metal', ao: 0 })
      })

      // --- 6. ВХОД / ОБЩИ ЧАСТИ (z > 0.6) ---
      // Лампа на тавана (ТОЧНО на LAMPS.block[0] = [0, 2.8, 4.8])
      const [lx0, ly0, lz0] = LAMPS.block[0]
      b.cylinder(0.24, 0.26, 0.08, { at: [lx0, H - 0.08, lz0], segments: 16, color: PALETTE.charcoal, surface: 'metal', ao: 0.08 })
      b.sphere(0.16, { at: [lx0, ly0, lz0], scale: [1.2, 0.48, 1.2], segments: 14, color: PALETTE.glowWarm, surface: 'glow', ao: 0 })

      // Пощенски кутии на лявата стена (x = -4.64, z = 5.4)
      b.group([-hw + wallT + 0.09, 1.18, 5.4], [0, Math.PI / 2, 0], () => {
        b.box(1.55, 0.96, 0.18, { at: [0, 0, 0], color: PALETTE.metalLight, surface: 'metal', round: compact ? 0 : 0.015, ao: 0.2 })
        for (let r = 0; r < 3; r += 1) {
          for (let c = 0; c < 4; c += 1) {
            const bx = -0.56 + c * 0.375
            const by = 0.08 + r * 0.295
            b.box(0.32, 0.25, 0.025, { at: [bx, by, 0.095], color: PALETTE.plasterCream, surface: 'metal', ao: 0.08 })
            b.box(0.22, 0.022, 0.032, { at: [bx, by + 0.17, 0.098], color: PALETTE.charcoal, surface: 'matte', ao: 0 })
            if ((r + c) % 4 === 0) {
              b.box(0.055, 0.025, 0.034, { at: [bx + 0.09, by + 0.06, 0.1], color: PALETTE.red, surface: 'gloss', ao: 0 })
            }
          }
        }
      })

      // Електромерно табло на лявата стена (z = 3.1)
      b.group([-hw + wallT + 0.12, 1.1, 3.1], [0, Math.PI / 2, 0], () => {
        b.box(0.88, 1.18, 0.22, { at: [0, 0, 0], color: PALETTE.metalMid, surface: 'metal', round: compact ? 0 : 0.015, ao: 0.2 })
        b.box(0.76, 1.06, 0.025, { at: [0, 0.06, 0.11], color: PALETTE.metalLight, surface: 'metal', ao: 0.06 })
        b.box(0.03, 0.16, 0.05, { at: [0.31, 0.52, 0.12], color: PALETTE.black, surface: 'matte', ao: 0 })
        // Малък червен предупредителен триъгълник/акцент (без текст)
        b.box(0.11, 0.08, 0.02, { at: [0, 0.85, 0.125], color: PALETTE.red, surface: 'gloss', ao: 0 })
      })
      // Вертикални кабели/гофри над таблото
      for (const tz of [2.9, 3.05, 3.25]) {
        b.cylinder(0.022, 0.022, 0.72, { at: [-hw + wallT + 0.07, 2.28, tz], segments: 8, color: PALETTE.metalDark, surface: 'metal', ao: 0.08 })
      }

      // Тръби по тавана и лявата стена (извън коридора |x| < 1.5!)
      const pipeYs = [2.66, 2.8]
      pipeYs.forEach((py, idx) => {
        cylZ(b, 0.045 - idx * 0.008, 0.045 - idx * 0.008, entD - 0.15, [-hw + wallT + 0.14 + idx * 0.14, py, entMidZ], {
          color: idx === 0 ? PALETTE.metalMid : PALETTE.copper,
          surface: 'metal',
          segments: compact ? 8 : 12,
          ao: 0.1,
        })
      })
      // Скоби по тръбите
      if (!compact) {
        for (const cz of [2.0, 4.0, 6.0]) {
          b.box(0.32, 0.04, 0.05, { at: [-hw + wallT + 0.2, 2.85, cz], color: PALETTE.black, surface: 'metal', ao: 0 })
        }
      }

      // Подов сифон (вляво от коридора)
      b.box(0.28, 0.014, 0.28, { at: [-2.35, 0.004, 4.4], color: PALETTE.metalDark, surface: 'metal', ao: 0.08 })
      if (!compact) {
        for (let i = -2; i <= 2; i += 1) {
          b.box(0.22, 0.018, 0.016, { at: [-2.35, 0.005, 4.4 + i * 0.045], color: PALETTE.black, surface: 'matte', ao: 0 })
        }
      }

      // --- ОТВОРЕНА ТЕХНИЧЕСКА ШАХТА на SPOTS.blockShaft = [3, 0, 4] ---
      // Отвор 1.3 (по z) × 1.7 (височина), основа на пода, гледа към −X към коридора!
      const [sx, , sz] = SPOTS.blockShaft
      const shaftDepth = hw - wallT - sx // от x = 3.0 до 4.74
      const shaftW = 1.3
      const shaftOpenH = 1.7
      // Странични стенички на шахтата и горна част над отвора
      b.box(shaftDepth, H, 0.14, { at: [sx + shaftDepth / 2, 0, sz - shaftW / 2 - 0.07], color: PALETTE.plasterAged, surface: 'plaster', ao: 0.28 })
      b.box(shaftDepth, H, 0.14, { at: [sx + shaftDepth / 2, 0, sz + shaftW / 2 + 0.07], color: PALETTE.plasterAged, surface: 'plaster', ao: 0.28 })
      b.box(shaftDepth, H - shaftOpenH, shaftW + 0.28, { at: [sx + shaftDepth / 2, shaftOpenH, sz], color: PALETTE.plasterAged, surface: 'plaster', ao: 0.22 })
      // Тъмен гръб вътре в шахтата
      b.box(0.08, shaftOpenH, shaftW, { at: [hw - wallT - 0.04, 0, sz], color: PALETTE.charcoal, surface: 'concrete', ao: 0.35 })
      // Метална рамка на отвора
      b.box(0.07, shaftOpenH + 0.06, 0.08, { at: [sx, 0, sz - shaftW / 2], color: PALETTE.metalDark, surface: 'metal', ao: 0.12 })
      b.box(0.07, shaftOpenH + 0.06, 0.08, { at: [sx, 0, sz + shaftW / 2], color: PALETTE.metalDark, surface: 'metal', ao: 0.12 })
      b.box(0.07, 0.08, shaftW + 0.16, { at: [sx, shaftOpenH, sz], color: PALETTE.metalDark, surface: 'metal', ao: 0.1 })
      // Отворена метална вратичка, прибрана вдясно навън към +Z (отворът остава НАПЪЛНО ВИДИМ!)
      b.group([sx - 0.02, 0.04, sz + shaftW / 2 + 0.04], [0, Math.PI * 0.1, 0], () => {
        b.box(0.045, shaftOpenH - 0.08, 0.92, { at: [0, 0, 0.46], color: PALETTE.metalMid, surface: 'metal', ao: 0.16 })
        b.box(0.06, 0.14, 0.04, { at: [-0.02, 0.85, 0.8], color: PALETTE.black, surface: 'matte', ao: 0 })
      })
      // Вертикални тръби вътре в шахтата
      b.cylinder(0.11, 0.11, H, { at: [sx + 0.65, 0, sz - 0.35], segments: compact ? 12 : 16, color: PALETTE.graphite, surface: 'metal', ao: 0.2 })
      b.cylinder(0.055, 0.055, H, { at: [sx + 0.48, 0, sz + 0.05], segments: 10, color: PALETTE.copper, surface: 'metal', ao: 0.16 })
      b.cylinder(0.045, 0.045, H, { at: [sx + 0.56, 0, sz + 0.34], segments: 10, color: PALETTE.metalMid, surface: 'metal', ao: 0.16 })
      // Червен кран/вентил на тръбата
      b.cylinder(0.085, 0.085, 0.028, { at: [sx + 0.39, 1.05, sz + 0.05], rot: [0, 0, Math.PI / 2], segments: 12, color: PALETTE.red, surface: 'metal', ao: 0 })
      // Влага (тъмно влажно петно около пода и основата) + фини пукнатини по мазилката
      b.sphere(0.62, {
        at: [sx - 0.22, 0.008, sz + 0.08],
        scale: [1.0, 0.03, 1.35],
        segments: 12,
        color: '#6b655e',
        surface: 'gloss',
        ao: 0,
      })
      b.box(0.02, 0.72, 0.68, { at: [sx - 0.008, 0.0, sz - 0.92], color: '#8e867c', surface: 'plaster', ao: 0.1 })
      // Фини пукнатини ПЛЪТНО по мазилката (не стърчат като пръчки!)
      b.box(0.008, 0.48, 0.014, { at: [sx - 0.006, 1.82, sz - 0.36], rot: [0.34, 0, 0], color: '#564f48', surface: 'matte', ao: 0 })
      b.box(0.008, 0.32, 0.012, { at: [sx - 0.006, 2.2, sz - 0.2], rot: [-0.24, 0, 0], color: '#564f48', surface: 'matte', ao: 0 })
      b.box(0.008, 0.28, 0.012, { at: [sx - 0.006, 0.56, sz - 0.74], rot: [0.22, 0, 0], color: '#564f48', surface: 'matte', ao: 0 })

      // Стълбище отдясно зад шахтата (z = 0.85..3.05, x = 2.65..4.74 — далеч от коридора |x| < 1.5!)
      const stepCount = 9
      for (let i = 0; i < stepCount; i += 1) {
        const sy = i * 0.22
        const stz = 3.05 - i * 0.25
        b.box(2.05, 0.22, 0.28, {
          at: [3.68, sy, stz],
          color: i % 2 ? PALETTE.concrete : PALETTE.concreteLight,
          surface: 'concrete',
          ao: 0.2,
        })
      }
      // Метален парапет на стълбището
      b.tube(
        [
          [2.68, 0.92, 3.05],
          [2.68, 0.92 + stepCount * 0.22, 0.88],
        ],
        0.028,
        { color: PALETTE.black, surface: 'metal', radial: 6, ao: 0.08 },
      )
      for (let i = 0; i < stepCount; i += 2) {
        b.box(0.032, 0.92, 0.032, { at: [2.68, i * 0.22, 3.05 - i * 0.25], color: PALETTE.metalDark, surface: 'metal', ao: 0.1 })
      }

      // --- 7. КУХНЯ (z < 0.6) ---
      // Лампа над масата (ТОЧНО на LAMPS.block[1] = [-2.3, 1.95, -4])
      addPendantLamp(b, LAMPS.block[1], H, { shadeRadius: 0.24, shadeColor: PALETTE.terracotta, glowColor: PALETTE.glowWarm, compact })

      // Долен ред шкафове по дясната стена: предният ръб на плота е ТОЧНО на x = 3.55, височина = 0.92!
      const cabStartZ = -0.35
      const cabEndZ = -5.65
      const cabLen = cabStartZ - cabEndZ // 5.3 м
      const cabMidZ = (cabStartZ + cabEndZ) / 2 // -3.0
      const cabFrontX = SPOTS.kitchenCounter[0] // 3.55
      const cabBackX = hw - wallT // 4.74
      const cabW = cabBackX - cabFrontX
      // Цокъл (вдлъбнат)
      b.box(cabW - 0.12, 0.12, cabLen, { at: [cabFrontX + cabW / 2 + 0.04, 0, cabMidZ], color: PALETTE.charcoal, surface: 'matte', ao: 0.24 })
      // Корпус на долните шкафове (гладък матов цвят без райета)
      b.box(cabW, 0.75, cabLen, { at: [cabFrontX + cabW / 2, 0.12, cabMidZ], color: PALETTE.linenWarm, surface: 'matte', ao: 0.2 })
      // Плот (горната повърхност е ТОЧНО y = 0.92, предният ръб ТОЧНО x = 3.55!)
      b.box(cabW + 0.02, 0.05, cabLen + 0.04, {
        at: [cabFrontX + cabW / 2 - 0.01, 0.87, cabMidZ],
        color: PALETTE.woodWarm,
        surface: 'wood',
        round: compact ? 0 : 0.01,
        tile: 1.2,
        ao: 0.14,
      })
      // Фаянсов гръб между плота и горните шкафове
      b.box(0.03, 0.74, cabLen, { at: [cabBackX - 0.02, 0.92, cabMidZ], color: PALETTE.linen, surface: 'gloss', ao: 0.08 })
      // Вратички и дръжки на долния ред
      const doorCount = 7
      const dStep = cabLen / doorCount
      for (let i = 0; i < doorCount; i += 1) {
        const dz = cabEndZ + dStep * (i + 0.5)
        b.box(0.028, 0.68, dStep - 0.045, {
          at: [cabFrontX - 0.004, 0.15, dz],
          color: PALETTE.plasterCream,
          surface: 'matte',
          ao: 0.1,
        })
        b.box(0.024, 0.022, 0.14, {
          at: [cabFrontX - 0.03, 0.74, dz],
          color: PALETTE.metalDark,
          surface: 'metal',
          ao: 0.05,
        })
      }

      // Горни шкафове (y = 1.62..2.42)
      const upDepth = 0.42
      b.box(upDepth, 0.8, cabLen, { at: [cabBackX - upDepth / 2, 1.62, cabMidZ], color: PALETTE.linenWarm, surface: 'matte', ao: 0.16 })
      for (let i = 0; i < doorCount; i += 1) {
        const dz = cabEndZ + dStep * (i + 0.5)
        b.box(0.028, 0.74, dStep - 0.045, {
          at: [cabBackX - upDepth - 0.008, 1.65, dz],
          color: PALETTE.plasterCream,
          surface: 'matte',
          ao: 0.08,
        })
        b.box(0.022, 0.11, 0.02, {
          at: [cabBackX - upDepth - 0.032, 1.72, dz - 0.22],
          color: PALETTE.metalDark,
          surface: 'metal',
          ao: 0.04,
        })
      }

      // Мивка и смесител (z = -1.6) — матирано сиво метално корито вместо черно петно
      b.box(0.56, 0.03, 0.78, { at: [cabFrontX + 0.42, 0.905, -1.6], color: PALETTE.metalLight, surface: 'metal', ao: 0.1 })
      b.box(0.42, 0.034, 0.62, { at: [cabFrontX + 0.42, 0.908, -1.6], color: '#5c5853', surface: 'metal', ao: 0.08 })
      b.tube(
        [
          [cabFrontX + 0.68, 0.92, -1.6],
          [cabFrontX + 0.68, 1.18, -1.6],
          [cabFrontX + 0.52, 1.24, -1.6],
          [cabFrontX + 0.46, 1.12, -1.6],
        ],
        0.018,
        { color: PALETTE.metalLight, surface: 'metal', radial: 8, ao: 0.05 },
      )

      // Печка (z = -4.3) + аспиратор
      b.box(0.68, 0.025, 0.78, { at: [cabFrontX + 0.4, 0.915, -4.3], color: PALETTE.black, surface: 'gloss', ao: 0.08 })
      for (const bx of [-0.15, 0.15]) {
        for (const bz of [-0.18, 0.18]) {
          b.cylinder(0.09, 0.09, 0.015, { at: [cabFrontX + 0.4 + bx, 0.922, -4.3 + bz], segments: 12, color: PALETTE.charcoal, surface: 'metal', ao: 0 })
        }
      }
      // Стъклена врата на фурната
      b.box(0.04, 0.48, 0.68, { at: [cabFrontX - 0.015, 0.22, -4.3], color: PALETTE.black, surface: 'gloss', ao: 0.08 })
      // Аспиратор
      b.box(0.56, 0.2, 0.88, { at: [cabBackX - 0.28, 1.56, -4.3], color: PALETTE.metalLight, surface: 'metal', ao: 0.14 })
      b.box(0.28, 0.72, 0.34, { at: [cabBackX - 0.14, 1.76, -4.3], color: PALETTE.metalMid, surface: 'metal', ao: 0.12 })

      // Хладилник до края на кухнята (z = -6.4)
      b.box(0.76, 1.92, 0.82, { at: [cabBackX - 0.42, 0, -6.42], color: PALETTE.lightWarm, surface: 'gloss', round: compact ? 0 : 0.04, ao: 0.22 })
      b.box(0.03, 0.016, 0.76, { at: [cabBackX - 0.8, 1.24, -6.42], color: PALETTE.metalDark, surface: 'metal', ao: 0 })
      b.box(0.035, 0.32, 0.035, { at: [cabBackX - 0.82, 1.38, -6.12], color: PALETTE.metalMid, surface: 'metal', ao: 0.05 })
      b.box(0.035, 0.32, 0.035, { at: [cabBackX - 0.82, 0.84, -6.12], color: PALETTE.metalMid, surface: 'metal', ao: 0.05 })

      // ПРЕДМЕТИ НА ПЛОТА ДО SPOTS.kitchenCounter = [3.55, 0.92, -3]
      // Дъска за рязане + хляб
      b.box(0.32, 0.026, 0.46, { at: [cabFrontX + 0.32, 0.92, -2.72], rot: [0, 0.08, 0], color: PALETTE.woodPine, surface: 'wood', round: compact ? 0 : 0.008, ao: 0.1 })
      b.sphere(0.11, {
        at: [cabFrontX + 0.32, 0.99, -2.7],
        scale: [0.95, 0.65, 1.5],
        segments: compact ? 10 : 14,
        color: '#b97b42',
        surface: 'matte',
        ao: 0.16,
      })
      // 2 отрязани филии
      b.box(0.17, 0.11, 0.028, { at: [cabFrontX + 0.32, 0.946, -2.9], rot: [0.22, 0.1, 0], color: '#dfc092', surface: 'matte', ao: 0.08 })
      b.box(0.17, 0.11, 0.028, { at: [cabFrontX + 0.3, 0.946, -2.95], rot: [0.35, -0.05, 0], color: '#dfc092', surface: 'matte', ao: 0.08 })
      // Буркан мед (топъл кехлибар + червено капаче #c80f0f)
      b.cylinder(0.068, 0.072, 0.16, { at: [cabFrontX + 0.54, 0.92, -3.28], segments: compact ? 10 : 16, color: '#d9932c', surface: 'gloss', ao: 0.12 })
      b.cylinder(0.06, 0.06, 0.032, { at: [cabFrontX + 0.54, 1.08, -3.28], segments: 12, color: PALETTE.red, surface: 'metal', ao: 0.05 })
      // Трохи около дъската и ръба на плота
      const crumbs = compact ? 6 : 16
      for (let i = 0; i < crumbs; i += 1) {
        b.sphere(0.008 + rand() * 0.01, {
          at: [cabFrontX + 0.08 + rand() * 0.45, 0.926, -2.55 - rand() * 0.65],
          segments: 6,
          color: '#c9a063',
          surface: 'matte',
          ao: 0,
        })
      }
      // Малка пукнатина ПЛЪТНО в перваза/цокъла до пода (не стърчи напред!)
      b.box(0.015, 0.095, 0.026, { at: [cabFrontX + 0.12, 0.01, -2.95], rot: [0.18, 0, 0], color: '#3b3530', surface: 'matte', ao: 0 })
      b.box(0.012, 0.016, 0.08, { at: [cabFrontX + 0.12, 0.004, -2.94], rot: [0.06, 0, 0], color: '#3b3530', surface: 'matte', ao: 0 })

      // Допълнителен съд/кана до мивката (само десктоп)
      if (!compact) {
        b.cylinder(0.065, 0.085, 0.2, { at: [cabFrontX + 0.48, 0.92, -0.95], segments: 14, color: PALETTE.red, surface: 'gloss', ao: 0.12 })
        b.cylinder(0.045, 0.045, 0.09, { at: [cabFrontX + 0.34, 0.92, -1.12], segments: 10, color: PALETTE.linen, surface: 'gloss', ao: 0.08 })
      }

      // --- Маса със столове вляво (x = -2.3, z = -4.0, под LAMPS.block[1]!) ---
      // Дясното ребро на масата е -2.3 + 0.55 = -1.75 → далеч от коридора |x| < 1.5!
      b.group([-2.3, 0, -4.0], [0, 0.02, 0], () => {
        const tw = 1.08
        const td = 1.65
        const th = 0.76
        b.box(tw, 0.055, td, { at: [0, th - 0.055, 0], color: PALETTE.woodWarm, surface: 'wood', round: compact ? 0 : 0.018, ao: 0.14 })
        for (const sx of [-tw / 2 + 0.09, tw / 2 - 0.09]) {
          for (const sz of [-td / 2 + 0.09, td / 2 - 0.09]) {
            b.box(0.065, th - 0.055, 0.065, { at: [sx, 0, sz], color: PALETTE.woodDark, surface: 'wood', ao: 0.22 })
          }
        }
        // Купа с плодове/акцент върху масата
        b.lathe(
          [
            [0, 0],
            [0.09, 0],
            [0.16, 0.075],
            [0.15, 0.08],
            [0.085, 0.018],
            [0, 0.018],
          ],
          { at: [0.05, th, -0.05], segments: compact ? 12 : 18, color: PALETTE.linen, surface: 'gloss', ao: 0.12 },
        )
        b.sphere(0.042, { at: [0.02, th + 0.055, -0.03], segments: 8, color: PALETTE.red, surface: 'gloss', ao: 0.08 })
        b.sphere(0.04, { at: [0.09, th + 0.052, -0.07], segments: 8, color: PALETTE.terracotta, surface: 'gloss', ao: 0.08 })
        // Столове отляво, отпред и отзад (НИТО ЕДИН към коридора +X!)
        addChair(b, [-0.62, 0, -0.35], Math.PI / 2 - 0.08, compact)
        addChair(b, [-0.62, 0, 0.35], Math.PI / 2 + 0.06, compact)
        addChair(b, [0.0, 0, -0.96], 0.05, compact)
        addChair(b, [0.0, 0, 0.96], Math.PI - 0.06, compact)
      })

      // Прозорец в кухнята на лявата стена (свети топло и отвътре, и отвън!)
      addFramedWindow(b, {
        at: [-hw + wallT / 2, 1.08, -4.0],
        rotY: Math.PI / 2,
        w: 1.65,
        h: 1.38,
        frameDepth: wallT + 0.18,
        frameColor: PALETTE.lightWarm,
        sillColor: PALETTE.plasterCream,
        glow: true,
        glowColor: PALETTE.glowWindow,
        compact,
      })
    })
  }, [compact])

  useEffect(() => () => disposeParts(parts), [parts])

  return <Parts parts={parts} castShadow={!compact} receiveShadow={!compact} />
}
