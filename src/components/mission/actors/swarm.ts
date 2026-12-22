import * as THREE from 'three'

import { clamp01, smooth } from '../timeline'
import { pestGeometry, pestMaterial, type PestKind } from './pests'
import type { Vec3 } from '../kit/builder'

/**
 * Малка група вредители на едно място. progress: 0 = спокойно се движат, 1 = прибрани/контролирани.
 * Всяка група е един InstancedMesh.
 */
type Place = (i: number, time: number, out: { pos: THREE.Vector3; forward: THREE.Vector3; up: THREE.Vector3 }) => void

const m = new THREE.Matrix4()
const right = new THREE.Vector3()
const scaleV = new THREE.Vector3()
const slot = { pos: new THREE.Vector3(), forward: new THREE.Vector3(), up: new THREE.Vector3() }
const next = { pos: new THREE.Vector3(), forward: new THREE.Vector3(), up: new THREE.Vector3() }

/** Обикаляне по плоскост: начало, две оси и нормала. */
function onPlane(origin: Vec3, u: Vec3, v: Vec3, spreadU: number, spreadV: number, speed: number): Place {
  const o = new THREE.Vector3(...origin)
  const uu = new THREE.Vector3(...u)
  const vv = new THREE.Vector3(...v)
  const n = new THREE.Vector3().crossVectors(uu, vv).normalize()
  const point = (i: number, time: number, target: THREE.Vector3) => {
    const p = i * 2.399
    // Тръгват и спират, вместо да се плъзгат равномерно.
    const k = time * speed + i * 1.7
    const stepT = Math.floor(k) + smooth(0.45, 1, k - Math.floor(k))
    // Всеки си има свое място (равномерно разпределено) и обикаля около него — не се трупат едно върху друго.
    const a = (((i * 0.7549 + 0.35) % 1) * 2 - 1) * 0.78 + Math.sin(stepT * 0.9 + p) * 0.22
    const b = (((i * 0.5698 + 0.6) % 1) * 2 - 1) * 0.78 + Math.cos(stepT * 0.7 + p * 1.7) * 0.22
    return target.copy(o).addScaledVector(uu, a * spreadU).addScaledVector(vv, b * spreadV)
  }
  return (i, time, out) => {
    point(i, time, out.pos)
    point(i, time + 0.06, next.pos)
    out.forward.copy(next.pos).sub(out.pos)
    if (out.forward.lengthSq() < 1e-7) {
      const h = i * 2.1
      out.forward.copy(uu).multiplyScalar(Math.cos(h)).addScaledVector(vv, Math.sin(h))
    }
    out.forward.normalize()
    out.up.copy(n)
  }
}

/** Върволица по начупена линия (мравки). normals — „нагоре“ за всеки отсек. */
function onTrail(points: Vec3[], normals: Vec3[], count: number, speed: number): Place {
  const p = points.map((q) => new THREE.Vector3(...q))
  const n = normals.map((q) => new THREE.Vector3(...q))
  const len: number[] = []
  let total = 0
  for (let i = 0; i < p.length - 1; i += 1) {
    len.push(p[i].distanceTo(p[i + 1]))
    total += len[i]
  }
  return (i, time, out) => {
    const back = i % 3 === 0
    let s = ((i / count) * total + time * speed * (back ? -1 : 1)) % total
    if (s < 0) s += total
    let k = 0
    while (k < len.length - 1 && s > len[k]) {
      s -= len[k]
      k += 1
    }
    out.forward.copy(p[k + 1]).sub(p[k]).normalize()
    right.crossVectors(n[k], out.forward)
    out.pos.copy(p[k]).addScaledVector(out.forward, s).addScaledVector(right, (back ? 0.022 : -0.022) + Math.sin(i * 7.3 + time * 2) * 0.006)
    if (back) out.forward.negate()
    out.up.copy(n[k])
  }
}

