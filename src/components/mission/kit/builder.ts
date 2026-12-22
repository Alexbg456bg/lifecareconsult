import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

import type { Surface } from './surfaces'

/**
 * Общ строител за 3D средите на „Услуги“.
 *
 * Всичко, построено с един SceneBuilder, се слива в ЕДНА геометрия за всеки материал („surface“),
 * а цветът е във върховете. Така цяла стая с стотици предмети се рисува с 5–8 draw call-а.
 *
 * Единици: метри. y нагоре. Подът е y = 0.
 * `at` е ДОЛНИЯТ център за box / cylinder / lathe и центърът за sphere / plane / add.
 * tube и extrude ползват собствените си точки, `at` само ги измества.
 */

export type Vec3 = [number, number, number]

export type PartOptions = {
  at?: Vec3
  /** Ойлерови ъгли в радиани (XYZ) около `at` */
  rot?: Vec3
  scale?: number | Vec3
  color?: string
  surface?: Surface
  /** Потъмняване към основата на детайла, 0..1 (имитира мека сянка на контакта). По подразбиране 0.22 */
  ao?: number
  /** Размер на текстурата: колко метра покрива едно повторение. По подразбиране 1 */
  tile?: number
}

export type BuiltPart = { surface: Surface; geometry: THREE.BufferGeometry }

const tmpColor = new THREE.Color()

/** Детерминиран генератор (mulberry32) — еднаква сцена при всяко зареждане. */
export function seededRandom(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const toScale = (s: number | Vec3 | undefined) =>
  s === undefined ? new THREE.Vector3(1, 1, 1) : typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s)

export class SceneBuilder {
  private buckets = new Map<Surface, THREE.BufferGeometry[]>()
  private stack: THREE.Matrix4[] = [new THREE.Matrix4()]

  /** Кутия с леко заоблени ръбове (round = радиус в метри; 0 = остри ръбове, най-евтино). */
  box(w: number, h: number, d: number, o: PartOptions & { round?: number } = {}) {
    const max = Math.min(w, h, d) / 2
    const r = Math.min(o.round ?? 0, max * 0.98)
    const g = r > 0 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d)
    g.translate(0, h / 2, 0)
    return this.add(g, o)
  }

  cylinder(rTop: number, rBottom: number, h: number, o: PartOptions & { segments?: number; open?: boolean } = {}) {
    const g = new THREE.CylinderGeometry(rTop, rBottom, h, o.segments ?? 20, 1, o.open ?? false)
    g.translate(0, h / 2, 0)
    return this.add(g, o)
  }

  sphere(r: number, o: PartOptions & { segments?: number } = {}) {
    const s = o.segments ?? 18
    return this.add(new THREE.SphereGeometry(r, s, Math.round(s * 0.7)), o)
  }

  /** Ротационно тяло: профил [радиус, височина] отдолу нагоре. */
  lathe(profile: Array<[number, number]>, o: PartOptions & { segments?: number } = {}) {
    return this.add(new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), o.segments ?? 28), o)
  }

  /** Тръба/кабел през точките. */
  tube(points: Vec3[], radius: number, o: PartOptions & { segments?: number; radial?: number; tension?: number } = {}) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', o.tension ?? 0.5)
    return this.add(new THREE.TubeGeometry(curve, o.segments ?? points.length * 6, radius, o.radial ?? 8), o)
  }

  /** Екструдиран 2D контур (x, y) с дебелина depth по z, центрирана около z = 0. Дупки: прозорци, врати. */
  extrude(outline: Array<[number, number]>, depth: number, o: PartOptions & { holes?: Array<Array<[number, number]>>; bevel?: number } = {}) {
    const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)))
    for (const hole of o.holes ?? []) shape.holes.push(new THREE.Path(hole.map(([x, y]) => new THREE.Vector2(x, y))))
    const bevel = o.bevel ?? 0
    const g = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 2,
      curveSegments: 12,
    })
    g.translate(0, 0, -depth / 2)
    return this.add(g, o)
  }

  /** Плоскост в равнината XY, гледа към +Z. За под: rot: [-Math.PI / 2, 0, 0]. */
  plane(w: number, h: number, o: PartOptions = {}) {
    return this.add(new THREE.PlaneGeometry(w, h), o)
  }

  /** Всяка друга геометрия. Геометрията се поглъща (не я ползвай повторно). */
  add(source: THREE.BufferGeometry, o: PartOptions = {}) {
    const g = source.index ? source.toNonIndexed() : source
    if (g !== source) source.dispose()
    if (!g.getAttribute('normal')) g.computeVertexNormals()
    const s = toScale(o.scale)

    // Цвят във върховете + потъмняване към основата.
    g.computeBoundingBox()
    const { min, max } = g.boundingBox!
    const pos = g.getAttribute('position')
    const span = Math.max(1e-5, max.y - min.y)
    const ao = o.surface === 'glow' ? 0 : (o.ao ?? 0.22)
    tmpColor.set(o.color ?? '#ffffff')
    const colors = new Float32Array(pos.count * 3)
    for (let i = 0; i < pos.count; i += 1) {
      const k = 1 - ao * Math.pow(1 - (pos.getY(i) - min.y) / span, 2)
      colors[i * 3] = tmpColor.r * k
      colors[i * 3 + 1] = tmpColor.g * k
      colors[i * 3 + 2] = tmpColor.b * k
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3))

    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(...(o.at ?? [0, 0, 0])),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.rot ?? [0, 0, 0]))),
      s,
    )
    // UV по реални метри (по доминиращата ос на нормалата), за да не се разтягат текстурите.
    const nor = g.getAttribute('normal')
    const uv = new Float32Array(pos.count * 2)
    const tile = o.tile ?? 1
    for (let i = 0; i < pos.count; i += 1) {
      const nx = Math.abs(nor.getX(i))
      const ny = Math.abs(nor.getY(i))
      const nz = Math.abs(nor.getZ(i))
      const x = pos.getX(i) * s.x
      const y = pos.getY(i) * s.y
      const z = pos.getZ(i) * s.z
      const [u, v] = ny >= nx && ny >= nz ? [x, z] : nx >= nz ? [z, y] : [x, y]
      uv[i * 2] = u / tile
      uv[i * 2 + 1] = v / tile
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    for (const name of Object.keys(g.attributes)) {
      if (!['position', 'normal', 'uv', 'color'].includes(name)) g.deleteAttribute(name)
    }
    g.applyMatrix4(m.premultiply(this.stack[this.stack.length - 1]))
    g.morphAttributes = {}
    g.clearGroups()

    const surface = o.surface ?? 'matte'
    const list = this.buckets.get(surface)
    if (list) list.push(g)
    else this.buckets.set(surface, [g])
    return this
  }

  /** Всичко вътре се мести/завърта заедно. */
  group(at: Vec3, rot: Vec3, build: () => void) {
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(...at),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
      new THREE.Vector3(1, 1, 1),
    )
    this.stack.push(m.premultiply(this.stack[this.stack.length - 1]))
    build()
    this.stack.pop()
    return this
  }

  build(): BuiltPart[] {
    const out: BuiltPart[] = []
    for (const [surface, list] of this.buckets) {
      const geometry = mergeGeometries(list, false)
      list.forEach((g) => g.dispose())
      if (geometry) out.push({ surface, geometry })
    }
    this.buckets.clear()
    return out
  }
}

/** const parts = useMemo(() => buildParts((b) => { b.box(...) }), []) */
export function buildParts(fn: (b: SceneBuilder) => void): BuiltPart[] {
  const b = new SceneBuilder()
  fn(b)
  return b.build()
}
