import * as THREE from 'three'

import { buildParts, type SceneBuilder } from '../kit/builder'
import { surfaces } from '../kit/surfaces'
import { clamp01, mix } from '../timeline'

/**
 * ДДД техник: бял гащеризон с логото, маска с филтри, очила, ръкавици и ботуши — като истинския екип.
 * Ръцете и краката се смятат с двузвенна обратна кинематика: позата задава къде са дланите и стъпалата,
 * а лактите и коленете си идват на място.
 */

export type PoseName = 'stand' | 'kneel' | 'place' | 'aim' | 'crouchAim' | 'light' | 'crouchLight' | 'wave' | 'proud'

/** [hipY, lean, twist, headPitch, headYaw, лява длан xyz, дясна длан xyz, ляво стъпало xz, дясно стъпало xz] */
type Pose = number[]

const POSES: Record<PoseName, Pose> = {
  stand: [0.93, 0.02, 0, 0, 0, 0.27, -0.03, 0.08, -0.27, -0.03, 0.08, 0.11, 0.03, -0.12, -0.02],
  proud: [0.94, -0.02, 0.06, -0.04, 0, 0.3, 0.12, 0.12, -0.27, -0.02, 0.1, 0.14, 0.03, -0.13, -0.02],
  wave: [0.94, 0, -0.05, -0.05, 0, 0.27, -0.02, 0.1, -0.42, 0.82, 0.14, 0.12, 0.02, -0.12, -0.01],
  kneel: [0.52, 0.42, 0, 0.3, 0, 0.13, 0.02, 0.5, -0.13, 0.02, 0.5, 0.13, 0.36, -0.11, -0.42],
  place: [0.5, 0.72, 0, 0.1, 0, 0.17, -0.02, 0.5, -0.17, -0.02, 0.5, 0.13, 0.36, -0.11, -0.42],
  aim: [0.9, 0.16, 0.1, 0.2, 0, 0.02, 0.2, 0.42, -0.2, 0.16, 0.26, 0.13, 0.2, -0.14, -0.16],
  crouchAim: [0.56, 0.3, 0.05, 0.22, 0, 0.06, 0.16, 0.44, -0.2, 0.14, 0.3, 0.14, 0.34, -0.12, -0.38],
  light: [0.92, 0.14, -0.1, 0.22, 0, 0.24, 0.12, 0.2, -0.14, 0.38, 0.42, 0.12, 0.14, -0.13, -0.12],
  crouchLight: [0.54, 0.22, -0.05, 0.05, 0, 0.18, 0.02, 0.36, -0.16, 0.34, 0.4, 0.14, 0.34, -0.12, -0.38],
}

const UPPER_ARM = 0.29
const FOREARM = 0.31
const THIGH = 0.44
const SHIN = 0.43
const ANKLE = 0.08
const DOWN = new THREE.Vector3(0, -1, 0)

const v1 = new THREE.Vector3()
const v2 = new THREE.Vector3()
const axis = new THREE.Vector3()
const upperDir = new THREE.Vector3()
const lowerDir = new THREE.Vector3()
const q1 = new THREE.Quaternion()
const q2 = new THREE.Quaternion()

/** Двузвенна IK: `from` и `goal` са в пространството на родителя, `pole` сочи накъде се сгъва ставата. */
function solve(upper: THREE.Object3D, lower: THREE.Object3D, a: number, b: number, goal: THREE.Vector3, pole: THREE.Vector3) {
  v1.copy(goal).sub(upper.position)
  const dist = Math.min(Math.max(v1.length(), Math.abs(a - b) + 0.02), (a + b) * 0.998)
  v1.normalize()
  axis.crossVectors(v1, pole).normalize()
  const angle = Math.acos(clamp01((a * a + dist * dist - b * b) / (2 * a * dist)))
  upperDir.copy(v1).applyAxisAngle(axis, angle)
  lowerDir.copy(v1).multiplyScalar(dist).addScaledVector(upperDir, -a).normalize()
  q1.setFromUnitVectors(DOWN, upperDir)
  q2.setFromUnitVectors(DOWN, lowerDir)
  upper.quaternion.copy(q1)
  lower.quaternion.copy(q1.invert().multiply(q2))
}

