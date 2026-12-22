import { useEffect, useMemo } from 'react'

import { buildParts, seededRandom, type SceneBuilder, type Vec3 } from '../kit/builder'
import { Parts } from '../kit/Parts'
import { BLOCK, LAMPS, SPOTS } from '../missionLayout'
import { addFramedWindow, addPendantLamp, cylZ, disposeParts, PALETTE } from '../props/kitHelpers'

/** Кухненски стол с профилирани крака и леко наклонена облегалка. */
function addChair(b: SceneBuilder, at: Vec3, rotY: number, compact: boolean) {
  b.group(at, [0, rotY, 0], () => {
    for (const sx of [-0.19, 0.19]) {
      for (const sz of [-0.19, 0.19]) {
        const h = sz < 0 ? 0.88 : 0.45
        b.cylinder(0.017, 0.022, h, { at: [sx, 0, sz], segments: 8, color: PALETTE.woodDark, surface: 'wood', ao: 0.18 })
      }
    }
    // Седалка с мек ръб
    b.box(0.45, 0.045, 0.45, { at: [0, 0.44, 0], color: PALETTE.woodWarm, surface: 'wood', round: compact ? 0 : 0.015, ao: 0.14 })
    b.box(0.39, 0.025, 0.39, { at: [0, 0.482, 0], color: PALETTE.homeRugCenter, surface: 'matte', round: compact ? 0 : 0.01, ao: 0.06 })
    // Облегалка
    b.box(0.43, 0.12, 0.032, { at: [0, 0.72, -0.19], color: PALETTE.woodWarm, surface: 'wood', round: compact ? 0 : 0.01, ao: 0.1 })
    if (!compact) {
      b.box(0.41, 0.075, 0.028, { at: [0, 0.58, -0.19], color: PALETTE.woodWarm, surface: 'wood', ao: 0.08 })
    }
  })
}

/** Малка саксия с подправки (за кухненския плот/перваз). */
function addHerbPot(b: SceneBuilder, at: Vec3, compact: boolean) {
  b.group(at, [0, 0, 0], () => {
    b.lathe(
      [
        [0, 0],
        [0.055, 0],
        [0.078, 0.11],
        [0.082, 0.125],
        [0.07, 0.125],
        [0.066, 0.1],
        [0, 0.1],
      ],
      { segments: compact ? 10 : 14, color: PALETTE.terracotta, surface: 'matte', ao: 0.18 },
    )
    const leaves = compact ? 5 : 8
    for (let i = 0; i < leaves; i += 1) {
      const ang = (i / leaves) * Math.PI * 2
      b.group([Math.cos(ang) * 0.024, 0.115, Math.sin(ang) * 0.024], [0, -ang, 0.35 + (i % 2) * 0.2], () => {
        b.sphere(0.035, {
          at: [0, 0.055, 0],
          scale: [0.45, 2.2, 0.9],
          segments: 6,
          color: i % 2 === 0 ? PALETTE.leafBright : PALETTE.sageMuted,
          surface: 'leaf',
          ao: 0.1,
        })
      })
    }
  })
}