/** Подскачане по килима (бълхи). */
function jumping(origin: Vec3, spread: number): Place {
  const hash = (a: number) => {
    const s = Math.sin(a * 127.1) * 43758.5453
    return s - Math.floor(s)
  }
  return (i, time, out) => {
    const k = time * (0.45 + hash(i) * 0.3) + hash(i + 9) * 10
    const hop = Math.floor(k)
    const f = smooth(0.72, 1, k - hop)
    const spot = (h: number) => [(hash(h * 3.1 + i * 17) - 0.5) * spread * 2, (hash(h * 5.7 + i * 11) - 0.5) * spread * 1.4]
    const [ax, az] = spot(hop)
    const [bx, bz] = spot(hop + 1)
    out.pos.set(origin[0] + ax + (bx - ax) * f, origin[1] + Math.sin(f * Math.PI) * 0.3, origin[2] + az + (bz - az) * f)
    out.forward.set(bx - ax, 0, bz - az).normalize()
    out.up.set(0, 1, 0)
  }
}

/** Гризачи край разсипаното зърно: полупрофил към камерата, за да се познават по силуета. */
function nibbling(center: Vec3, spots: Array<[x: number, z: number, heading: number]>): Place {
  return (i, time, out) => {
    const [x, z, heading] = spots[i % spots.length]
    const h = heading + Math.sin(time * 0.5 + i * 2) * 0.1
    out.pos.set(center[0] + x, center[1], center[2] + z)
    out.forward.set(Math.sin(h), 0.03 + Math.sin(time * 8 + i * 3) * 0.035, Math.cos(h)).normalize()
    out.up.set(0, 1, 0)
  }
}

/** Кърлежи по върховете на широки листа: чакат, като леко местят тялото си. */
function questing(spots: Array<{ at: Vec3; up: Vec3; heading: number }>): Place {
  return (i, time, out) => {
    const { at, up, heading } = spots[i % spots.length]
    const h = heading + Math.sin(time * 0.6 + i * 1.9) * 0.18
    out.up.set(...up).normalize()
    out.pos.set(...at).addScaledVector(out.up, 0.004)
    out.forward.set(Math.sin(h), 0, Math.cos(h))
    out.forward.addScaledVector(out.up, -out.forward.dot(out.up)).normalize()
  }
}

export type SwarmSpec = {
  kind: PestKind
  count: number
  size: number
  place: Place
  /** Накъде се прибират при третиране */
  refuge: Vec3
}

export function swarmSpecs(farm: number, block: number, home: number, hedge: Vec3, compact: boolean): Record<PestKind, SwarmSpec> {
  const n = (full: number) => (compact ? Math.ceil(full * 0.7) : full)
  const ants = n(15)
  return {
    mouse: {
      kind: 'mouse',
      count: 4,
      size: 0.5,
      place: nibbling([3.3, 0.012, farm + 0.6], [[-0.92, 0.52, 1.35], [-0.35, 1.02, 2.3], [-1.18, -0.12, 0.75], [0.52, 0.98, -1.9]]),
      refuge: [6.4, 0.02, farm + 1.8],
    },
    roach: { kind: 'roach', count: n(9), size: 0.26, place: onPlane([2.9, 0.86, block + 4], [0, 1, 0], [0, 0, 1], 0.6, 0.55, 0.5), refuge: [3.2, 0.05, block + 3.8] },
    ant: {
      kind: 'ant',
      count: ants,
      size: 0.165,
      place: onTrail(
        [[3.3, 0.012, block - 5.1], [3.28, 0.012, block - 3.6], [3.515, 0.05, block - 3.45], [3.515, 0.925, block - 3.3], [3.7, 0.93, block - 3.1], [3.95, 0.93, block - 2.7]],
        [[0, 1, 0], [0, 1, 0], [-1, 0, 0], [0, 1, 0], [0, 1, 0]],
        ants,
        0.11,
      ),
      refuge: [3.4, 0.01, block - 5.1],
    },
    bedbug: { kind: 'bedbug', count: n(8), size: 0.2, place: onPlane([2.88, 0.553, home + 0.62], [0, 0, 1], [1, 0, 0], 0.52, 0.17, 0.25), refuge: [2.6, 0.42, home + 0.1] },
    flea: { kind: 'flea', count: n(8), size: 0.215, place: jumping([-2.2, 0.035, home - 2.35], 0.72), refuge: [-3.3, 0.03, home - 2.8] },
    tick: { kind: 'tick', count: TICK_LEAVES.length, size: 0.17, place: questing(TICK_LEAVES.map(({ tip, up, heading }) => ({ at: [hedge[0] + tip[0], tip[1], hedge[2] + tip[2]], up, heading }))), refuge: [hedge[0] + 0.6, 0, hedge[2]] },
  }
}

