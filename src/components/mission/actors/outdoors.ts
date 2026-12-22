import * as THREE from 'three'

import { buildParts, seededRandom, type BuiltPart, type SceneBuilder, type Vec3 } from '../kit/builder'
import { HEDGE } from '../journey'
import { TICK_LEAVES } from './swarm'

/** Мека „възглавница“ от листа: гладки нормали с леко накъсване, вместо ръбести стени. */
function foliage(radius: number, seed: number, detail = 3) {
  const g = new THREE.IcosahedronGeometry(1, detail)
  const p = g.getAttribute('position')
  const n = new THREE.BufferAttribute(new Float32Array(p.count * 3), 3)
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i += 1) {
    v.fromBufferAttribute(p, i)
    const wave = Math.sin(v.x * 7 + seed) * Math.cos(v.y * 8 + seed * 2) + 0.6 * Math.sin(v.z * 13 + v.y * 9 + seed)
    const fine = Math.sin(v.x * 31 + v.y * 27 + seed) * Math.sin(v.z * 29 + v.y * 17)
    const k = 1 + wave * 0.075 + fine * 0.03
    n.setXYZ(i, v.x + fine * 0.35, v.y + wave * 0.16, v.z - fine * 0.35)
    p.setXYZ(i, v.x * k * radius, v.y * k * radius * 0.88, v.z * k * radius)
  }
  g.setAttribute('normal', n)
  g.normalizeNormals()
  return g
}

/** Извит широк лист с жилка, спрямо HEDGE: от корена до върха, върхът е почти хоризонтален. */
function broadLeaf(b: SceneBuilder, root: Vec3, tip: Vec3, width: number, color: string) {
  const over: Vec3 = [tip[0] + (tip[0] - root[0]) * 0.5, tip[1] - 0.06, tip[2] + (tip[2] - root[2]) * 0.5]
  const curve = new THREE.CatmullRomCurve3([root, [root[0] + (tip[0] - root[0]) * 0.3, tip[1] * 0.68, root[2] + (tip[2] - root[2]) * 0.3], tip, over].map((p) => new THREE.Vector3(...(p as Vec3))))
  const rows = 14
  const pos: number[] = []
  const index: number[] = []
  const p = new THREE.Vector3()
  const t = new THREE.Vector3()
  const side = new THREE.Vector3()
  const up = new THREE.Vector3(0, 1, 0)
  for (let i = 0; i <= rows; i += 1) {
    const k = i / rows
    curve.getPoint(k, p)
    curve.getTangent(k, t)
    side.crossVectors(t, up).normalize()
    const w = width * Math.sin(Math.PI * Math.min(1, 0.06 + k * 0.94)) ** 0.8 * (0.35 + 0.65 * Math.min(1, k * 1.7))
    for (const s of [-1, 0, 1]) pos.push(p.x + side.x * s * w * 0.5, p.y + (s ? 0.012 : 0), p.z + side.z * s * w * 0.5)
    if (i < rows) for (const c of [0, 1]) index.push(i * 3 + c, i * 3 + c + 1, i * 3 + c + 3, i * 3 + c + 1, i * 3 + c + 4, i * 3 + c + 3)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex([...index, ...index.slice().reverse()])
  // Нормала „нагоре“ от двете страни: листът свети меко, без черен гръб.
  const n = new Float32Array(pos.length)
  for (let i = 0; i < n.length; i += 3) n.set([(i / 3) % 3 === 0 ? -0.25 : (i / 3) % 3 === 2 ? 0.25 : 0, 0.95, 0.2], i)
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3))
  b.add(g, { at: [HEDGE[0], 0, HEDGE[2]], color, surface: 'matte', ao: 0.45 })
}

/** Къде са короните и живият плет — по повърхността им после се слагат листата. */
type Crown = { x: number; y: number; z: number; r: number; color: THREE.Color; hedge: boolean }
const crowns: Crown[] = []

