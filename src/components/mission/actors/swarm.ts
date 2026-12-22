import * as THREE from 'three'

import { surfaces } from '../kit/surfaces'
import { clamp01, smooth } from '../timeline'
import { pestGeometry, type PestKind } from './pests'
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
    const a = Math.sin(stepT * 0.9 + p) * 0.6 + Math.sin(p * 3) * 0.4
    const b = Math.cos(stepT * 0.7 + p * 1.7) * 0.6 + Math.cos(p * 5) * 0.4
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

/** Гризачи около купчина зърно: стоят по края ѝ, гледат навътре и гризат. */
function nibbling(center: Vec3, radius: number): Place {
  return (i, time, out) => {
    const a = 2.5 + i * 0.78 + Math.sin(time * 0.35 + i * 2) * 0.09
    const r = radius + (i % 2) * 0.16
    out.pos.set(center[0] + Math.cos(a) * r, center[1], center[2] + Math.sin(a) * r)
    out.forward.set(center[0] - out.pos.x, 0.06 + Math.sin(time * 9 + i * 3) * 0.05, center[2] - out.pos.z).normalize()
    out.up.set(0, 1, 0)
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
  const n = (full: number) => (compact ? Math.ceil(full * 0.6) : full)
  const ants = n(34)
  return {
    mouse: { kind: 'mouse', count: 4, size: 0.24, place: nibbling([3.3, 0.01, farm + 0.6], 0.78), refuge: [6.4, 0.02, farm + 1.8] },
    roach: { kind: 'roach', count: n(11), size: 0.115, place: onPlane([2.93, 0.85, block + 4], [0, 1, 0], [0, 0, 1], 0.62, 0.62, 0.75), refuge: [3.2, 0.05, block + 3.8] },
    ant: {
      kind: 'ant',
      count: ants,
      size: 0.058,
      place: onTrail(
        [[3.46, 0.012, block - 5.1], [3.44, 0.012, block - 3.55], [3.515, 0.05, block - 3.5], [3.515, 0.925, block - 3.35], [3.75, 0.93, block - 3.1], [3.95, 0.93, block - 2.8]],
        [[0, 1, 0], [0, 1, 0], [-1, 0, 0], [0, 1, 0], [0, 1, 0]],
        ants,
        0.16,
      ),
      refuge: [3.5, 0.01, block - 5.1],
    },
    bedbug: { kind: 'bedbug', count: n(9), size: 0.062, place: onPlane([2.86, 0.552, home + 0.6], [0, 0, 1], [1, 0, 0], 0.55, 0.17, 0.35), refuge: [2.6, 0.42, home + 0.1] },
    flea: { kind: 'flea', count: n(10), size: 0.06, place: jumping([-2.2, 0.035, home - 2.35], 0.75), refuge: [-3.3, 0.03, home - 2.8] },
    tick: { kind: 'tick', count: n(6), size: 0.07, place: onPlane([hedge[0] - 0.5, 0.42, hedge[2] + 0.1], [0, 1, 0], [0, 0, 1], 0.24, 0.75, 0.22), refuge: [hedge[0] + 0.6, 0, hedge[2]] },
  }
}

export class Swarm {
  readonly mesh: THREE.InstancedMesh
  private spec: SwarmSpec
  private refuge: THREE.Vector3

  constructor(spec: SwarmSpec, shadows: boolean) {
    this.spec = spec
    this.refuge = new THREE.Vector3(...spec.refuge)
    this.mesh = new THREE.InstancedMesh(pestGeometry(spec.kind), surfaces().gloss, spec.count)
    this.mesh.castShadow = shadows
    this.mesh.frustumCulled = false
  }

  update(time: number, control: number) {
    const { spec, mesh } = this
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
      const s = spec.size * (0.85 + ((i * 7) % 5) * 0.075) * (1 - smooth(0.7, 1, k))
      m.scale(scaleV.setScalar(Math.max(1e-4, s))).setPosition(slot.pos)
      mesh.setMatrixAt(i, m)
    }
    mesh.instanceMatrix.needsUpdate = true
  }
}
