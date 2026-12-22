import * as THREE from 'three'

import { buildParts, type SceneBuilder, type Vec3 } from '../kit/builder'

/**
 * Стилизирани вредители — разпознаваеми, но без отблъскващи подробности.
 * Всеки е една геометрия (материал „gloss“), дължина ≈ 1 единица, гледа към +Z, стъпва на y = 0.
 */
export type PestKind = 'mouse' | 'roach' | 'ant' | 'bedbug' | 'flea' | 'tick'

function legs(b: SceneBuilder, color: string, rows: Array<[z: number, reach: number, sweep: number]>, y: number, radius: number, body: number) {
  for (const [z, reach, sweep] of rows)
    for (const s of [-1, 1]) {
      const pts: Vec3[] = [
        [s * body * 0.6, y, z],
        [s * (body + reach * 0.45), y + reach * 0.34, z + sweep * 0.45],
        [s * (body + reach), 0.012, z + sweep],
      ]
      b.tube(pts, radius, { color, surface: 'gloss', radial: 5, segments: 9, ao: 0 })
    }
}

const BUILD: Record<PestKind, (b: SceneBuilder) => void> = {
  mouse: (b) => {
    const fur = '#8b7768'
    const pale = '#cbb9aa'
    const pink = '#d99a90'
    b.sphere(0.2, { at: [0, 0.2, -0.1], scale: [0.98, 0.95, 1.4], color: fur, surface: 'gloss', segments: 22 })
    b.sphere(0.13, { at: [0, 0.23, 0.2], scale: [0.95, 0.92, 1.3], color: fur, surface: 'gloss', segments: 20 })
    b.sphere(0.075, { at: [0, 0.2, 0.32], scale: [0.85, 0.75, 1.2], color: pale, surface: 'gloss' })
    b.sphere(0.022, { at: [0, 0.215, 0.41], color: pink, surface: 'gloss', segments: 10, ao: 0 })
    b.sphere(0.15, { at: [0, 0.13, -0.08], scale: [0.95, 0.72, 1.4], color: pale, surface: 'gloss' })
    for (const s of [-1, 1]) {
      b.sphere(0.085, { at: [s * 0.1, 0.36, 0.12], scale: [1, 1, 0.28], rot: [0, s * 0.45, 0], color: fur, surface: 'gloss' })
      b.sphere(0.062, { at: [s * 0.103, 0.358, 0.137], scale: [1, 1, 0.24], rot: [0, s * 0.45, 0], color: pink, surface: 'gloss', ao: 0 })
      b.sphere(0.02, { at: [s * 0.072, 0.27, 0.315], color: '#120d0b', surface: 'gloss', segments: 10, ao: 0 })
      b.sphere(0.042, { at: [s * 0.085, 0.03, 0.17], scale: [0.8, 0.6, 1.5], color: pink, surface: 'gloss', segments: 10 })
      b.sphere(0.055, { at: [s * 0.13, 0.034, -0.2], scale: [0.8, 0.6, 1.7], color: pink, surface: 'gloss', segments: 10 })
      for (const k of [-1, 0, 1])
        b.tube([[s * 0.03, 0.2, 0.38], [s * 0.15, 0.21 + k * 0.035, 0.39 + k * 0.01]], 0.0026, { color: '#efe6dd', radial: 4, segments: 2, surface: 'gloss', ao: 0 })
    }
    b.tube([[0, 0.14, -0.35], [0.07, 0.06, -0.5], [0.02, 0.03, -0.66], [-0.1, 0.03, -0.78], [-0.12, 0.03, -0.92]], 0.016, { color: pink, surface: 'gloss', radial: 7, segments: 24, ao: 0 })
  },
  roach: (b) => {
    const shell = '#6d2f16'
    const dark = '#3b190d'
    b.sphere(0.2, { at: [0, 0.12, -0.12], scale: [0.95, 0.42, 1.95], color: shell, surface: 'gloss', segments: 24 })
    for (const s of [-1, 1]) b.sphere(0.17, { at: [s * 0.042, 0.142, -0.14], scale: [0.78, 0.36, 2.1], rot: [0, s * 0.045, s * -0.12], color: '#8a4120', surface: 'gloss', segments: 20 })
    b.sphere(0.15, { at: [0, 0.145, 0.22], scale: [1.1, 0.48, 0.78], color: '#7c3a1c', surface: 'gloss' })
    b.sphere(0.075, { at: [0, 0.11, 0.345], scale: [1, 0.75, 0.8], color: dark, surface: 'gloss' })
    for (const s of [-1, 1]) b.tube([[s * 0.03, 0.13, 0.39], [s * 0.12, 0.22, 0.56], [s * 0.26, 0.18, 0.78]], 0.006, { color: dark, surface: 'gloss', radial: 5, segments: 12, ao: 0 })
    legs(b, dark, [[0.2, 0.2, 0.12], [0.06, 0.24, -0.06], [-0.1, 0.28, -0.3]], 0.1, 0.012, 0.14)
  },
  ant: (b) => {
    const c = '#2b1a14'
    b.sphere(0.13, { at: [0, 0.2, -0.28], scale: [0.95, 0.85, 1.35], color: c, surface: 'gloss' })
    b.sphere(0.035, { at: [0, 0.18, -0.08], color: c, surface: 'gloss' })
    b.sphere(0.075, { at: [0, 0.19, 0.06], scale: [0.85, 0.85, 1.6], color: '#3a221a', surface: 'gloss' })
    b.sphere(0.1, { at: [0, 0.22, 0.29], scale: [1, 0.85, 1], color: c, surface: 'gloss' })
    for (const s of [-1, 1]) {
      b.tube([[s * 0.04, 0.26, 0.36], [s * 0.12, 0.35, 0.44], [s * 0.15, 0.27, 0.58]], 0.009, { color: c, surface: 'gloss', radial: 5, segments: 10, ao: 0 })
      b.sphere(0.017, { at: [s * 0.075, 0.25, 0.34], color: '#0d0807', surface: 'gloss', segments: 8, ao: 0 })
      b.tube([[s * 0.03, 0.18, 0.37], [s * 0.045, 0.17, 0.43], [s * 0.01, 0.17, 0.46]], 0.01, { color: '#6b3a26', surface: 'gloss', radial: 5, segments: 6, ao: 0 })
    }
    legs(b, c, [[0.14, 0.26, 0.2], [0.06, 0.3, 0], [-0.02, 0.3, -0.26]], 0.17, 0.012, 0.06)
  },
  bedbug: (b) => {
    b.sphere(0.27, { at: [0, 0.12, -0.08], scale: [1, 0.36, 1.25], color: '#8f3f22', surface: 'gloss', segments: 26 })
    for (let i = 0; i < 5; i += 1) {
      const z = -0.3 + i * 0.095
      const r = Math.sqrt(Math.max(0.05, 1 - ((z + 0.08) / 0.34) ** 2))
      b.tube([[-0.25 * r, 0.13, z], [-0.13 * r, 0.12 + 0.092 * r, z - 0.01], [0, 0.124 + 0.1 * r, z - 0.014], [0.13 * r, 0.12 + 0.092 * r, z - 0.01], [0.25 * r, 0.13, z]], 0.007, { color: '#5c2413', surface: 'gloss', radial: 5, segments: 14, ao: 0 })
    }
    b.sphere(0.12, { at: [0, 0.13, 0.27], scale: [1.25, 0.5, 0.6], color: '#7a3219', surface: 'gloss' })
    b.sphere(0.06, { at: [0, 0.12, 0.36], scale: [1, 0.7, 0.9], color: '#5c2413', surface: 'gloss' })
    for (const s of [-1, 1]) {
      b.tube([[s * 0.03, 0.13, 0.4], [s * 0.1, 0.17, 0.48], [s * 0.15, 0.13, 0.56]], 0.008, { color: '#5c2413', surface: 'gloss', radial: 5, segments: 8, ao: 0 })
      b.sphere(0.013, { at: [s * 0.055, 0.135, 0.385], color: '#120807', surface: 'gloss', segments: 8, ao: 0 })
    }
    legs(b, '#7a3a20', [[0.24, 0.17, 0.12], [0.12, 0.22, 0.0], [-0.02, 0.24, -0.16]], 0.1, 0.012, 0.17)
  },
  flea: (b) => {
    const c = '#5a2a17'
    b.sphere(0.22, { at: [0, 0.27, -0.06], scale: [0.55, 0.98, 1.4], rot: [0.12, 0, 0], color: c, surface: 'gloss', segments: 24 })
    for (let i = 0; i < 4; i += 1) b.add(new THREE.TorusGeometry(0.2 - Math.abs(i - 1.4) * 0.022, 0.007, 5, 26), { at: [0, 0.27, -0.2 + i * 0.105], scale: [0.57, 1.02, 1], color: '#36180d', surface: 'gloss', ao: 0 })
    b.sphere(0.1, { at: [0, 0.23, 0.25], scale: [0.62, 0.95, 1], color: '#6d351d', surface: 'gloss' })
    for (const s of [-1, 1]) {
      b.sphere(0.014, { at: [s * 0.057, 0.255, 0.28], color: '#120807', surface: 'gloss', segments: 8, ao: 0 })
      b.tube([[s * 0.06, 0.2, -0.12], [s * 0.17, 0.4, -0.3], [s * 0.19, 0.13, -0.42], [s * 0.2, 0.015, -0.24]], 0.019, { color: c, surface: 'gloss', radial: 6, segments: 18, ao: 0 })
      b.tube([[s * 0.05, 0.15, 0.05], [s * 0.15, 0.2, 0.02], [s * 0.17, 0.012, -0.03]], 0.013, { color: c, surface: 'gloss', radial: 5, segments: 10, ao: 0 })
      b.tube([[s * 0.04, 0.15, 0.17], [s * 0.12, 0.17, 0.22], [s * 0.14, 0.012, 0.25]], 0.012, { color: c, surface: 'gloss', radial: 5, segments: 10, ao: 0 })
    }
  },
  tick: (b) => {
    b.sphere(0.27, { at: [0, 0.15, -0.09], scale: [1, 0.44, 1.18], color: '#8c4a2a', surface: 'gloss', segments: 26 })
    b.sphere(0.17, { at: [0, 0.195, 0.05], scale: [1, 0.42, 1.05], color: '#2f1a12', surface: 'gloss' })
    b.sphere(0.06, { at: [0, 0.14, 0.27], scale: [1, 0.7, 1.1], color: '#2f1a12', surface: 'gloss' })
    for (const s of [-1, 1]) b.tube([[s * 0.022, 0.14, 0.3], [s * 0.03, 0.135, 0.39]], 0.013, { color: '#4a2a1c', surface: 'gloss', radial: 5, segments: 3, ao: 0 })
    legs(b, '#3d2217', [[0.2, 0.24, 0.24], [0.1, 0.29, 0.1], [-0.01, 0.29, -0.08], [-0.12, 0.27, -0.24]], 0.12, 0.016, 0.16)
  },
}

export function pestGeometry(kind: PestKind): THREE.BufferGeometry {
  const [part] = buildParts(BUILD[kind])
  return part.geometry
}