/** Листа по короните: силуетът става пухкав и жив, а не топчест. Два InstancedMesh-а (улица и двор). */
export function buildLeaves(compact: boolean, shadows: boolean): { trees: THREE.InstancedMesh; hedge: THREE.InstancedMesh } {
  const random = seededRandom(23)
  const leaf = new THREE.BufferGeometry()
  leaf.setAttribute('position', new THREE.Float32BufferAttribute([0, -0.5, 0, 0.27, 0, 0.06, 0, 0.55, 0, -0.27, 0, 0.06], 3))
  leaf.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0.3, 0, 0.95, 0, 0, 1, -0.3, 0, 0.95], 3))
  leaf.setIndex([0, 1, 2, 0, 2, 3])
  const material = new THREE.MeshStandardMaterial({ roughness: 0.75, side: THREE.DoubleSide })
  const m = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const tilt = new THREE.Quaternion()
  const e = new THREE.Euler()
  const n = new THREE.Vector3()
  const p = new THREE.Vector3()
  const front = new THREE.Vector3(0, 0, 1)
  const c = new THREE.Color()
  const make = (list: Crown[], total: number, size: number) => {
    const mesh = new THREE.InstancedMesh(leaf, material, total)
    const area = list.reduce((sum, k) => sum + k.r * k.r, 0)
    let i = 0
    list.forEach((k, at) => {
      const count = at === list.length - 1 ? total - i : Math.min(total - i, Math.round((total * k.r * k.r) / area))
      for (let j = 0; j < count; j += 1, i += 1) {
        n.set(random() - 0.5, random() * 1.25 - 0.45, random() - 0.5).normalize()
        const out = k.r * (0.93 + random() * 0.16)
        p.set(k.x + n.x * out, k.y + n.y * out * 0.88, k.z + n.z * out)
        q.setFromUnitVectors(front, n).multiply(tilt.setFromEuler(e.set((random() - 0.5) * 1.1, (random() - 0.5) * 1.1, random() * 6.3)))
        const s = size * (0.7 + random() * 0.65)
        mesh.setMatrixAt(i, m.compose(p, q, new THREE.Vector3(s, s, s)))
        // Горните листа са на слънце, долните в сянка.
        c.copy(k.color).multiplyScalar(0.78 + (n.y + 0.4) * 0.42 + random() * 0.22)
        mesh.setColorAt(i, c)
      }
    })
    mesh.castShadow = false
    mesh.receiveShadow = shadows
    mesh.frustumCulled = false
    return mesh
  }
  const result = {
    trees: make(crowns.filter((k) => !k.hedge), compact ? 5200 : 17000, compact ? 0.46 : 0.34),
    hedge: make(crowns.filter((k) => k.hedge), compact ? 1500 : 5200, compact ? 0.17 : 0.13),
  }
  crowns.length = 0
  return result
}

/** Улицата, хълмовете, дърветата и дворът на финала. */

function tree(b: SceneBuilder, at: Vec3, h: number, tint: string, random: () => number, blobs: number) {
  const turn = random() * 6
  b.group(at, [0, turn, 0], () => {
    b.tube([[0, -0.1, 0], [0.06, h * 0.25, 0.03], [-0.03, h * 0.5, 0], [0.05, h * 0.72, 0.04]], h * 0.028, { color: '#4a3527', surface: 'wood', radial: 7, segments: 10, ao: 0.3 })
    for (let i = 0; i < blobs; i += 1) {
      const a = random() * Math.PI * 2
      const k = i / blobs
      const r = h * 0.2 * (1 - k * 0.45) * random() ** 0.5
      const radius = h * (0.21 - k * 0.055) * (0.8 + random() * 0.4)
      const g = foliage(radius, i * 3.1, blobs > 6 ? 3 : 2)
      const c = new THREE.Color(tint).offsetHSL((random() - 0.5) * 0.03, 0, (random() - 0.5) * 0.05)
      b.add(g, { at: [Math.cos(a) * r, h * (0.56 + k * 0.4), Math.sin(a) * r], color: `#${c.getHexString()}`, surface: 'matte', ao: 0.5 })
      crowns.push({ x: at[0] + Math.cos(a - turn) * r, y: at[1] + h * (0.56 + k * 0.4), z: at[2] + Math.sin(a - turn) * r, r: radius, color: c, hedge: false })
    }
  })
}

