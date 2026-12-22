import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

import { buildParts, type SceneBuilder, type Vec3 } from '../kit/builder'

/**
 * Стилизирани вредители — разпознаваеми по силует и цвят, но без отблъскващи подробности.
 * Телата са гладки обвивки по гръбнак (loft), а крачетата и антените — тръбички.
 * Всеки е една геометрия, дължина на тялото ≈ 1 единица, гледа към +Z, стъпва на y = 0.
 */
export type PestKind = 'mouse' | 'roach' | 'ant' | 'bedbug' | 'flea' | 'tick'

/** Сечение на тялото: z по гръбнака, височина на центъра, полуширина, полувисочина */
type Section = [z: number, y: number, rx: number, ry: number]
/** side: −1 = корем, 1 = гръб; around: −1..1 ляво–дясно; along: 0..1 отзад напред */
type Paint = (side: number, around: number, along: number, out: THREE.Color) => void

const ca = new THREE.Color()
const cb = new THREE.Color()
const blend = (a: string, b: string, k: number, out: THREE.Color) => out.copy(ca.set(a)).lerp(cb.set(b), Math.min(1, Math.max(0, k)))
const step = (a: number, b: number, v: number) => {
  const k = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return k * k * (3 - 2 * k)
}

function loft(sections: Section[], paint: Paint, rows = 26, ring = 20): THREE.BufferGeometry {
  const spine = new THREE.CatmullRomCurve3(sections.map(([z, y]) => new THREE.Vector3(0, y, z)), false, 'centripetal')
  const size = new THREE.CatmullRomCurve3(sections.map(([, , rx, ry]) => new THREE.Vector3(rx, ry, 0)), false, 'catmullrom', 0.5)
  const pos: number[] = []
  const col: number[] = []
  const index: number[] = []
  const p = new THREE.Vector3()
  const s = new THREE.Vector3()
  const c = new THREE.Color()
  for (let i = 0; i <= rows; i += 1) {
    // По-гъсто в краищата, за да са заоблени.
    const k = 0.5 - 0.5 * Math.cos((i / rows) * Math.PI)
    spine.getPoint(k, p)
    size.getPoint(k, s)
    for (let j = 0; j < ring; j += 1) {
      const a = (j / ring) * Math.PI * 2
      pos.push(Math.cos(a) * Math.max(0.001, s.x), p.y + Math.sin(a) * Math.max(0.001, s.y), p.z)
      paint(Math.sin(a), Math.cos(a), k, c)
      col.push(c.r, c.g, c.b)
      if (i < rows) {
        const n = i * ring
        const m = (j + 1) % ring
        index.push(n + j, n + ring + j, n + m, n + m, n + ring + j, n + ring + m)
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2))
  g.setIndex(index)
  g.computeVertexNormals()
  const flat = g.toNonIndexed()
  g.dispose()
  return flat
}

/** Чифт крачета с бедро, пищял и стъпало. */
function legs(b: SceneBuilder, color: string, rows: Array<[z: number, reach: number, sweep: number]>, y: number, radius: number, body: number, rise = 0.42) {
  for (const [z, reach, sweep] of rows)
    for (const s of [-1, 1]) {
      const knee: Vec3 = [s * (body + reach * 0.42), y + reach * rise, z + sweep * 0.38]
      const heel: Vec3 = [s * (body + reach * 0.86), 0.03, z + sweep * 0.86]
      b.tube([[s * body * 0.5, y, z], knee], radius * 1.5, { color, radial: 6, segments: 4, ao: 0 })
      b.sphere(radius * 1.6, { at: knee, color, segments: 6, ao: 0 })
      b.tube([knee, heel, [s * (body + reach * 1.08), 0.01, z + sweep * 1.12]], radius, { color, radial: 5, segments: 7, ao: 0 })
    }
}

type Model = { shells: () => THREE.BufferGeometry[]; parts: (b: SceneBuilder) => void }

const BUILD: Record<PestKind, Model> = {
  mouse: {
    shells: () => {
      const fur: Paint = (side, around, along, out) => {
        const streak = Math.sin(around * 21 + along * 34) * Math.sin(along * 57 + around * 9) * 0.1
        blend('#ddcdbd', '#7d6551', step(-0.55, 0.15, side) + streak, out)
        if (along > 0.86) out.lerp(cb.set('#cdb5a2'), step(0.86, 0.98, along) * 0.7)
      }
      return [
        loft(
          [[-0.44, 0.16, 0.02, 0.02], [-0.4, 0.17, 0.12, 0.12], [-0.26, 0.2, 0.2, 0.19], [-0.08, 0.215, 0.205, 0.2], [0.1, 0.205, 0.165, 0.165], [0.22, 0.225, 0.135, 0.14], [0.34, 0.225, 0.105, 0.11], [0.45, 0.195, 0.062, 0.062], [0.52, 0.18, 0.03, 0.032], [0.54, 0.178, 0.004, 0.004]],
          fur,
          30,
          24,
        ),
      ]
    },
    parts: (b) => {
      const fur = '#7d6551'
      const pink = '#e0a197'
      b.sphere(0.026, { at: [0, 0.186, 0.535], scale: [1.1, 0.85, 0.8], color: '#c97f76', segments: 10, ao: 0 })
      for (const s of [-1, 1]) {
        b.sphere(0.095, { at: [s * 0.105, 0.375, 0.2], scale: [1, 1.06, 0.26], rot: [-0.15, s * 0.5, s * -0.25], color: fur, segments: 16, ao: 0.1 })
        b.sphere(0.074, { at: [s * 0.112, 0.374, 0.219], scale: [1, 1.06, 0.2], rot: [-0.15, s * 0.5, s * -0.25], color: pink, segments: 14, ao: 0 })
        b.sphere(0.024, { at: [s * 0.088, 0.262, 0.375], color: '#0d0908', segments: 12, ao: 0 })
        b.sphere(0.007, { at: [s * 0.1, 0.272, 0.392], color: '#ffffff', segments: 6, ao: 0 })
        // Бедро, задно и предно стъпало
        b.sphere(0.13, { at: [s * 0.135, 0.135, -0.22], scale: [0.62, 1, 1.15], color: '#866d58', segments: 14, ao: 0.2 })
        b.sphere(0.05, { at: [s * 0.165, 0.026, -0.13], scale: [0.75, 0.5, 2], color: pink, segments: 10, ao: 0 })
        b.tube([[s * 0.09, 0.14, 0.2], [s * 0.105, 0.07, 0.23], [s * 0.1, 0.03, 0.26]], 0.028, { color: '#a48a76', radial: 6, segments: 6, ao: 0 })
        b.sphere(0.034, { at: [s * 0.1, 0.02, 0.285], scale: [0.9, 0.55, 1.5], color: pink, segments: 8, ao: 0 })
        for (const k of [-1, 0, 1]) b.tube([[s * 0.035, 0.19, 0.49], [s * 0.2, 0.2 + k * 0.05, 0.47 + k * 0.012]], 0.003, { color: '#f4ece4', radial: 3, segments: 2, ao: 0 })
      }
      b.tube([[0, 0.14, -0.4], [0.05, 0.07, -0.54], [0.02, 0.035, -0.7], [-0.1, 0.03, -0.84], [-0.13, 0.03, -0.98]], 0.021, { color: '#d79a90', radial: 7, segments: 20, ao: 0 })
      b.tube([[-0.13, 0.03, -0.98], [-0.1, 0.028, -1.08], [-0.02, 0.028, -1.16]], 0.013, { color: '#d79a90', radial: 6, segments: 8, ao: 0 })
    },
  },
  roach: {
    shells: () => {
      const wing: Paint = (side, around, along, out) => {
        // Крилата: кехлибарен ръб, по-тъмна среда, тънък шев по гърба.
        blend('#a4501f', '#6b2a10', (1 - Math.abs(around)) * 0.75, out)
        const vein = Math.abs(Math.sin((Math.abs(around) * 1.6 + along) * 16)) < 0.16 ? 0.82 : 1
        out.multiplyScalar(side < 0 ? 0.6 : vein)
        if (side > 0.2 && Math.abs(around) < 0.05) out.multiplyScalar(0.4)
      }
      const shield: Paint = (side, around, along, out) => {
        blend('#d89043', '#5a220d', step(0.62, 0.3, Math.hypot(around * 0.85, (along - 0.5) * 1.5)), out)
        if (side < 0) out.multiplyScalar(0.55)
      }
      return [
        loft([[-0.56, 0.11, 0.01, 0.01], [-0.52, 0.112, 0.09, 0.034], [-0.34, 0.122, 0.175, 0.062], [-0.08, 0.135, 0.2, 0.078], [0.12, 0.14, 0.185, 0.074], [0.2, 0.135, 0.14, 0.05], [0.22, 0.13, 0.02, 0.01]], wing, 24, 22),
        loft([[0.1, 0.14, 0.02, 0.02], [0.13, 0.145, 0.15, 0.062], [0.24, 0.15, 0.185, 0.078], [0.35, 0.135, 0.13, 0.058], [0.4, 0.125, 0.02, 0.02]], shield, 14, 22),
      ]
    },
    parts: (b) => {
      const dark = '#4a2010'
      b.sphere(0.078, { at: [0, 0.112, 0.4], scale: [1, 0.72, 0.82], color: '#5c260f', segments: 14, ao: 0.2 })
      for (const s of [-1, 1]) {
        b.sphere(0.02, { at: [s * 0.055, 0.125, 0.435], color: '#120807', segments: 8, ao: 0 })
        b.tube([[s * 0.03, 0.13, 0.45], [s * 0.13, 0.25, 0.62], [s * 0.27, 0.24, 0.82], [s * 0.42, 0.15, 0.98]], 0.0085, { color: '#7a3a1c', radial: 5, segments: 14, ao: 0 })
        b.tube([[s * 0.05, 0.11, -0.52], [s * 0.1, 0.12, -0.63]], 0.012, { color: dark, radial: 5, segments: 3, ao: 0 })
      }
      legs(b, '#8a4320', [[0.22, 0.24, 0.2], [0.06, 0.29, -0.02], [-0.08, 0.33, -0.34]], 0.09, 0.013, 0.13, 0.3)
    },
  },
  ant: {
    shells: () => {
      const abdomen: Paint = (side, _around, along, out) => {
        blend('#3b1d12', '#160b08', step(-0.6, 0.4, side), out)
        if (Math.abs(((along * 5) % 1) - 0.5) > 0.42) out.lerp(cb.set('#8a5236'), 0.6)
      }
      return [loft([[-0.52, 0.2, 0.01, 0.01], [-0.48, 0.205, 0.08, 0.07], [-0.34, 0.225, 0.15, 0.135], [-0.2, 0.22, 0.115, 0.1], [-0.12, 0.2, 0.03, 0.03]], abdomen, 20, 18)]
    },
    parts: (b) => {
      const c = '#2a140d'
      b.sphere(0.038, { at: [0, 0.2, -0.09], scale: [1, 1.35, 0.8], color: c, segments: 10, ao: 0 })
      b.sphere(0.088, { at: [0, 0.205, 0.07], scale: [0.86, 0.92, 1.55], color: '#4a2417', segments: 16, ao: 0.15 })
      b.sphere(0.118, { at: [0, 0.23, 0.31], scale: [1.04, 0.86, 1], color: '#33180f', segments: 18, ao: 0.15 })
      for (const s of [-1, 1]) {
        b.tube([[s * 0.045, 0.27, 0.4], [s * 0.15, 0.4, 0.46]], 0.014, { color: c, radial: 5, segments: 3, ao: 0 })
        b.tube([[s * 0.15, 0.4, 0.46], [s * 0.19, 0.34, 0.58], [s * 0.18, 0.26, 0.68]], 0.0125, { color: '#5b2d1c', radial: 5, segments: 7, ao: 0 })
        b.sphere(0.024, { at: [s * 0.095, 0.255, 0.355], color: '#050303', segments: 8, ao: 0 })
        b.tube([[s * 0.045, 0.19, 0.41], [s * 0.062, 0.18, 0.48], [s * 0.012, 0.178, 0.515]], 0.014, { color: '#8a4a2e', radial: 5, segments: 6, ao: 0 })
      }
      legs(b, c, [[0.15, 0.31, 0.24], [0.07, 0.35, 0.02], [-0.01, 0.36, -0.3]], 0.19, 0.0145, 0.05, 0.46)
    },
  },
  bedbug: {
    shells: () => {
      const body: Paint = (side, around, along, out) => {
        blend('#b4502a', '#7c2c14', Math.abs(around) * 0.5, out)
        const band = Math.abs(((along * 8) % 1) - 0.5)
        if (along < 0.86) out.multiplyScalar(1 - step(0.3, 0.5, band) * 0.42)
        if (side < 0) out.multiplyScalar(0.7)
      }
      const collar: Paint = (side, around, _along, out) => {
        blend('#8f3b1d', '#c26a3c', step(0.5, 0.95, Math.abs(around)), out)
        if (side < 0) out.multiplyScalar(0.7)
      }
      return [
        loft([[-0.46, 0.105, 0.01, 0.01], [-0.43, 0.108, 0.1, 0.045], [-0.3, 0.12, 0.24, 0.085], [-0.1, 0.13, 0.31, 0.105], [0.1, 0.128, 0.26, 0.092], [0.2, 0.122, 0.17, 0.06], [0.24, 0.12, 0.02, 0.01]], body, 34, 26),
        loft([[0.16, 0.12, 0.02, 0.02], [0.19, 0.126, 0.15, 0.06], [0.27, 0.128, 0.185, 0.066], [0.34, 0.12, 0.11, 0.05], [0.37, 0.118, 0.01, 0.01]], collar, 12, 22),
      ]
    },
    parts: (b) => {
      b.sphere(0.068, { at: [0, 0.12, 0.39], scale: [0.95, 0.68, 0.95], color: '#7c2c14', segments: 14, ao: 0.1 })
      for (const s of [-1, 1]) {
        b.sphere(0.018, { at: [s * 0.062, 0.128, 0.405], color: '#120807', segments: 8, ao: 0 })
        b.tube([[s * 0.03, 0.125, 0.44], [s * 0.11, 0.18, 0.52], [s * 0.19, 0.15, 0.62]], 0.0115, { color: '#7c2c14', radial: 5, segments: 8, ao: 0 })
      }
      legs(b, '#9a4424', [[0.25, 0.2, 0.16], [0.14, 0.25, 0.02], [0.02, 0.29, -0.2]], 0.1, 0.0145, 0.16, 0.26)
    },
  },
  flea: {
    shells: () => {
      const armor: Paint = (side, around, along, out) => {
        blend('#b0602f', '#6a2c14', Math.abs(around) * 0.35 + step(0.2, 1, side) * 0.3, out)
        const band = ((along * 9) % 1)
        out.multiplyScalar(1 - step(0.68, 0.98, band) * 0.5)
      }
      return [
        loft([[-0.4, 0.3, 0.01, 0.01], [-0.37, 0.3, 0.07, 0.12], [-0.24, 0.3, 0.125, 0.225], [-0.06, 0.3, 0.135, 0.25], [0.12, 0.28, 0.115, 0.2], [0.26, 0.255, 0.085, 0.135], [0.36, 0.225, 0.05, 0.075], [0.4, 0.205, 0.01, 0.01]], armor, 34, 22),
      ]
    },
    parts: (b) => {
      const c = '#7d381b'
      for (const s of [-1, 1]) {
        b.sphere(0.022, { at: [s * 0.075, 0.275, 0.285], color: '#120807', segments: 8, ao: 0 })
        // Мощните скачащи задни крака са отличителният белег.
        b.tube([[s * 0.07, 0.22, -0.12], [s * 0.2, 0.46, -0.28]], 0.036, { color: c, radial: 7, segments: 5, ao: 0 })
        b.tube([[s * 0.2, 0.46, -0.28], [s * 0.225, 0.16, -0.5]], 0.022, { color: c, radial: 6, segments: 5, ao: 0 })
        b.tube([[s * 0.225, 0.16, -0.5], [s * 0.24, 0.02, -0.36], [s * 0.25, 0.012, -0.24]], 0.014, { color: '#5c2612', radial: 5, segments: 7, ao: 0 })
        b.tube([[s * 0.06, 0.16, 0.05], [s * 0.18, 0.24, 0.01], [s * 0.2, 0.015, -0.05]], 0.018, { color: c, radial: 6, segments: 9, ao: 0 })
        b.tube([[s * 0.05, 0.16, 0.18], [s * 0.15, 0.2, 0.24], [s * 0.17, 0.015, 0.29]], 0.016, { color: c, radial: 6, segments: 9, ao: 0 })
      }
      b.tube([[0, 0.17, 0.35], [0, 0.09, 0.37]], 0.012, { color: '#5c2612', radial: 5, segments: 3, ao: 0 })
    },
  },
  tick: {
    shells: () => {
      const back: Paint = (side, around, along, out) => {
        blend('#a5532b', '#cf8450', step(0.55, 1, Math.abs(around)), out)
        // Тъмният щит отпред е отличителният белег на женския кърлеж.
        const shield = Math.hypot(around * 0.95, (along - 0.86) * 2.5)
        if (side > 0) out.lerp(cb.set('#2a120b'), step(0.92, 0.78, shield))
        else out.multiplyScalar(0.7)
      }
      return [
        loft([[-0.42, 0.15, 0.01, 0.01], [-0.39, 0.152, 0.13, 0.06], [-0.24, 0.17, 0.275, 0.115], [-0.04, 0.178, 0.3, 0.125], [0.14, 0.168, 0.21, 0.095], [0.25, 0.155, 0.09, 0.05], [0.28, 0.152, 0.01, 0.01]], back, 32, 26),
      ]
    },
    parts: (b) => {
      b.sphere(0.062, { at: [0, 0.148, 0.28], scale: [1.1, 0.7, 1], color: '#2a120b', segments: 12, ao: 0 })
      for (const s of [-1, 1]) b.tube([[s * 0.026, 0.148, 0.32], [s * 0.036, 0.14, 0.42]], 0.017, { color: '#4a2214', radial: 6, segments: 3, ao: 0 })
      legs(b, '#4a2214', [[0.19, 0.27, 0.3], [0.09, 0.33, 0.12], [-0.02, 0.33, -0.1], [-0.12, 0.31, -0.3]], 0.13, 0.0185, 0.15, 0.36)
    },
  },
}

const TINT: Record<PestKind, [number, number, number]> = {
  mouse: [0.92, 0.92, 0.94],
  roach: [0.52, 0.5, 0.6],
  ant: [0.8, 0.8, 0.9],
  bedbug: [0.58, 0.5, 0.55],
  flea: [0.46, 0.48, 0.6],
  tick: [0.62, 0.62, 0.72],
}

export function pestGeometry(kind: PestKind): THREE.BufferGeometry {
  const { shells, parts } = BUILD[kind]
  const list = [...shells(), ...buildParts(parts).map((p) => p.geometry)]
  const geometry = mergeGeometries(list, false)
  list.forEach((g) => g.dispose())
  // Насищането на слънчевата светлина избива в оранжево — истинските насекоми са по-тъмни и кафяви.
  const [r, g, b] = TINT[kind]
  const color = geometry.getAttribute('color')
  for (let i = 0; i < color.count; i += 1) color.setXYZ(i, color.getX(i) * r, color.getY(i) * g, color.getZ(i) * b)
  return geometry
}

/** Гладка черупка за насекомите, матова козина за гризачите. */
export function pestMaterial(kind: PestKind): THREE.MeshStandardMaterialParameters {
  return kind === 'mouse' ? { vertexColors: true, roughness: 0.78, metalness: 0 } : { vertexColors: true, roughness: 0.3, metalness: 0.02, envMapIntensity: 1.35 }
}
