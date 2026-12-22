import * as THREE from 'three'

import { buildParts, type SceneBuilder } from '../kit/builder'
import { surfaces } from '../kit/surfaces'
import { clamp01, mix } from '../timeline'
import { contactShadow } from './swarm'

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
const hoseEnd = new THREE.Vector3()
const HOSE_ROWS = 20
const HOSE_RING = 7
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

const SUIT = '#d3d9de'
const SUIT_SEAM = '#aab3ba'
/** Светлосинята лента на ципа, като на истинските гащеризони на екипа */
const ZIP = '#6fa3cf'
const RED = '#c80f0f'
const BLACK = '#191716'

/** Гъстота на плата: на телефон е наполовина */
let clothDetail = 34

/**
 * Плат: профил [радиус, височина] с меки диагонални гънки, по-дълбоки там, където ръкавът или крачолът се събира.
 * `folds` са местата (по височина), около които платът се набира.
 */
function cloth(profile: Array<[number, number]>, seed: number, depth: number, folds: number[] = []) {
  const curve = new THREE.CatmullRomCurve3(profile.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal')
  const rows = clothDetail
  const ring = clothDetail
  const pts = curve.getPoints(rows).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y))
  const g = new THREE.LatheGeometry(pts, ring)
  const pos = g.getAttribute('position')
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    const r = Math.hypot(x, z)
    if (r < 0.02) continue
    const a = Math.atan2(z, x)
    let gather = 0.35
    for (const f of folds) gather += Math.exp(-(((y - f) / 0.055) ** 2))
    const wave = Math.sin(y * 74 + Math.sin(a * 2 + seed) * 2.6 + seed) * 0.6 + Math.sin(y * 41 - a * 3 + seed * 2.1) * 0.5 + Math.sin(a * 5 + y * 23 + seed * 3.3) * 0.32
    const k = 1 + (wave * depth * Math.min(1.5, gather)) / r
    pos.setX(i, x * k)
    pos.setZ(i, z * k)
  }
  g.computeVertexNormals()
  // Първата и последната колона са едно и също място — общи нормали, за да няма видим шев.
  const n = g.getAttribute('normal')
  for (let j = 0; j <= rows; j += 1) {
    const b = ring * (rows + 1) + j
    v1.set(n.getX(j) + n.getX(b), n.getY(j) + n.getY(b), n.getZ(j) + n.getZ(b)).normalize()
    n.setXYZ(j, v1.x, v1.y, v1.z)
    n.setXYZ(b, v1.x, v1.y, v1.z)
  }
  return g
}