export function buildLandscape(compact: boolean): BuiltPart[] {
  return buildParts((b) => {
    const random = seededRandom(41)
    b.plane(260, 260, { at: [0, -0.03, -40], rot: [-Math.PI / 2, 0, 0], color: '#7c8a52', surface: 'concrete', tile: 3.2, ao: 0 })
    // Чакълената улица
    b.plane(5.2, 27, { at: [0, -0.015, -0.6], rot: [-Math.PI / 2, 0, 0], color: '#b3a48f', surface: 'concrete', tile: 1.6, ao: 0 })
    b.plane(9, 7.4, { at: [3.4, -0.018, -4.5], rot: [-Math.PI / 2, 0, 0.1], color: '#a99a86', surface: 'concrete', tile: 1.7, ao: 0 })
    b.plane(6.5, 7.6, { at: [0, -0.012, -33.5], rot: [-Math.PI / 2, 0, 0], color: '#7f7973', surface: 'concrete', tile: 1.4, ao: 0 })
    b.plane(6, 7.6, { at: [0, -0.012, -56.5], rot: [-Math.PI / 2, 0, 0], color: '#857d74', surface: 'concrete', tile: 1.4, ao: 0 })
    // Хълмове на хоризонта
    for (let ring = 0; ring < 2; ring += 1)
      for (let i = 0; i < 16; i += 1) {
        const a = ((i + ring * 0.5) / 16) * Math.PI * 2 + random() * 0.15
        const r = 92 + ring * 26
        b.sphere(1, { at: [Math.cos(a) * r, -5, -40 + Math.sin(a) * r], rot: [0, -a + Math.PI / 2, 0], scale: [44 + random() * 18, 9 + ring * 8 + random() * 5, 15], color: ring ? '#8fa9b4' : '#6f8f6a', segments: 30, ao: 0 })
      }
    // Далечна горичка: разчупва голите хълмове и дава дълбочина
    for (let i = 0; i < (compact ? 24 : 58); i += 1) {
      const a = random() * Math.PI * 2
      const r = 58 + random() * 30
      const x = Math.cos(a) * r
      const z = -40 + Math.sin(a) * (r + 22)
      if (Math.abs(x) < 15) continue
      const h = 4 + random() * 3.4
      const color = ['#6d9a5c', '#7fa663', '#5f8f58'][i % 3]
      b.cylinder(0.12, 0.2, h * 0.5, { at: [x, -0.1, z], segments: 6, color: '#6b5a4a' })
      for (let k = 0; k < (compact ? 2 : 3); k += 1)
        b.add(foliage(h * (0.3 - k * 0.045), i * 1.7 + k, 2), { at: [x + (random() - 0.5) * h * 0.32, h * (0.5 + k * 0.2), z + (random() - 0.5) * h * 0.3], scale: [1.15, 0.95, 1.15], color, ao: 0.45 })
    }
    // Дървета покрай улицата
    const spots: Vec3[] = [
      [-9, 0, -2], [-12, 0, -9], [11.5, 0, -10], [13, 0, 1], [-10.5, 0, -17], [10.5, 0, -19.5], [-8.6, 0, -33.5], [8.8, 0, -34], [-9.5, 0, -44], [10, 0, -50],
      [-8, 0, -56.5], [8.5, 0, -57], [-9.5, 0, -68], [10.6, 0, -70], [-9.6, 0, -78], [11, 0, -84], [-8, 0, -90], [7, 0, -92],
    ]
    for (const [i, s] of spots.entries()) {
      if (compact && i % 2) continue
      tree(b, s, 4.6 + random() * 3, i % 3 ? '#5f8a3f' : '#86993f', random, compact ? 6 : 10)
    }
    // Дървена ограда край фермата
    for (const side of [-1, 1])
      for (let i = 0; i < 9; i += 1) {
        const x = side * (7.4 + i * 0)
        const z = 7 - i * 2.1
        b.box(0.11, 1.05 + random() * 0.08, 0.11, { at: [x, 0, z], rot: [0, 0, (random() - 0.5) * 0.06], round: 0.015, color: '#6c5140', surface: 'wood' })
        if (i < 8) for (const y of [0.42, 0.82]) b.box(0.04, 0.1, 2.15, { at: [x, y, z - 1.05], rot: [(random() - 0.5) * 0.03, 0, 0], color: '#7a5d49', surface: 'wood' })
      }
  })
}