/** Широките листа в двора, на които стоят кърлежите (спрямо HEDGE). Листата ги строи outdoors.ts. */
export const TICK_LEAVES: Array<{ root: Vec3; tip: Vec3; up: Vec3; heading: number }> = [
  { root: [-0.35, 0, 0.5], tip: [-0.78, 0.66, 0.62], up: [-0.42, 0.86, 0.3], heading: -1.1 },
  { root: [-0.4, 0, -0.1], tip: [-0.72, 0.9, 0.0], up: [-0.45, 0.84, 0.3], heading: 0.9 },
  { root: [-0.45, 0, 1.1], tip: [-0.95, 0.42, 1.22], up: [-0.4, 0.86, 0.32], heading: -0.5 },
  { root: [-0.4, 0, -0.75], tip: [-0.86, 0.58, -0.62], up: [-0.42, 0.86, 0.28], heading: 2.0 },
]

/** Мека контактна сянка: еднаква на телефон и десктоп, за да „стъпват“ на повърхността. */
let blob: THREE.Texture | null = null
export function contactShadow(): THREE.Texture {
  if (blob) return blob
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32)
    g.addColorStop(0, 'rgba(30,22,18,1)')
    g.addColorStop(0.45, 'rgba(30,22,18,0.62)')
    g.addColorStop(1, 'rgba(30,22,18,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
  }
  blob = new THREE.CanvasTexture(canvas)
  blob.colorSpace = THREE.SRGBColorSpace
  return blob
}

export class Swarm {
  readonly root = new THREE.Group()
  private mesh: THREE.InstancedMesh
  private shade: THREE.InstancedMesh
  private spec: SwarmSpec
  private refuge: THREE.Vector3

  constructor(spec: SwarmSpec, shadows: boolean) {
    this.spec = spec
    this.refuge = new THREE.Vector3(...spec.refuge)
    this.mesh = new THREE.InstancedMesh(pestGeometry(spec.kind), new THREE.MeshStandardMaterial(pestMaterial(spec.kind)), spec.count)
    this.mesh.castShadow = shadows
    this.mesh.frustumCulled = false
    const quad = new THREE.PlaneGeometry(0.95, 1.5).rotateX(-Math.PI / 2)
    this.shade = new THREE.InstancedMesh(quad, new THREE.MeshBasicMaterial({ map: contactShadow(), transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), spec.count)
    this.shade.frustumCulled = false
    this.root.add(this.shade, this.mesh)
  }

  update(time: number, control: number) {
    const { spec, mesh, shade } = this
    for (let i = 0; i < spec.count; i += 1) {
      spec.place(i, time, slot)
      const k = clamp01(control * 1.5 - (i / spec.count) * 0.5)
      if (k > 0) {
        slot.pos.lerp(this.refuge, k * k)
        next.pos.copy(this.refuge).sub(slot.pos)
        next.pos.addScaledVector(slot.up, -next.pos.dot(slot.up))
        if (next.pos.lengthSq() > 1e-4) slot.forward.lerp(next.pos.normalize(), smooth(0, 0.15, k)).normalize()
      }
      right.crossVectors(slot.up, slot.forward).normalize()
      slot.forward.crossVectors(right, slot.up)
      m.makeBasis(right, slot.up, slot.forward)
      const s = spec.size * (i === 0 ? 1.2 : 0.82 + ((i * 7) % 5) * 0.06) * (1 - smooth(0.7, 1, k))
      m.scale(scaleV.setScalar(Math.max(1e-4, s))).setPosition(slot.pos)
      mesh.setMatrixAt(i, m)
      // Подскочилата бълха оставя сянката си на килима, по-малка и на място.
      if (spec.kind === 'flea') m.scale(scaleV.setScalar(Math.max(0.2, 1 - (slot.pos.y - 0.035) * 2.4))).setPosition(slot.pos.x, 0.036, slot.pos.z)
      shade.setMatrixAt(i, m)
    }
    mesh.instanceMatrix.needsUpdate = shade.instanceMatrix.needsUpdate = true
  }
}