/** Материалът на гащеризона: контурът потъмнява леко, затова белият силует се чете и пред светла стена. */
let suit: THREE.MeshStandardMaterial | null = null
function suitMaterial() {
  if (suit) return suit
  suit = (surfaces().suit as THREE.MeshStandardMaterial).clone()
  suit.roughness = 0.74
  suit.bumpScale = 1.6
  suit.envMapIntensity = 0.8
  suit.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `float facing = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
      outgoingLight *= mix(vec3(0.5, 0.56, 0.64), vec3(1.0), smoothstep(0.0, 0.62, facing));
      #include <opaque_fragment>`,
    )
  }
  return suit
}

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
  private shade: THREE.Mesh
  /** Маркучът от резервоара до пръскачката, в пространството на трупа */
  private hose: THREE.Mesh | null = null

  constructor(o: TechnicianOptions) {
    this.scale = o.height / 1.8
    clothDetail = o.shadows ? 34 : 22
    this.root.scale.setScalar(this.scale)
    this.root.add(this.body)
    this.body.add(this.torso)
    // Мека сянка под краката: на телефон няма истински сенки, а без нея фигурите „висят“.
    this.shade = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 1.15).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: contactShadow(), transparent: true, opacity: o.shadows ? 0.42 : 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }),
    )
    this.shade.position.y = 0.014
    this.root.add(this.shade)

    this.attach(this.torso, o.shadows, (b) => {
      // Таз и трупът на гащеризона
      const torso = cloth(
        [[0, -0.115], [0.1, -0.11], [0.166, -0.07], [0.186, 0.0], [0.188, 0.07], [0.176, 0.12], [0.164, 0.155], [0.176, 0.19], [0.196, 0.27], [0.208, 0.36], [0.2, 0.43], [0.16, 0.495], [0.1, 0.54], [0.06, 0.56], [0, 0.565]],
        o.role === 'sprayer' ? 1.4 : 4.2,
        0.0052,
        [0.06, 0.155, 0.24],
      )
      b.add(torso, { scale: [1.06, 1, 0.76], color: SUIT, surface: 'suit', ao: 0.16, tile: 0.5 })
      for (const s of [-1, 1]) b.sphere(0.086, { at: [s * 0.176, 0.452, 0], scale: [1.15, 0.82, 0.95], color: SUIT, surface: 'suit', ao: 0, tile: 0.5, segments: 22 })
      // Набран ластик на кръста, капак на ципа с лента, яка
      b.lathe([[0.166, 0.14], [0.171, 0.146], [0.166, 0.152], [0.171, 0.158], [0.166, 0.164], [0.171, 0.17], [0.166, 0.176]], { scale: [1.06, 1, 0.78], color: SUIT_SEAM, surface: 'suit', ao: 0 })
      b.tube([[0, -0.04, 0.148], [0, 0.06, 0.15], [0, 0.155, 0.135], [0, 0.26, 0.153], [0, 0.36, 0.16], [0, 0.45, 0.142], [0, 0.53, 0.088]], 0.015, { scale: [1.15, 1, 1], color: SUIT, surface: 'suit', radial: 8, segments: 26, ao: 0 })
      b.tube([[0.008, -0.04, 0.16], [0.008, 0.06, 0.163], [0.008, 0.155, 0.149], [0.008, 0.26, 0.166], [0.008, 0.36, 0.174], [0.008, 0.45, 0.155], [0.008, 0.53, 0.1]], 0.0046, { color: ZIP, radial: 6, segments: 26, ao: 0 })
      b.box(0.012, 0.026, 0.006, { at: [0.008, 0.49, 0.133], round: 0.002, color: '#8d969d', surface: 'metal', ao: 0 })
      b.lathe([[0.075, 0.52], [0.1, 0.53], [0.106, 0.56], [0.1, 0.592], [0.08, 0.6]], { color: SUIT, surface: 'suit', ao: 0.1 })
      if (o.role === 'sprayer') {
        // Гръбна пръскачка с презрамки
        b.box(0.36, 0.4, 0.17, { at: [0, 0.09, -0.262], round: 0.07, color: '#f2efe6', surface: 'gloss', ao: 0.12 })
        b.box(0.3, 0.2, 0.19, { at: [0, 0.12, -0.268], round: 0.05, color: '#e7e3d8', surface: 'gloss', ao: 0 })
        b.box(0.385, 0.1, 0.205, { at: [0, 0.015, -0.26], round: 0.035, color: '#26292c', surface: 'gloss', ao: 0 })
        b.box(0.4, 0.028, 0.225, { at: [0, 0.108, -0.262], round: 0.012, color: RED, surface: 'gloss', ao: 0 })
        // Прозорче за нивото, капачка, лост на помпата
        b.box(0.024, 0.24, 0.012, { at: [0.135, 0.17, -0.35], round: 0.005, color: '#7fb4d6', surface: 'gloss', ao: 0 })
        for (let k = 0; k < 5; k += 1) b.box(0.016, 0.004, 0.004, { at: [0.108, 0.2 + k * 0.045, -0.353], color: '#7b7f82', ao: 0 })
        b.cylinder(0.07, 0.075, 0.03, { at: [0, 0.485, -0.262], color: '#26292c', surface: 'gloss' })
        b.cylinder(0.066, 0.07, 0.045, { at: [0, 0.512, -0.262], color: RED, surface: 'gloss', segments: 14 })
        b.tube([[0.2, 0.07, -0.25], [0.245, 0.1, -0.16], [0.25, 0.12, -0.02], [0.25, 0.13, 0.1]], 0.011, { color: '#5d6266', surface: 'metal', radial: 7, segments: 16, ao: 0 })
        for (const s of [-1, 1])
          b.tube([[s * 0.12, 0.42, -0.17], [s * 0.14, 0.545, -0.05], [s * 0.15, 0.49, 0.095], [s * 0.16, 0.32, 0.142], [s * 0.168, 0.13, 0.11], [s * 0.155, 0.08, -0.15]], 0.019, { color: '#2b2f33', radial: 8, segments: 24, ao: 0 })
        for (const s of [-1, 1]) b.box(0.05, 0.03, 0.014, { at: [s * 0.16, 0.33, 0.158], rot: [0, s * 0.5, 0], round: 0.005, color: '#6b7176', surface: 'metal', ao: 0 })
      } else {
        // Колан с калъф и джобове
        b.lathe([[0.176, 0.05], [0.186, 0.055], [0.186, 0.095], [0.176, 0.1]], { scale: [1.06, 1, 0.8], color: BLACK, ao: 0 })
        b.box(0.055, 0.04, 0.012, { at: [0, 0.055, 0.152], round: 0.006, color: '#aeb4b8', surface: 'metal', ao: 0 })
        b.box(0.11, 0.13, 0.06, { at: [0.178, -0.035, 0.05], rot: [0, 1.0, 0], round: 0.018, color: '#2b2f33' })
        b.box(0.114, 0.05, 0.064, { at: [0.18, 0.05, 0.051], rot: [0, 1.0, 0], round: 0.016, color: '#3c4247' })
        b.box(0.1, 0.12, 0.055, { at: [-0.186, -0.03, 0.03], rot: [0, -1.15, 0], round: 0.018, color: RED })
        b.box(0.104, 0.045, 0.058, { at: [-0.188, 0.05, 0.03], rot: [0, -1.15, 0], round: 0.014, color: '#960d0d' })
      }
    })

    const logoMaterial = new THREE.MeshStandardMaterial({ map: o.logo, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 })
    const addLogo = (size: number, at: [number, number, number], ry: number, rx = 0) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), logoMaterial)
      m.position.set(...at)
      m.rotation.set(rx, ry, 0)
      this.torso.add(m)
    }
    if (o.role === 'sprayer') addLogo(0.118, [0.076, 0.35, 0.171], 0.26, -0.06)
    else addLogo(0.15, [0.098, 0.35, 0.166], 0.36, -0.06)
    if (o.role === 'sprayer') addLogo(0.19, [-0.025, 0.225, -0.366], Math.PI)
    else addLogo(0.25, [0, 0.33, -0.168], Math.PI, 0)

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
      upper.position.set(s * 0.208, 0.45, 0)
      lower.position.set(0, -UPPER_ARM, 0)
      upper.add(lower)
      this.torso.add(upper)
      this.attach(upper, o.shadows, (b) => {
        b.add(cloth([[0, -0.35], [0.045, -0.34], [0.066, -0.29], [0.067, -0.2], [0.071, -0.12], [0.075, -0.03], [0.066, 0.035], [0.035, 0.062], [0, 0.066]], s * 2 + (o.role === 'sprayer' ? 0 : 5), 0.0042, [-0.27, -0.02]), { color: SUIT, surface: 'suit', ao: 0.05, tile: 0.5 })
        b.lathe([[0.07, -0.172], [0.0765, -0.166], [0.079, -0.128], [0.074, -0.12]], { color: RED, ao: 0 })
      })
      this.attach(lower, o.shadows, (b) => {
        b.add(cloth([[0, -0.235], [0.04, -0.232], [0.05, -0.215], [0.066, -0.185], [0.066, -0.1], [0.067, -0.01], [0.045, 0.045], [0, 0.056]], s * 3 + 1.7, 0.0044, [-0.17, 0]), { color: SUIT, surface: 'suit', ao: 0.05, tile: 0.5 })
        // Ръкавица
        b.lathe([[0.034, -0.285], [0.041, -0.262], [0.05, -0.225], [0.0595, -0.192], [0.062, -0.186], [0.058, -0.182]], { color: o.glove, surface: 'gloss', ao: 0 })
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
        b.add(cloth([[0, -0.515], [0.06, -0.5], [0.088, -0.45], [0.09, -0.34], [0.094, -0.22], [0.104, -0.1], [0.108, 0.0], [0.078, 0.07], [0, 0.092]], s * 1.3 + 2, 0.0058, [-0.42, -0.04]), { color: SUIT, surface: 'suit', ao: 0.05, tile: 0.5 })
      })
      this.attach(lower, o.shadows, (b) => {
        b.add(cloth([[0.06, -0.262], [0.082, -0.262], [0.096, -0.235], [0.093, -0.19], [0.085, -0.12], [0.086, -0.02], [0.06, 0.05], [0, 0.068]], s * 2.2 + 3, 0.0062, [-0.2, -0.01]), { color: SUIT, surface: 'suit', ao: 0.12, tile: 0.5 })
        b.lathe([[0.05, -0.43], [0.062, -0.4], [0.066, -0.33], [0.073, -0.27], [0.078, -0.262], [0.078, -0.248], [0.068, -0.24]], { color: BLACK, surface: 'gloss', ao: 0 })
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
        b.cylinder(0.021, 0.021, 0.16, { at: [0, 0, -0.07], rot: [Math.PI / 2, 0, 0], color: BLACK, surface: 'metal', ao: 0 })
        b.cylinder(0.038, 0.022, 0.055, { at: [0, 0, 0.085], rot: [Math.PI / 2, 0, 0], color: BLACK, surface: 'metal', ao: 0 })
        b.cylinder(0.034, 0.034, 0.004, { at: [0, 0, 0.139], rot: [Math.PI / 2, 0, 0], color: '#fff6e0', surface: 'glow' })
      })
      this.tip.position.set(0, 0, 0.145)
    }
    this.tool.add(this.tip)
    if (o.role === 'sprayer') {
      const g = new THREE.BufferGeometry()
      const n = HOSE_ROWS * HOSE_RING
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
      g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
      const index: number[] = []
      for (let i = 0; i < HOSE_ROWS - 1; i += 1)
        for (let j = 0; j < HOSE_RING; j += 1) {
          const a = i * HOSE_RING + j
          const b = i * HOSE_RING + ((j + 1) % HOSE_RING)
          index.push(a, b, a + HOSE_RING, b, b + HOSE_RING, a + HOSE_RING)
        }
      g.setIndex(index)
      this.hose = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#23272b', roughness: 0.4, side: THREE.DoubleSide }))
      this.hose.frustumCulled = false
      this.hose.castShadow = o.shadows
      this.torso.add(this.hose)
    }
  }

  /** Маркуч: от дъното на резервоара край хълбока до дръжката на пръскачката. */
  private updateHose() {
    if (!this.hose) return
    this.hose.visible = this.tool.visible
    if (!this.hose.visible) return
    const end = this.tool.localToWorld(hoseEnd.set(0, -0.02, -0.08))
    this.torso.worldToLocal(end)
    const pos = this.hose.geometry.getAttribute('position') as THREE.BufferAttribute
    const nor = this.hose.geometry.getAttribute('normal') as THREE.BufferAttribute
    const p0 = [-0.17, 0.05, -0.27]
    const p1 = [-0.46, -0.24, -0.2]
    const p2 = [end.x - 0.12, end.y - 0.34, end.z - 0.16]
    const p3 = [end.x, end.y, end.z]
    const at = (k: number, c: number) => {
      const m = 1 - k
      return m * m * m * p0[c] + 3 * m * m * k * p1[c] + 3 * m * k * k * p2[c] + k * k * k * p3[c]
    }
    for (let i = 0; i < HOSE_ROWS; i += 1) {
      const k = i / (HOSE_ROWS - 1)
      const a = Math.max(0, k - 0.02)
      const b = Math.min(1, k + 0.02)
      v1.set(at(b, 0) - at(a, 0), at(b, 1) - at(a, 1), at(b, 2) - at(a, 2)).normalize()
      upperDir.crossVectors(v1, DOWN).normalize()
      lowerDir.crossVectors(v1, upperDir)
      for (let j = 0; j < HOSE_RING; j += 1) {
        const w = (j / HOSE_RING) * Math.PI * 2
        axis.copy(upperDir).multiplyScalar(Math.cos(w)).addScaledVector(lowerDir, Math.sin(w))
        const n = i * HOSE_RING + j
        nor.setXYZ(n, axis.x, axis.y, axis.z)
        pos.setXYZ(n, at(k, 0) + axis.x * 0.0115, at(k, 1) + axis.y * 0.0115, at(k, 2) + axis.z * 0.0115)
      }
    }
    pos.needsUpdate = nor.needsUpdate = true
  }

  private attach(parent: THREE.Object3D, shadows: boolean, fn: (b: SceneBuilder) => void) {
    const materials = surfaces()
    for (const { surface, geometry } of buildParts(fn)) {
      const mesh = new THREE.Mesh(geometry, surface === 'suit' ? suitMaterial() : materials[surface])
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
    this.updateHose()
    this.shade.position.z = mix((p[12] + p[14]) / 2, 0, w)
  }

  dispose() {
    this.root.traverse((node) => {
      if (node instanceof THREE.Mesh) node.geometry.dispose()
    })
  }
}