export function buildYard(compact: boolean): BuiltPart[] {
  return buildParts((b) => {
    const random = seededRandom(77)
    b.plane(24, 30, { at: [0, -0.02, -86], rot: [-Math.PI / 2, 0, 0], color: '#7f9c48', surface: 'concrete', tile: 2.6, ao: 0 })
    // Плочи до къщата
    for (let i = 0; i < 9; i += 1)
      b.box(1.1 + random() * 0.2, 0.05, 0.72, { at: [(random() - 0.5) * 0.25, -0.02, -74.2 - i * 0.98], rot: [0, (random() - 0.5) * 0.14, 0], round: 0.02, color: i % 2 ? '#b3a798' : '#a69a8b', surface: 'concrete' })
    // Жив плет зад високата трева
    for (let i = 0; i < (compact ? 7 : 13); i += 1) {
      const radius = 0.66 + random() * 0.22
      const at: Vec3 = [HEDGE[0] + 1.35 + random() * 0.3, 0.55, -76.6 - i * (compact ? 1.45 : 0.78)]
      const color = i % 2 ? '#4f7d35' : '#5d8c3c'
      b.add(foliage(radius, i * 2.3, compact ? 2 : 3), { at, color, ao: 0.55 })
      crowns.push({ x: at[0], y: at[1], z: at[2], r: radius, color: new THREE.Color(color), hedge: true })
    }
    // Широките листа, на чиито върхове чакат кърлежите
    for (const { root, tip } of TICK_LEAVES) broadLeaf(b, root, tip, 0.2, '#8fb04a')
    for (let i = 0; i < (compact ? 8 : 20); i += 1) {
      const z = -2 + random() * 4.4
      const h = 0.25 + random() * 0.35
      const root: Vec3 = [-0.55 + random() * 0.5, 0, z]
      broadLeaf(b, root, [root[0] - 0.25 - random() * 0.35, h, z + (random() - 0.5) * 0.4], 0.09 + random() * 0.07, i % 2 ? '#6f963d' : '#83a644')
    }
    // Бяла ограда в дъното и вляво
    const picket = (x: number, z: number, ry: number) =>
      b.group([x, 0, z], [0, ry, 0], () => {
        b.extrude([[-0.045, 0], [0.045, 0], [0.045, 0.9], [0, 0.98], [-0.045, 0.9]], 0.022, { color: '#e9e2d8', surface: 'wood' })
      })
    const step = compact ? 0.32 : 0.19
    for (let z = -75; z > -94; z -= step) picket(-6.4, z, Math.PI / 2)
    for (const y of [0.28, 0.7]) b.box(0.03, 0.07, 19, { at: [-6.44, y, -84.5], color: '#ddd5ca', surface: 'wood' })
    // Пейка и цветя
    b.group([-4.9, 0, -79.2], [0, 1.3, 0], () => {
      for (const y of [0, 1, 2]) b.box(1.5, 0.035, 0.11, { at: [0, 0.44, -0.13 + y * 0.13], round: 0.01, color: '#9a6b45', surface: 'wood' })
      for (const y of [0, 1]) b.box(1.5, 0.11, 0.035, { at: [0, 0.6 + y * 0.15, -0.22], rot: [-0.12, 0, 0], round: 0.01, color: '#9a6b45', surface: 'wood' })
      for (const x of [-0.62, 0.62]) {
        b.box(0.05, 0.44, 0.38, { at: [x, 0, 0], round: 0.01, color: '#262322', surface: 'metal' })
        b.box(0.05, 0.42, 0.05, { at: [x, 0.42, -0.24], rot: [-0.12, 0, 0], round: 0.01, color: '#262322', surface: 'metal' })
      }
    })
    for (let i = 0; i < (compact ? 14 : 40); i += 1) {
      const x = -5.7 + random() * 1.3
      const z = -81 - random() * 7
      const h = 0.22 + random() * 0.2
      b.cylinder(0.006, 0.009, h, { at: [x, 0, z], segments: 5, color: '#55723a' })
      b.sphere(0.05 + random() * 0.02, { at: [x, h + 0.02, z], scale: [1, 0.6, 1], segments: 8, color: ['#c80f0f', '#f7f3ef', '#e9b84a'][i % 3], ao: 0.2 })
    }
  })
}

/** Трева: един InstancedMesh от тънки листа. */
export function buildGrass(count: number, tall: number, shadows: boolean): THREE.InstancedMesh {
  const random = seededRandom(9)
  const blade = new THREE.PlaneGeometry(0.021, 1, 1, 3)
  blade.translate(0, 0.5, 0)
  const p = blade.getAttribute('position')
  const shade = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i += 1) {
    const y = p.getY(i)
    shade.fill(0.28 + y * 0.72, i * 3, i * 3 + 3)
    p.setX(i, p.getX(i) * (1 - y * 0.92))
    p.setZ(i, y * y * 0.22)
  }
  blade.computeVertexNormals()
  blade.setAttribute('color', new THREE.BufferAttribute(shade, 3))
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide })
  const mesh = new THREE.InstancedMesh(blade, material, count + tall)
  const m = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const e = new THREE.Euler()
  const c = new THREE.Color()
  for (let i = 0; i < count + tall; i += 1) {
    const isTall = i >= count
    let x: number
    let z: number
    let h: number
    if (isTall) {
      x = HEDGE[0] + (random() - 0.45) * 1.5
      z = HEDGE[2] + 0.2 + (random() - 0.5) * 4.8
      h = 0.4 + random() * 0.55
    } else if (i % 3 === 0) {
      x = (random() > 0.5 ? 1 : -1) * (2.7 + random() ** 1.6 * 5)
      z = 7 - random() * 20
      h = 0.1 + random() * 0.2
    } else {
      x = (random() - 0.5) * 11
      z = -73.5 - random() * 17
      if (Math.abs(x) < 0.75 && z > -83) x += x < 0 ? -0.8 : 0.8
      h = 0.07 + random() * 0.12
    }
    e.set((random() - 0.5) * 0.4, random() * Math.PI * 2, (random() - 0.5) * 0.4)
    m.compose(new THREE.Vector3(x, -0.02, z), q.setFromEuler(e), new THREE.Vector3(1, h, h))
    mesh.setMatrixAt(i, m)
    c.set(random() > 0.35 ? '#7ba03f' : '#a5b757').offsetHSL(0, 0, (random() - 0.5) * 0.09)
    mesh.setColorAt(i, c)
  }
  mesh.receiveShadow = shadows
  mesh.frustumCulled = false
  return mesh
}