export type TechnicianOptions = {
  role: 'sprayer' | 'inspector'
  height: number
  glove: string
  skin: string
  logo: THREE.Texture
  shadows: boolean
}

const SUIT = '#e6e3df'
const SUIT_SEAM = '#cbc6c0'
const RED = '#c80f0f'
const BLACK = '#191716'

export class Technician {
  readonly root = new THREE.Group()
  /** Инструментът в дясната ръка — сочи към целта (+Z напред) */
  readonly tool = new THREE.Group()
  /** Върхът на инструмента: дюза или фенер */
  readonly tip = new THREE.Object3D()

  private body = new THREE.Group()
  private torso = new THREE.Group()
  private head = new THREE.Group()
  private arms: Array<{ upper: THREE.Group; lower: THREE.Group }> = []
  private legs: Array<{ upper: THREE.Group; lower: THREE.Group; foot: THREE.Group }> = []
  private pose: Pose = [...POSES.stand]
  private scale: number

  constructor(o: TechnicianOptions) {
    this.scale = o.height / 1.8
    this.root.scale.setScalar(this.scale)
    this.root.add(this.body)
    this.body.add(this.torso)

    this.attach(this.torso, o.shadows, (b) => {
      // Таз и трупът на гащеризона
      b.sphere(0.165, { at: [0, -0.01, 0], scale: [1.06, 0.78, 0.86], color: SUIT, surface: 'suit', ao: 0.1, tile: 0.5 })
      b.lathe(
        [[0, -0.04], [0.15, -0.03], [0.182, 0.03], [0.176, 0.1], [0.166, 0.16], [0.18, 0.2], [0.196, 0.3], [0.204, 0.4], [0.186, 0.47], [0.13, 0.525], [0.07, 0.56], [0, 0.57]],
        { scale: [1.05, 1, 0.76], color: SUIT, surface: 'suit', ao: 0.14, tile: 0.5 },
      )
      for (const s of [-1, 1]) b.sphere(0.088, { at: [s * 0.2, 0.455, 0], scale: [1, 0.95, 0.92], color: SUIT, surface: 'suit', ao: 0, tile: 0.5 })
      // Ластик на кръста, цип, яка
      b.lathe([[0.168, 0.145], [0.174, 0.155], [0.174, 0.175], [0.168, 0.185]], { scale: [1.06, 1, 0.77], color: SUIT_SEAM, surface: 'suit', ao: 0 })
      b.box(0.012, 0.44, 0.012, { at: [0, 0.08, 0.139], rot: [0.03, 0, 0], color: SUIT_SEAM, ao: 0 })
      b.lathe([[0.075, 0.53], [0.098, 0.54], [0.1, 0.585], [0.078, 0.6]], { color: SUIT, surface: 'suit', ao: 0.1 })
      if (o.role === 'sprayer') {
        // Гръбна пръскачка с презрамки
        b.box(0.35, 0.44, 0.19, { at: [0, 0.06, -0.255], round: 0.055, color: '#ece7df', surface: 'gloss' })
        b.box(0.37, 0.09, 0.21, { at: [0, 0.03, -0.255], round: 0.03, color: BLACK, surface: 'gloss' })
        b.cylinder(0.062, 0.066, 0.055, { at: [0, 0.495, -0.255], color: RED, surface: 'gloss' })
        b.box(0.022, 0.26, 0.01, { at: [0.13, 0.17, -0.353], color: '#c9c2b8', ao: 0 })
        for (const s of [-1, 1])
          b.tube([[s * 0.11, 0.42, -0.17], [s * 0.125, 0.55, -0.05], [s * 0.125, 0.5, 0.1], [s * 0.13, 0.32, 0.16], [s * 0.15, 0.12, 0.1], [s * 0.15, 0.08, -0.15]], 0.017, { color: BLACK, radial: 6, segments: 24, ao: 0 })
        b.tube([[-0.14, 0.08, -0.3], [-0.26, 0.0, -0.2], [-0.27, 0.0, 0.0], [-0.235, 0.05, 0.13]], 0.011, { color: BLACK, radial: 6, segments: 22, ao: 0 })
      } else {
        // Колан с калъф и джобове
        b.lathe([[0.176, 0.05], [0.186, 0.055], [0.186, 0.095], [0.176, 0.1]], { scale: [1.06, 1, 0.8], color: BLACK, ao: 0 })
        b.box(0.09, 0.12, 0.05, { at: [0.17, -0.02, 0.06], rot: [0, 0.9, 0], round: 0.015, color: BLACK })
        b.box(0.08, 0.1, 0.05, { at: [-0.18, -0.01, 0.03], rot: [0, -1.1, 0], round: 0.015, color: RED })
      }
    })

    const logoMaterial = new THREE.MeshStandardMaterial({ map: o.logo, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 })
    const addLogo = (size: number, at: [number, number, number], ry: number, rx = 0) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), logoMaterial)
      m.position.set(...at)
      m.rotation.set(rx, ry, 0)
      this.torso.add(m)
    }
    addLogo(0.135, [0.088, 0.35, 0.156], 0.36, -0.06)
    if (o.role === 'sprayer') addLogo(0.24, [-0.02, 0.29, -0.353], Math.PI)
    else addLogo(0.25, [0, 0.32, -0.163], Math.PI, 0)

    // Глава с качулка, очила и маска с филтри
    this.head.position.set(0, 0.565, 0.005)
    this.torso.add(this.head)
    this.attach(this.head, o.shadows, (b) => {
      b.cylinder(0.05, 0.056, 0.1, { at: [0, -0.02, 0], color: o.skin, ao: 0.4 })
      b.sphere(0.104, { at: [0, 0.145, 0.012], scale: [0.92, 1.16, 1], color: o.skin, segments: 26, ao: 0.1 })
      // Качулка с овален отвор за лицето (полюсът на сферата гледа напред)
      const OPEN = 0.93
      const shell = (r: number, open: number) => new THREE.SphereGeometry(r, 36, 24, 0, Math.PI * 2, open, Math.PI - open).rotateX(Math.PI / 2)
      const hoodAt = { at: [0, 0.148, -0.006] as [number, number, number], rot: [0.05, 0, 0] as [number, number, number], scale: [0.98, 1.16, 1.03] as [number, number, number] }
      b.add(shell(0.134, OPEN), { ...hoodAt, color: SUIT, surface: 'suit', ao: 0.12, tile: 0.4 })
      // Вътрешната страна на качулката
      const inner = shell(0.129, OPEN)
      const index = inner.index
      if (index)
        for (let i = 0; i < index.count; i += 3) {
          const keep = index.getX(i)
          index.setX(i, index.getX(i + 1))
          index.setX(i + 1, keep)
        }
      inner.computeVertexNormals()
      b.add(inner, { ...hoodAt, color: '#bdb8b2', ao: 0 })
      const rim = new THREE.TorusGeometry(0.132 * Math.sin(OPEN), 0.0075, 8, 44)
      rim.translate(0, 0, 0.132 * Math.cos(OPEN))
      b.add(rim, { ...hoodAt, color: SUIT, surface: 'suit', ao: 0 })
      // Вежди, очи, предпазни очила
      for (const s of [-1, 1]) {
        b.sphere(0.0135, { at: [s * 0.036, 0.168, 0.104], color: '#ffffff', segments: 10, ao: 0 })
        b.sphere(0.0075, { at: [s * 0.036, 0.167, 0.1145], color: '#2a1b14', segments: 8, ao: 0, surface: 'gloss' })
        b.box(0.036, 0.008, 0.012, { at: [s * 0.037, 0.189, 0.103], rot: [0, s * 0.25, s * -0.08], round: 0.003, color: '#33251d', ao: 0 })
      }
      b.tube([[-0.092, 0.175, 0.045], [-0.075, 0.203, 0.1], [0, 0.206, 0.127], [0.075, 0.203, 0.1], [0.092, 0.175, 0.045]], 0.006, { color: BLACK, radial: 6, ao: 0 })
      b.tube([[-0.092, 0.17, 0.045], [-0.075, 0.139, 0.102], [0, 0.146, 0.13], [0.075, 0.139, 0.102], [0.092, 0.17, 0.045]], 0.006, { color: BLACK, radial: 6, ao: 0 })
      const lens = new THREE.CylinderGeometry(0.129, 0.129, 0.056, 24, 1, true, -0.72, 1.44)
      b.add(lens, { at: [0, 0.174, 0.001], color: '#dfeaf0', surface: 'glass', ao: 0 })
      // Полумаска
      b.sphere(0.062, { at: [0, 0.092, 0.088], scale: [0.95, 0.95, 0.72], color: '#2b2827', segments: 20, ao: 0.2, surface: 'gloss' })
      b.cylinder(0.017, 0.02, 0.02, { at: [0, 0.088, 0.122], rot: [Math.PI / 2, 0, 0], color: '#55504d', ao: 0 })
      for (const s of [-1, 1]) {
        b.cylinder(0.034, 0.03, 0.03, { at: [s * 0.05, 0.08, 0.105], rot: [Math.PI / 2 - 0.1, 0, -s * 0.75], color: '#e9e4de', ao: 0, surface: 'gloss' })
        b.cylinder(0.027, 0.034, 0.008, { at: [s * 0.0705, 0.077, 0.1265], rot: [Math.PI / 2 - 0.1, 0, -s * 0.75], color: RED, ao: 0, surface: 'gloss' })
        b.tube([[s * 0.05, 0.1, 0.09], [s * 0.095, 0.12, 0.04]], 0.006, { color: BLACK, radial: 5, ao: 0 })
      }
    })

    for (const s of [1, -1]) {
      const upper = new THREE.Group()
      const lower = new THREE.Group()
      upper.position.set(s * 0.215, 0.455, 0)
      lower.position.set(0, -UPPER_ARM, 0)
      upper.add(lower)
      this.torso.add(upper)
      this.attach(upper, o.shadows, (b) => {
        b.lathe([[0, -0.34], [0.05, -0.325], [0.061, -0.28], [0.066, -0.15], [0.075, -0.03], [0.07, 0.04], [0.035, 0.075], [0, 0.08]], { color: SUIT, surface: 'suit', ao: 0.05, tile: 0.5 })
        b.lathe([[0.069, -0.165], [0.0725, -0.16], [0.074, -0.13], [0.071, -0.125]], { color: RED, ao: 0 })
      })
      this.attach(lower, o.shadows, (b) => {
        b.lathe([[0, -0.245], [0.044, -0.24], [0.05, -0.215], [0.057, -0.2], [0.06, -0.08], [0.06, 0], [0.04, 0.045], [0, 0.055]], { color: SUIT, surface: 'suit', ao: 0.05, tile: 0.5 })
        // Ръкавица
        b.lathe([[0.036, -0.275], [0.044, -0.25], [0.05, -0.2], [0.053, -0.195], [0.05, -0.19]], { color: o.glove, surface: 'gloss', ao: 0 })
        b.box(0.05, 0.085, 0.078, { at: [0, -0.352, 0.004], round: 0.022, color: o.glove, surface: 'gloss', ao: 0 })
        for (let f = 0; f < 4; f += 1)
          b.tube([[0, -0.335, -0.026 + f * 0.0195], [s * -0.012, -0.375, -0.026 + f * 0.0195], [s * -0.036, -0.383, -0.024 + f * 0.019], [s * -0.045, -0.357, -0.022 + f * 0.018]], 0.0105, { color: o.glove, surface: 'gloss', radial: 6, segments: 10, ao: 0 })
        b.tube([[0, -0.29, 0.034], [s * -0.03, -0.32, 0.048], [s * -0.044, -0.345, 0.034]], 0.0115, { color: o.glove, surface: 'gloss', radial: 6, segments: 8, ao: 0 })
      })
      this.arms.push({ upper, lower })
    }

    for (const s of [1, -1]) {
      const upper = new THREE.Group()
      const lower = new THREE.Group()
      const foot = new THREE.Group()
      upper.position.set(s * 0.095, -0.03, 0)
      lower.position.set(0, -THIGH, 0)
      foot.position.set(0, -SHIN, 0)
      upper.add(lower)
      lower.add(foot)
      this.body.add(upper)
      this.attach(upper, o.shadows, (b) => {
        b.lathe([[0, -0.51], [0.06, -0.495], [0.079, -0.45], [0.086, -0.3], [0.1, -0.1], [0.102, 0.0], [0.075, 0.07], [0, 0.09]], { color: SUIT, surface: 'suit', ao: 0.05, tile: 0.5 })
      })
      this.attach(lower, o.shadows, (b) => {
        b.lathe([[0.066, -0.25], [0.082, -0.245], [0.088, -0.215], [0.08, -0.14], [0.08, 0], [0.055, 0.05], [0, 0.065]], { color: SUIT, surface: 'suit', ao: 0.1, tile: 0.5 })
        b.lathe([[0.05, -0.43], [0.064, -0.4], [0.07, -0.26], [0.066, -0.235]], { color: BLACK, surface: 'gloss', ao: 0 })
      })
      this.attach(foot, o.shadows, (b) => {
        b.box(0.105, 0.09, 0.2, { at: [0, -0.066, -0.005], round: 0.04, color: BLACK, surface: 'gloss', ao: 0 })
        b.sphere(0.056, { at: [0, -0.03, 0.105], scale: [1, 0.72, 1.35], color: BLACK, surface: 'gloss', ao: 0 })
        b.box(0.106, 0.024, 0.262, { at: [0, -ANKLE, 0.036], round: 0.011, color: '#24201f', ao: 0 })
      })
      this.legs.push({ upper, lower, foot })
    }

    // Инструментът
    const right = this.arms[1].lower
    this.tool.position.set(0.012, -0.335, 0.01)
    right.add(this.tool)
    if (o.role === 'sprayer') {
      this.attach(this.tool, o.shadows, (b) => {
        b.box(0.03, 0.04, 0.17, { at: [0, -0.02, -0.02], round: 0.012, color: BLACK, surface: 'gloss', ao: 0 })
        b.box(0.012, 0.05, 0.05, { at: [0, -0.06, 0.02], round: 0.005, color: RED, ao: 0 })
        b.cylinder(0.0075, 0.0075, 0.62, { at: [0, 0, 0.06], rot: [Math.PI / 2, 0, 0], color: '#d5d0ca', surface: 'metal', ao: 0, segments: 10 })
        b.cylinder(0.009, 0.016, 0.05, { at: [0, 0, 0.67], rot: [Math.PI / 2, 0, 0], color: RED, surface: 'gloss', ao: 0, segments: 12 })
      })
      this.tip.position.set(0, 0, 0.73)
    } else {
      this.attach(this.tool, o.shadows, (b) => {
        b.cylinder(0.018, 0.018, 0.15, { at: [0, 0, -0.06], rot: [Math.PI / 2, 0, 0], color: BLACK, surface: 'metal', ao: 0 })
        b.cylinder(0.03, 0.02, 0.05, { at: [0, 0, 0.09], rot: [Math.PI / 2, 0, 0], color: BLACK, surface: 'metal', ao: 0 })
        b.cylinder(0.026, 0.026, 0.004, { at: [0, 0, 0.139], rot: [Math.PI / 2, 0, 0], color: '#fff6e0', surface: 'glow' })
      })
      this.tip.position.set(0, 0, 0.145)
    }
    this.tool.add(this.tip)
  }

  private attach(parent: THREE.Object3D, shadows: boolean, fn: (b: SceneBuilder) => void) {
    const materials = surfaces()
    for (const { surface, geometry } of buildParts(fn)) {
      const mesh = new THREE.Mesh(geometry, materials[surface])
      mesh.castShadow = shadows && surface !== 'glass' && surface !== 'glow'
      mesh.receiveShadow = shadows && surface !== 'glass' && surface !== 'glow'
      parent.add(mesh)
    }
  }

  /**
   * @param from/to/k   преливане между две пози
   * @param walk        0..1 колко „ходи“; phase — изминатият път в крачки (радиани)
   * @param target      накъде сочи инструментът (световни координати)
   */
  update(from: PoseName, to: PoseName, k: number, walk: number, phase: number, time: number, target: THREE.Vector3 | null, seed: number) {
    const a = POSES[from]
    const b = POSES[to]
    const p = this.pose
    for (let i = 0; i < p.length; i += 1) p[i] = mix(a[i], b[i], k)

    // Дишане и дребни движения, за да не стоят като статуи.
    const breath = Math.sin(time * 1.5 + seed)
    p[0] += breath * 0.004
    p[1] += breath * 0.008
    p[4] += Math.sin(time * 0.6 + seed * 2) * 0.1 * (1 - walk)
    const waving = (from === 'wave' ? 1 - k : 0) + (to === 'wave' ? k : 0)
    p[8] += Math.sin(time * 5.2) * 0.075 * waving

    // Крачка: стъпалата описват елипса, ръцете се люлеят обратно.
    const sin = Math.sin(phase)
    const cos = Math.cos(phase)
    const w = walk
    const hip = mix(p[0], 0.915 + Math.abs(cos) * 0.02, w)
    const lean = mix(p[1], 0.08, w)
    const twist = mix(p[2], sin * 0.12, w)

    this.body.position.set(0, hip, 0)
    this.torso.rotation.set(lean, twist, 0, 'YXZ')
    this.head.rotation.set(mix(p[3], -0.02, w), mix(p[4], -sin * 0.08, w), 0, 'YXZ')

    v2.set(0, -0.35, -1)
    const pole = v2
    const goal = new THREE.Vector3()
    goal.set(mix(p[5], 0.26, w), mix(p[6], 0.02, w), mix(p[7], 0.1 - sin * 0.2, w))
    solve(this.arms[0].upper, this.arms[0].lower, UPPER_ARM, FOREARM, goal, pole)
    goal.set(mix(p[8], -0.26, w), mix(p[9], 0.04, w), mix(p[10], 0.12 + sin * 0.2, w))
    solve(this.arms[1].upper, this.arms[1].lower, UPPER_ARM, FOREARM, goal, pole)

    const forward = new THREE.Vector3(0, 0.12, 1)
    for (let i = 0; i < 2; i += 1) {
      const s = i === 0 ? 1 : -1
      const x = mix(i === 0 ? p[11] : p[13], s * 0.09, w)
      const standZ = i === 0 ? p[12] : p[14]
      const stepZ = s * sin * 0.29
      const lift = Math.max(0, s * cos) * 0.13
      const heelUp = standZ < -0.3 ? 0.03 : 0
      goal.set(x, mix(ANKLE + heelUp, ANKLE + lift, w) - hip, mix(standZ, stepZ, w))
      const leg = this.legs[i]
      solve(leg.upper, leg.lower, THIGH, SHIN, goal, forward)
      // Стъпалото остава успоредно на пода (при коленичене — на пръсти).
      q1.copy(leg.upper.quaternion).multiply(leg.lower.quaternion).invert()
      leg.foot.quaternion.copy(q1)
      const toes = mix(standZ < -0.3 ? 0.95 : 0, Math.max(0, -stepZ) * 1.6, w)
      if (toes > 0) leg.foot.quaternion.multiply(q2.setFromAxisAngle(axis.set(1, 0, 0), toes))
    }

    this.root.updateMatrixWorld(true)
    if (target && w < 0.6) this.tool.lookAt(target)
    else {
      // При ходене инструментът сочи напред и надолу.
      v1.set(0, -0.55, 1).applyQuaternion(this.root.getWorldQuaternion(q1))
      this.tool.getWorldPosition(v2)
      this.tool.lookAt(v2.add(v1))
    }
    this.tool.updateMatrixWorld(true)
  }

  dispose() {
    this.root.traverse((node) => {
      if (node instanceof THREE.Mesh) node.geometry.dispose()
    })
  }
}