/** Българско входно кошче до пощенските кутии. */
function addTrashBin(b: SceneBuilder, at: Vec3, compact: boolean) {
  b.group(at, [0, 0, 0], () => {
    b.lathe(
      [
        [0, 0],
        [0.14, 0],
        [0.175, 0.42],
        [0.185, 0.44],
        [0.165, 0.44],
        [0.13, 0.02],
        [0, 0.02],
      ],
      { segments: compact ? 10 : 16, color: PALETTE.metalMid, surface: 'metal', ao: 0.22 },
    )
    b.cylinder(0.185, 0.185, 0.03, { at: [0, 0.44, 0], segments: compact ? 10 : 16, color: PALETTE.blockMailboxBlue, surface: 'metal', ao: 0.08 })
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
      b.box(W + 0.5, 0.08, D + 0.5, { at: [0, -0.08, 0], color: PALETTE.concreteDark, surface: 'concrete', tile: 2.0, ao: 0.08 })

      // Под на входа (z > innerWallZ): светло терацо с рамка
      const entD = hd - innerWallZ
      const entMidZ = (hd + innerWallZ) / 2
      b.plane(W - 0.1, entD, {
        rot: [-Math.PI / 2, 0, 0],
        at: [0, 0.006, entMidZ],
        color: PALETTE.blockTerrazzo,
        surface: 'concrete',
        tile: 1.4,
        ao: 0,
      })
      // Декоративен бордюр на входа
      if (!compact) {
        for (const sx of [-1, 1]) {
          b.box(0.22, 0.004, entD - 0.2, { at: [sx * 4.45, 0.007, entMidZ], color: PALETTE.blockTerrazzoBorder, surface: 'concrete', ao: 0 })
        }
        b.box(W - 0.6, 0.004, 0.22, { at: [0, 0.007, innerWallZ + 0.28], color: PALETTE.blockTerrazzoBorder, surface: 'concrete', ao: 0 })
      }
      // Изтривалка точно вътре зад входната врата (извън SPOTS, равна!)
      b.box(1.5, 0.014, 0.72, { at: [0, 0.004, hd - 0.72], color: PALETTE.woodDark, surface: 'matte', ao: 0.08 })
      b.box(1.38, 0.018, 0.6, { at: [0, 0.004, hd - 0.72], color: PALETTE.blockDadoGreen, surface: 'matte', ao: 0 })

      // Под на кухнята (z < innerWallZ): светли теракотени плочки (`tile`) — спокойни за пътеката на мравките!
      const kitD = innerWallZ + hd
      const kitMidZ = (innerWallZ - hd) / 2
      b.plane(W - 0.1, kitD, {
        rot: [-Math.PI / 2, 0, 0],
        at: [0, 0.006, kitMidZ],
        color: PALETTE.kitchenFloorLight,
        surface: 'tile',
        tile: 1.3,
        ao: 0,
      })
      // Подчертан светъл цокъл/перваз по стените в кухнята (без шарка пред шкафовете при x = 3.55, z = -3..-5.1)
      b.box(0.05, 0.11, kitD, { at: [-hw + wallT + 0.02, 0, kitMidZ], color: PALETTE.homeWalnut, surface: 'wood', ao: 0.14 })
      b.box(0.05, 0.11, kitD, { at: [hw - wallT - 0.02, 0, kitMidZ], color: PALETTE.homeWalnut, surface: 'wood', ao: 0.14 })

      // Таван на приземния етаж (y = 3.0)
      b.box(W, 0.24, D, { at: [0, H, 0], color: '#e6eaed', surface: 'plaster', tile: 2.2, ao: 0.06 })

      // --- 2. СТРАНИЧНИ СТЕНИ (вход: мътнозелен цокъл до 1.4 м + светлосиво; кухня: синьо-сиво!) ---
      for (const side of [-1, 1]) {
        const innerFaceX = side * (hw - wallT - 0.015)
        // Основна стена във входа (светлосиво горе)
        b.box(wallT, H, entD, {
          at: [side * (hw - wallT / 2), 0, entMidZ],
          color: PALETTE.blockWallGrey,
          surface: 'plaster',
          tile: 1.8,
          ao: 0.16,
        })
        // Мътнозелен боядисан цокъл (dado) до 1.4 м!
        b.box(0.032, 1.4, entD, {
          at: [innerFaceX, 0, entMidZ],
          color: PALETTE.blockDadoGreen,
          surface: 'plaster',
          tile: 1.6,
          ao: 0.2,
        })
        // Тъмнозелена/графитна лайсна над цокъла
        b.box(0.044, 0.055, entD, {
          at: [side * (hw - wallT - 0.02), 1.4, entMidZ],
          color: '#3f5444',
          surface: 'wood',
          ao: 0.05,
        })
        // Перваз до пода във входа
        b.box(0.045, 0.1, entD, {
          at: [side * (hw - wallT - 0.02), 0, entMidZ],
          color: PALETTE.concreteDark,
          surface: 'concrete',
          ao: 0.14,
        })

        // Основна стена в кухнята (синьо-сива — силен контраст за белия техник!)
        b.box(wallT, H, kitD, {
          at: [side * (hw - wallT / 2), 0, kitMidZ],
          color: PALETTE.kitchenWallBlueGrey,
          surface: 'plaster',
          tile: 1.8,
          ao: 0.16,
        })
      }

      // --- 3. ПРЕДНА (+Z) И ЗАДНА (−Z) СТЕНА НА ПРИЗЕМНИЯ ЕТАЖ ---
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
          color: isFront ? PALETTE.plasterPanel : PALETTE.kitchenWallBlueGrey,
          surface: 'plaster',
          tile: 1.8,
          ao: 0.18,
        })
        // Цокъл отвътре (зелен отпред във входа)
        if (isFront) {
          for (const sx of [-1, 1]) {
            const segW = hw - openW / 2 - wallT
            b.box(segW, 1.4, 0.03, {
              at: [sx * (openW / 2 + segW / 2), 0, z - wallT / 2 - 0.015],
              color: PALETTE.blockDadoGreen,
              surface: 'plaster',
              ao: 0.18,
            })
            b.box(segW, 0.05, 0.04, {
              at: [sx * (openW / 2 + segW / 2), 1.4, z - wallT / 2 - 0.018],
              color: '#3f5444',
              surface: 'wood',
              ao: 0.04,
            })
          }
        }
        // Каса/рамка на входа
        b.box(0.14, openH + 0.1, wallT + 0.12, { at: [-openW / 2 - 0.06, 0, z], color: PALETTE.charcoal, surface: 'metal', ao: 0.16 })
        b.box(0.14, openH + 0.1, wallT + 0.12, { at: [openW / 2 + 0.06, 0, z], color: PALETTE.charcoal, surface: 'metal', ao: 0.16 })
        b.box(openW + 0.28, 0.14, wallT + 0.14, { at: [0, openH, z], color: PALETTE.charcoal, surface: 'metal', ao: 0.12 })

        // Отворени крила, прибрани широко НАВЪН (без прозиране през стената!)
        const leafW = openW / 2 - 0.04
        for (const sx of [-1, 1]) {
          b.group([sx * (openW / 2 + 0.02), 0.02, z + outwardSign * (wallT / 2 + 0.09)], [0, -sx * outwardSign * 0.22, 0], () => {
            b.box(leafW, openH - 0.06, 0.065, {
              at: [sx * (leafW / 2), 0, 0],
              color: isFront ? PALETTE.blockMailboxBlue : PALETTE.homeWalnut,
              surface: isFront ? 'metal' : 'wood',
              ao: 0.18,
            })
            b.box(leafW - 0.26, openH * 0.45, 0.075, {
              at: [sx * (leafW / 2), openH * 0.42, 0],
              color: PALETTE.slateMuted,
              surface: 'gloss',
              ao: 0,
            })
            b.box(0.04, 0.28, 0.09, {
              at: [sx * (leafW - 0.16), 1.05, outwardSign * 0.03],
              color: PALETTE.metalLight,
              surface: 'metal',
              ao: 0,
            })
          })
        }
      }

      makeDoorWall(hd - wallT / 2, door.w, door.h, 1, true)
      makeDoorWall(-hd + wallT / 2, exit.w, exit.h, -1, false)

      // Козирка над главния вход (+Z) + звънчево табло отвън
      b.box(4.2, 0.22, 1.55, { at: [0, 3.02, hd + 0.72], color: PALETTE.concreteLight, surface: 'concrete', round: compact ? 0 : 0.02, ao: 0.18 })
      b.box(4.26, 0.08, 0.14, { at: [0, 3.16, hd + 1.46], color: PALETTE.red, surface: 'matte', ao: 0.06 })
      for (const sx of [-1.75, 1.75]) {
        b.box(0.14, 3.02, 0.14, { at: [sx, 0, hd + 1.32], color: PALETTE.metalDark, surface: 'metal', ao: 0.2 })
      }
      b.box(4.4, 0.06, 1.25, { at: [0, -0.04, hd + 0.65], color: PALETTE.concrete, surface: 'concrete', ao: 0.16 })
      // Звънчево табло до входната врата (отвън, без текст)
      b.box(0.24, 0.42, 0.04, { at: [-1.62, 1.32, hd + 0.02], color: PALETTE.metalLight, surface: 'metal', ao: 0.1 })
      if (!compact) {
        for (let r = 0; r < 5; r += 1) {
          for (const c of [-0.055, 0.055]) {
            b.box(0.036, 0.03, 0.05, { at: [-1.62 + c, 1.38 + r * 0.064, hd + 0.026], color: PALETTE.charcoal, surface: 'metal', ao: 0 })
          }
        }
      }

      // --- 4. ПАНЕЛНА ФАСАДА НА 5 ЕТАЖА (y = 3.24..15.6) с дневни прозорци ---
      const upperH = FH - (H + 0.24)
      b.box(W, upperH, D, { at: [0, H + 0.24, 0], color: PALETTE.plasterPanel, surface: 'plaster', tile: 2.5, ao: 0.12 })
      b.box(W + 0.3, 0.55, D + 0.3, { at: [0, FH, 0], color: PALETTE.concrete, surface: 'concrete', ao: 0.14 })
      b.box(W + 0.38, 0.1, D + 0.38, { at: [0, FH + 0.55, 0], color: PALETTE.metalDark, surface: 'metal', ao: 0.08 })
      b.box(3.4, 2.1, 3.8, { at: [-1.4, FH + 0.55, 0.5], color: PALETTE.plasterPanelDark, surface: 'plaster', ao: 0.14 })

      for (const face of [1, -1]) {
        const fz = face * hd
        for (let floor = 1; floor <= 4; floor += 1) {
          const fy = floor * H + 0.24
          b.box(W + 0.06, 0.08, 0.08, { at: [0, fy, fz], color: PALETTE.plasterPanelDark, surface: 'concrete', ao: 0.08 })
          for (const bx of [-2.85, 2.85]) {
            const hasSkyView = rand() > 0.32
            b.box(3.0, 0.18, 1.15, { at: [bx, fy, fz + face * 0.56], color: PALETTE.concreteLight, surface: 'concrete', ao: 0.16 })
            b.box(3.0, 0.96, 0.1, {
              at: [bx, fy + 0.18, fz + face * 1.09],
              color: floor % 2 === 0 ? PALETTE.blockDadoGreen : PALETTE.terracotta,
              surface: 'plaster',
              ao: 0.12,
            })
            b.box(3.04, 0.06, 0.14, { at: [bx, fy + 1.14, fz + face * 1.09], color: PALETTE.metalDark, surface: 'metal', ao: 0.06 })
            if (!compact) {
              for (const sx of [-1.46, 1.46]) {
                b.box(0.08, 0.96, 1.1, {
                  at: [bx + sx, fy + 0.18, fz + face * 0.54],
                  color: PALETTE.plasterPanelDark,
                  surface: 'concrete',
                  ao: 0.1,
                })
              }
            }
            addFramedWindow(b, {
              at: [bx, fy + 0.72, fz + face * 0.04],
              rotY: face === 1 ? 0 : Math.PI,
              w: 1.75,
              h: 1.45,
              frameDepth: 0.12,
              frameColor: PALETTE.lightWarm,
              sillColor: PALETTE.concrete,
              glow: hasSkyView,
              view: hasSkyView ? (floor % 2 === 0 ? 'trees' : 'block') : 'dark',
              mullions: !compact,
              sill: false,
              compact,
            })
          }
          addFramedWindow(b, {
            at: [0, fy + 0.65, fz + face * 0.04],
            rotY: face === 1 ? 0 : Math.PI,
            w: 1.3,
            h: 1.8,
            frameDepth: 0.12,
            frameColor: PALETTE.charcoal,
            sillColor: PALETTE.concrete,
            glow: true,
            view: 'block',
            mullions: false,
            sill: true,
            compact,
          })
        }
        if (!compact) {
          for (const fx of [-3.3, 0, 3.3]) {
            b.box(0.06, upperH, 0.05, { at: [fx, H + 0.24, fz + face * 0.01], color: PALETTE.plasterPanelDark, surface: 'concrete', ao: 0.05 })
          }
        }
      }

      if (!compact) {
        for (const side of [-1, 1]) {
          for (let floor = 1; floor <= 4; floor += 1) {
            const fy = floor * H + 0.24
            for (const wz of [-4.5, 4.5]) {
              addFramedWindow(b, {
                at: [side * (hw + 0.03), fy + 0.9, wz],
                rotY: side === 1 ? Math.PI / 2 : -Math.PI / 2,
                w: 1.4,
                h: 1.35,
                frameDepth: 0.12,
                frameColor: PALETTE.lightWarm,
                sillColor: PALETTE.concrete,
                glow: rand() > 0.4,
                view: 'block',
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
        color: PALETTE.blockWallGrey,
        surface: 'plaster',
        tile: 1.8,
        ao: 0.18,
      })
      // Мътнозелен цокъл по вътрешната стена откъм входа (+Z) и синьо-сив панел откъм кухнята (−Z)
      for (const sx of [-1, 1]) {
        const segW = hw - wallT - innerDoor.w / 2
        b.box(segW, 1.4, 0.025, {
          at: [sx * (innerDoor.w / 2 + segW / 2), 0, innerWallZ + 0.115],
          color: PALETTE.blockDadoGreen,
          surface: 'plaster',
          ao: 0.16,
        })
        b.box(segW, H, 0.025, {
          at: [sx * (innerDoor.w / 2 + segW / 2), 0, innerWallZ - 0.115],
          color: PALETTE.kitchenWallBlueGrey,
          surface: 'plaster',
          ao: 0.14,
        })
      }
      b.box(0.11, innerDoor.h + 0.06, 0.28, { at: [-innerDoor.w / 2 - 0.04, 0, innerWallZ], color: PALETTE.homeWalnut, surface: 'wood', ao: 0.15 })
      b.box(0.11, innerDoor.h + 0.06, 0.28, { at: [innerDoor.w / 2 + 0.04, 0, innerWallZ], color: PALETTE.homeWalnut, surface: 'wood', ao: 0.15 })
      b.box(innerDoor.w + 0.2, 0.11, 0.28, { at: [0, innerDoor.h, innerWallZ], color: PALETTE.homeWalnut, surface: 'wood', ao: 0.12 })
      // Отворено крило, прибрано вляво навътре към кухнята
      b.group([-innerDoor.w / 2 - 0.04, 0.02, innerWallZ - 0.14], [0, Math.PI * 0.9, 0], () => {
        b.box(1.05, innerDoor.h - 0.06, 0.055, { at: [0.525, 0, 0], color: PALETTE.woodWarm, surface: 'wood', ao: 0.16 })
        b.box(0.03, 0.14, 0.12, { at: [0.92, 1.02, 0], color: PALETTE.metalDark, surface: 'metal', ao: 0 })
      })

      // --- 6. ВХОД / ОБЩИ ЧАСТИ (z > 0.6) ---
      // Плафон на тавана (ТОЧНО на LAMPS.block[0] = [0, 2.8, 4.8])
      const [lx0, ly0, lz0] = LAMPS.block[0]
      b.cylinder(0.24, 0.26, 0.075, { at: [lx0, H - 0.075, lz0], segments: 16, color: PALETTE.charcoal, surface: 'metal', ao: 0.08 })
      b.sphere(0.135, { at: [lx0, ly0 + 0.02, lz0], scale: [1.18, 0.44, 1.18], segments: 14, color: PALETTE.glowWarm, surface: 'glow', ao: 0 })

      // СИНИ пощенски кутии с точки (без текст) на лявата стена
      b.group([-hw + wallT + 0.09, 1.18, 5.45], [0, Math.PI / 2, 0], () => {
        b.box(1.56, 0.98, 0.18, { at: [0, 0, 0], color: PALETTE.blockMailboxBlue, surface: 'metal', round: compact ? 0 : 0.015, ao: 0.2 })
        for (let r = 0; r < 3; r += 1) {
          for (let c = 0; c < 4; c += 1) {
            const bx = -0.56 + c * 0.375
            const by = 0.08 + r * 0.295
            b.box(0.32, 0.25, 0.025, { at: [bx, by, 0.095], color: '#4c7fae', surface: 'metal', ao: 0.08 })
            b.box(0.22, 0.022, 0.032, { at: [bx, by + 0.17, 0.098], color: PALETTE.charcoal, surface: 'matte', ao: 0 })
            // Брой точки за „номер“ (без цифри/текст)
            const dots = compact ? 1 : ((r * 4 + c) % 3) + 1
            for (let di = 0; di < dots; di += 1) {
              b.sphere(0.011, {
                at: [bx - 0.1 + di * 0.03, by + 0.075, 0.112],
                segments: 6,
                color: PALETTE.lightWarm,
                surface: 'matte',
                ao: 0,
              })
            }
          }
        }
      })

      // Кошче до пощенските кутии (преден план отляво, далеч от коридора!)
      addTrashBin(b, [-4.32, 0, 6.2], compact)

      // Електромерно табло на лявата стена
      b.group([-hw + wallT + 0.12, 1.12, 3.05], [0, Math.PI / 2, 0], () => {
        b.box(0.88, 1.18, 0.22, { at: [0, 0, 0], color: PALETTE.metalMid, surface: 'metal', round: compact ? 0 : 0.015, ao: 0.2 })
        b.box(0.76, 1.06, 0.025, { at: [0, 0.06, 0.11], color: PALETTE.metalLight, surface: 'metal', ao: 0.06 })
        b.box(0.03, 0.16, 0.05, { at: [0.31, 0.52, 0.12], color: PALETTE.black, surface: 'matte', ao: 0 })
        // Малък червен знак без текст
        b.box(0.11, 0.08, 0.02, { at: [0, 0.85, 0.125], color: PALETTE.red, surface: 'gloss', ao: 0 })
      })
      for (const tz of [2.85, 3.0, 3.2]) {
        b.cylinder(0.022, 0.022, 0.7, { at: [-hw + wallT + 0.07, 2.3, tz], segments: 8, color: PALETTE.metalDark, surface: 'metal', ao: 0.08 })
      }

      // Тръби с топлоизолация по тавана и лявата стена (извън коридора |x| < 1.5!)
      const pipeYs = [2.66, 2.8]
      pipeYs.forEach((py, idx) => {
        cylZ(b, 0.052 - idx * 0.008, 0.052 - idx * 0.008, entD - 0.15, [-hw + wallT + 0.14 + idx * 0.16, py, entMidZ], {
          color: idx === 0 ? '#b7bcc0' : PALETTE.copper,
          surface: 'metal',
          segments: compact ? 8 : 12,
          ao: 0.1,
        })
      })
      if (!compact) {
        for (const cz of [2.0, 3.5, 5.0, 6.5]) {
          // Изолационни маншети и скоби
          cylZ(b, 0.06, 0.06, 0.06, [-hw + wallT + 0.14, 2.66, cz], { color: PALETTE.charcoal, surface: 'matte', segments: 10, ao: 0 })
          b.box(0.36, 0.04, 0.05, { at: [-hw + wallT + 0.22, 2.85, cz], color: PALETTE.black, surface: 'metal', ao: 0 })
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
      // ВАЖНО (Задание 7): СВЕТЛОСИВ гръб и стени вътре, БЕЗ червен кран по средата,
      // за да изпъкват тъмните хлебарки в равнината x ≈ 2.93, y 0.2–1.5, z 3.4–4.6!
      const [sx, , sz] = SPOTS.blockShaft
      const shaftDepth = hw - wallT - sx // 1.74 м
      const shaftW = 1.3
      const shaftOpenH = 1.7
      b.box(shaftDepth, H, 0.14, { at: [sx + shaftDepth / 2, 0, sz - shaftW / 2 - 0.07], color: PALETTE.blockShaftLight, surface: 'plaster', ao: 0.12 })
      b.box(shaftDepth, H, 0.14, { at: [sx + shaftDepth / 2, 0, sz + shaftW / 2 + 0.07], color: PALETTE.blockShaftLight, surface: 'plaster', ao: 0.12 })
      b.box(shaftDepth, H - shaftOpenH, shaftW + 0.28, { at: [sx + shaftDepth / 2, shaftOpenH, sz], color: PALETTE.blockWallGrey, surface: 'plaster', ao: 0.1 })
      // Светъл гръб вътре в шахтата!
      b.box(0.08, shaftOpenH, shaftW, { at: [hw - wallT - 0.04, 0, sz], color: PALETTE.blockShaftLight, surface: 'plaster', ao: 0.08 })
      // Метална рамка на отвора (тъмно сиво, не пречи на хлебарките)
      b.box(0.07, shaftOpenH + 0.06, 0.08, { at: [sx, 0, sz - shaftW / 2], color: PALETTE.metalDark, surface: 'metal', ao: 0.1 })
      b.box(0.07, shaftOpenH + 0.06, 0.08, { at: [sx, 0, sz + shaftW / 2], color: PALETTE.metalDark, surface: 'metal', ao: 0.1 })
      b.box(0.07, 0.08, shaftW + 0.16, { at: [sx, shaftOpenH, sz], color: PALETTE.metalDark, surface: 'metal', ao: 0.1 })
      // Отворена вратичка, прибрана надясно към +Z
      b.group([sx - 0.02, 0.04, sz + shaftW / 2 + 0.04], [0, Math.PI * 0.1, 0], () => {
        b.box(0.045, shaftOpenH - 0.08, 0.92, { at: [0, 0, 0.46], color: PALETTE.metalMid, surface: 'metal', ao: 0.14 })
        b.box(0.06, 0.14, 0.04, { at: [-0.02, 0.85, 0.8], color: PALETTE.black, surface: 'matte', ao: 0 })
      })
      // Вертикални тръби — дръпнати НАЗАД към гърба на шахтата, в светли/неутрални цветове
      b.cylinder(0.1, 0.1, H, { at: [sx + 1.32, 0, sz - 0.42], segments: compact ? 12 : 16, color: '#9ea5ab', surface: 'metal', ao: 0.12 })
      b.cylinder(0.055, 0.055, H, { at: [sx + 1.18, 0, sz + 0.42], segments: 10, color: PALETTE.copper, surface: 'metal', ao: 0.12 })
      // Изолирана тръба (сребристо-сива) + малък вентил високо встрани (извън зоната на хлебарките!)
      b.cylinder(0.048, 0.048, H, { at: [sx + 1.24, 0, sz + 0.16], segments: 10, color: '#b8c0c6', surface: 'metal', ao: 0.1 })
      b.cylinder(0.06, 0.06, 0.024, { at: [sx + 1.15, 1.54, sz + 0.42], rot: [0, 0, Math.PI / 2], segments: 10, color: PALETTE.metalMid, surface: 'metal', ao: 0 })
      // Плоско влажно петно пред основата
      b.sphere(0.6, {
        at: [sx - 0.22, 0.004, sz + 0.08],
        scale: [0.9, 0.008, 1.2],
        segments: compact ? 16 : 28,
        color: '#8e969c',
        surface: 'gloss',
        ao: 0,
      })
      // Фини, ненатрапчиви пукнатини плътно по мазилката над отвора
      b.box(0.004, 0.24, 0.011, { at: [sx - 0.003, 1.82, sz - 0.34], rot: [0.22, 0, 0], color: '#a8b0b6', surface: 'matte', ao: 0 })
      b.box(0.004, 0.16, 0.01, { at: [sx - 0.003, 2.02, sz - 0.27], rot: [-0.28, 0, 0], color: '#a8b0b6', surface: 'matte', ao: 0 })

      // Стълбище отдясно зад шахтата (z = 0.85..3.05, x = 2.65..4.74)
      const stepCount = 9
      for (let i = 0; i < stepCount; i += 1) {
        const sy = i * 0.22
        const stz = 3.05 - i * 0.25
        b.box(2.05, 0.22, 0.28, {
          at: [3.68, sy, stz],
          color: i % 2 ? PALETTE.blockTerrazzo : PALETTE.concreteLight,
          surface: 'concrete',
          ao: 0.16,
        })
      }
      b.tube(
        [
          [2.68, 0.92, 3.05],
          [2.68, 0.92 + stepCount * 0.22, 0.88],
        ],
        0.028,
        { color: PALETTE.homeWalnut, surface: 'wood', radial: 6, ao: 0.08 },
      )
      for (let i = 0; i < stepCount; i += 2) {
        b.box(0.032, 0.92, 0.032, { at: [2.68, i * 0.22, 3.05 - i * 0.25], color: PALETTE.metalDark, surface: 'metal', ao: 0.1 })
      }

      // --- 7. КУХНЯ (z < 0.6) ---
      // Лампа над масата (ТОЧНО на LAMPS.block[1] = [-2.3, 1.95, -4])
      addPendantLamp(b, LAMPS.block[1], H, { shadeRadius: 0.24, shadeColor: PALETTE.terracotta, glowColor: PALETTE.glowWarm, compact })

      // Долен ред шкафове в ГРАДИНСКО ЗЕЛЕНО, предният ръб ТОЧНО x = 3.55, височина y = 0.92!
      const cabStartZ = -0.35
      const cabEndZ = -5.65
      const cabLen = cabStartZ - cabEndZ // 5.3 м
      const cabMidZ = (cabStartZ + cabEndZ) / 2 // -3.0
      const cabFrontX = SPOTS.kitchenCounter[0] // 3.55
      const cabBackX = hw - wallT // 4.74
      const cabW = cabBackX - cabFrontX

      // Цокъл (вдлъбнат)
      b.box(cabW - 0.12, 0.12, cabLen, { at: [cabFrontX + cabW / 2 + 0.04, 0, cabMidZ], color: PALETTE.charcoal, surface: 'matte', ao: 0.22 })
      // Корпус на долните шкафове (градинско зелено!)
      b.box(cabW, 0.75, cabLen, { at: [cabFrontX + cabW / 2, 0.12, cabMidZ], color: PALETTE.kitchenCabinetShade, surface: 'matte', ao: 0.16 })
      // Бял плот (горната повърхност ТОЧНО y = 0.92, предният ръб ТОЧНО x = 3.55!)
      b.box(cabW + 0.02, 0.05, cabLen + 0.04, {
        at: [cabFrontX + cabW / 2 - 0.01, 0.87, cabMidZ],
        color: PALETTE.kitchenCounterWhite,
        surface: 'matte',
        round: compact ? 0 : 0.01,
        ao: 0.1,
      })
      // Светъл гланциран фаянсов гръб (`tile`!)
      b.box(0.03, 0.74, cabLen, { at: [cabBackX - 0.02, 0.92, cabMidZ], color: PALETTE.kitchenBacksplash, surface: 'tile', tile: 0.65, ao: 0.06 })

      // Вратички на долния ред (градинско зелено), НО ПРИ z ∈ [-3.0, -3.7] СВЕТЛО БЯЛО ЧЕКМЕДЖЕ БЕЗ ДРЪЖКИ И ФУГИ (пътеката на мравките!)
      const doorSegments: Array<{ z0: number; z1: number; isAntLane: boolean; isOven?: boolean }> = [
        { z0: -5.65, z1: -4.75, isAntLane: false },
        { z0: -4.75, z1: -3.82, isAntLane: false, isOven: true },
        { z0: -3.82, z1: -2.92, isAntLane: true }, // <- 100% светло, гладко, БЕЗ дръжки и фуги!
        { z0: -2.92, z1: -2.02, isAntLane: false },
        { z0: -2.02, z1: -1.12, isAntLane: false },
        { z0: -1.12, z1: -0.35, isAntLane: false },
      ]
      for (const seg of doorSegments) {
        const dz = (seg.z0 + seg.z1) / 2
        const dw = seg.z1 - seg.z0 - (seg.isAntLane ? 0.01 : 0.04)
        if (seg.isAntLane) {
          b.box(0.03, 0.72, dw, { at: [cabFrontX - 0.004, 0.135, dz], color: '#f3f1ed', surface: 'matte', ao: 0.04 })
        } else if (seg.isOven) {
          b.box(0.035, 0.48, dw - 0.04, { at: [cabFrontX - 0.008, 0.2, dz], color: PALETTE.charcoal, surface: 'gloss', ao: 0.08 })
          b.box(0.035, 0.14, dw, { at: [cabFrontX - 0.004, 0.71, dz], color: PALETTE.metalMid, surface: 'metal', ao: 0.06 })
          // Кърпа, преметната през дръжката на фурната
          b.box(0.028, 0.28, 0.24, { at: [cabFrontX - 0.045, 0.4, dz + 0.1], color: PALETTE.terracotta, surface: 'matte', round: compact ? 0 : 0.008, ao: 0.1 })
        } else {
          b.box(0.03, 0.68, dw, { at: [cabFrontX - 0.004, 0.15, dz], color: PALETTE.kitchenCabinetGreen, surface: 'matte', round: compact ? 0 : 0.008, ao: 0.1 })
          b.box(0.026, 0.022, 0.14, { at: [cabFrontX - 0.03, 0.74, dz], color: PALETTE.brass, surface: 'metal', ao: 0.04 })
        }
      }

      // Горни шкафове (градинско зелено, y = 1.62..2.44)
      const upDepth = 0.42
      b.box(upDepth, 0.82, cabLen, { at: [cabBackX - upDepth / 2, 1.62, cabMidZ], color: PALETTE.kitchenCabinetShade, surface: 'matte', ao: 0.14 })
      const upDoors = 6
      const uStep = cabLen / upDoors
      for (let i = 0; i < upDoors; i += 1) {
        const dz = cabEndZ + uStep * (i + 0.5)
        b.box(0.028, 0.75, uStep - 0.045, {
          at: [cabBackX - upDepth - 0.008, 1.655, dz],
          color: PALETTE.kitchenCabinetGreen,
          surface: 'matte',
          round: compact ? 0 : 0.008,
          ao: 0.08,
        })
        b.box(0.024, 0.11, 0.02, { at: [cabBackX - upDepth - 0.032, 1.72, dz - 0.24], color: PALETTE.brass, surface: 'metal', ao: 0.04 })
      }

      // Контакт на фаянса (без текст)
      b.box(0.02, 0.085, 0.15, { at: [cabBackX - 0.04, 1.18, -2.15], color: PALETTE.lightWarm, surface: 'matte', ao: 0.04 })
      b.cylinder(0.022, 0.022, 0.026, { at: [cabBackX - 0.045, 1.222, -2.11], rot: [0, 0, Math.PI / 2], segments: 10, color: PALETTE.concrete, surface: 'matte', ao: 0 })
      b.cylinder(0.022, 0.022, 0.026, { at: [cabBackX - 0.045, 1.222, -2.19], rot: [0, 0, Math.PI / 2], segments: 10, color: PALETTE.concrete, surface: 'matte', ao: 0 })

      // Мивка и смесител (z = -1.6)
      b.box(0.56, 0.03, 0.78, { at: [cabFrontX + 0.42, 0.905, -1.6], color: PALETTE.metalLight, surface: 'metal', ao: 0.1 })
      b.box(0.42, 0.034, 0.62, { at: [cabFrontX + 0.42, 0.908, -1.6], color: '#5b6166', surface: 'metal', ao: 0.08 })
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

      // Готварски плот (z = -4.28) + аспиратор
      b.box(0.66, 0.025, 0.78, { at: [cabFrontX + 0.4, 0.915, -4.28], color: PALETTE.black, surface: 'gloss', ao: 0.08 })
      for (const bx of [-0.15, 0.15]) {
        for (const bz of [-0.18, 0.18]) {
          b.cylinder(0.085, 0.085, 0.014, { at: [cabFrontX + 0.4 + bx, 0.922, -4.28 + bz], segments: 12, color: PALETTE.charcoal, surface: 'metal', ao: 0 })
        }
      }
      b.box(0.56, 0.2, 0.88, { at: [cabBackX - 0.28, 1.56, -4.28], color: PALETTE.metalLight, surface: 'metal', ao: 0.14 })
      b.box(0.28, 0.72, 0.34, { at: [cabBackX - 0.14, 1.76, -4.28], color: PALETTE.metalMid, surface: 'metal', ao: 0.12 })

      // Хладилник в светло ретро-сиво/крем (отделен от белия техник чрез синьо-сивата стена!)
      b.box(0.76, 1.92, 0.82, { at: [cabBackX - 0.42, 0, -6.42], color: '#cfd6d9', surface: 'gloss', round: compact ? 0 : 0.045, ao: 0.2 })
      b.box(0.03, 0.016, 0.76, { at: [cabBackX - 0.8, 1.24, -6.42], color: PALETTE.metalDark, surface: 'metal', ao: 0 })
      b.box(0.035, 0.32, 0.035, { at: [cabBackX - 0.82, 1.38, -6.12], color: PALETTE.metalDark, surface: 'metal', ao: 0.05 })
      b.box(0.035, 0.32, 0.035, { at: [cabBackX - 0.82, 0.84, -6.12], color: PALETTE.metalDark, surface: 'metal', ao: 0.05 })

      // ПРЕДМЕТИ НА ПЛОТА ДО SPOTS.kitchenCounter = [3.55, 0.92, -3]
      // Дъска + хляб + буркан мед
      b.box(0.32, 0.026, 0.46, { at: [cabFrontX + 0.36, 0.92, -2.72], rot: [0, 0.08, 0], color: PALETTE.woodPine, surface: 'wood', round: compact ? 0 : 0.008, ao: 0.1 })
      b.sphere(0.11, { at: [cabFrontX + 0.36, 0.99, -2.7], scale: [0.95, 0.65, 1.5], segments: compact ? 10 : 14, color: '#b97b42', surface: 'matte', ao: 0.14 })
      b.box(0.17, 0.11, 0.028, { at: [cabFrontX + 0.36, 0.946, -2.9], rot: [0.22, 0.1, 0], color: '#dfc092', surface: 'matte', ao: 0.06 })
      b.cylinder(0.066, 0.07, 0.155, { at: [cabFrontX + 0.56, 0.92, -3.28], segments: compact ? 10 : 16, color: '#d9932c', surface: 'gloss', ao: 0.1 })
      b.cylinder(0.058, 0.058, 0.03, { at: [cabFrontX + 0.56, 1.075, -3.28], segments: 12, color: PALETTE.red, surface: 'metal', ao: 0.04 })
      const crumbs = compact ? 6 : 14
      for (let i = 0; i < crumbs; i += 1) {
        b.sphere(0.008 + rand() * 0.009, { at: [cabFrontX + 0.14 + rand() * 0.4, 0.926, -2.55 - rand() * 0.65], segments: 6, color: '#b88d52', surface: 'matte', ao: 0 })
      }
      // Чиния, чаши и саксия с подправки (обикновени кухненски детайли)
      addHerbPot(b, [cabFrontX + 0.68, 0.92, -0.78], compact)
      b.cylinder(0.115, 0.085, 0.022, { at: [cabFrontX + 0.46, 0.92, -2.18], segments: compact ? 12 : 16, color: PALETTE.lightWarm, surface: 'gloss', ao: 0.08 })
      b.cylinder(0.042, 0.038, 0.095, { at: [cabFrontX + 0.34, 0.92, -1.12], segments: 10, color: PALETTE.blockMailboxBlue, surface: 'gloss', ao: 0.08 })
      if (!compact) {
        b.cylinder(0.042, 0.038, 0.095, { at: [cabFrontX + 0.48, 0.92, -1.0], segments: 10, color: PALETTE.terracotta, surface: 'gloss', ao: 0.08 })
      }

      // Стенен часовник (кръгъл, БЕЗ цифри/текст!) на задната стена
      b.group([3.2, 2.08, -hd + wallT + 0.03], [0, 0, 0], () => {
        b.cylinder(0.2, 0.2, 0.04, { at: [0, 0, 0], rot: [Math.PI / 2, 0, 0], segments: compact ? 14 : 22, color: PALETTE.homeWalnut, surface: 'wood', ao: 0.08 })
        b.cylinder(0.165, 0.165, 0.045, { at: [0, 0, 0.004], rot: [Math.PI / 2, 0, 0], segments: compact ? 14 : 22, color: PALETTE.lightWarm, surface: 'matte', ao: 0 })
        b.box(0.014, 0.11, 0.02, { at: [0, 0.045, 0.028], rot: [0, 0, -0.5], color: PALETTE.black, surface: 'matte', ao: 0 })
        b.box(0.014, 0.08, 0.02, { at: [0, 0.025, 0.028], rot: [0, 0, 1.1], color: PALETTE.red, surface: 'matte', ao: 0 })
      })

      // --- Маса със столове вляво (x = -2.3, z = -4.0, под LAMPS.block[1]!) ---
      b.group([-2.3, 0, -4.0], [0, 0.02, 0], () => {
        const tw = 1.08
        const td = 1.65
        const th = 0.76
        b.box(tw, 0.055, td, { at: [0, th - 0.055, 0], color: PALETTE.woodWarm, surface: 'wood', round: compact ? 0 : 0.018, ao: 0.14 })
        for (const sx of [-tw / 2 + 0.09, tw / 2 - 0.09]) {
          for (const sz of [-td / 2 + 0.09, td / 2 - 0.09]) {
            b.cylinder(0.028, 0.036, th - 0.055, { at: [sx, 0, sz], segments: 10, color: PALETTE.homeWalnut, surface: 'wood', ao: 0.2 })
          }
        }
        b.lathe(
          [
            [0, 0],
            [0.09, 0],
            [0.16, 0.075],
            [0.15, 0.08],
            [0.085, 0.018],
            [0, 0.018],
          ],
          { at: [0.05, th, -0.05], segments: compact ? 12 : 18, color: PALETTE.lightWarm, surface: 'gloss', ao: 0.12 },
        )
        b.sphere(0.042, { at: [0.02, th + 0.055, -0.03], segments: 8, color: PALETTE.red, surface: 'gloss', ao: 0.08 })
        b.sphere(0.04, { at: [0.09, th + 0.052, -0.07], segments: 8, color: PALETTE.cushionMustard, surface: 'gloss', ao: 0.08 })
        addChair(b, [-0.62, 0, -0.35], Math.PI / 2 - 0.08, compact)
        addChair(b, [-0.62, 0, 0.35], Math.PI / 2 + 0.06, compact)
        addChair(b, [0.0, 0, -0.96], 0.05, compact)
        addChair(b, [0.0, 0, 0.96], Math.PI - 0.06, compact)
      })

      // Дневен прозорец в кухнята на лявата стена (бледосиньо небе + силует на блок отвън!)
      addFramedWindow(b, {
        at: [-hw + wallT / 2, 1.08, -4.0],
        rotY: Math.PI / 2,
        w: 1.65,
        h: 1.38,
        frameDepth: wallT + 0.18,
        frameColor: PALETTE.lightWarm,
        sillColor: PALETTE.concreteLight,
        glow: true,
        view: 'block',
        compact,
      })
    })
  }, [compact])

  useEffect(() => () => disposeParts(parts), [parts])

  return <Parts parts={parts} castShadow={!compact} receiveShadow={!compact} />
}
