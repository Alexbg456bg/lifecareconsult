import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

import { BaitStation } from './actors/BaitStation'
import { buildGrass, buildLandscape, buildLeaves, buildYard } from './actors/outdoors'
import { pestGeometry, pestMaterial } from './actors/pests'
import { Swarm, swarmSpecs } from './actors/swarm'
import { Technician, type PoseName } from './actors/Technician'
import { CAMERA, HEDGE, PORTRAIT, INSPECTOR, KEY_LIGHT, LAST, SCENES, SKY, SPRAYER, STATIONS, VISIBLE, type ActorScript } from './journey'
import type { BuiltPart } from './kit/builder'
import { surfaces } from './kit/surfaces'
import { LAMPS, SET_Z } from './missionLayout'
import { clamp01, dwell, mix, smooth, windowed } from './timeline'

const STEP = 0.6

/** Един техник върху сценария си: къде е, накъде гледа, ходи ли и каква е позата му. */
class Actor {
  readonly tech: Technician
  private script: ActorScript
  private lengths: Float32Array
  private now: number[] = []
  private near: number[] = []

  constructor(tech: Technician, script: ActorScript) {
    this.tech = tech
    this.script = script
    // Изминат път по t — от него идва фазата на крачката, така че стъпалата не се „пързалят“.
    const n = LAST * 200
    this.lengths = new Float32Array(n + 1)
    const a: number[] = []
    const b: number[] = []
    script.path.sample(dwell(0), a)
    for (let i = 1; i <= n; i += 1) {
      script.path.sample(dwell(i / 200), b)
      this.lengths[i] = this.lengths[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])
      a[0] = b[0]
      a[1] = b[1]
    }
  }

  update(t: number, time: number, target: THREE.Vector3 | null, seed: number) {
    const { path, poses } = this.script
    path.sample(dwell(t), this.now)
    path.sample(dwell(t + 0.012), this.near)
    const dx = this.near[0] - this.now[0]
    const dz = this.near[1] - this.now[1]
    const speed = Math.hypot(dx, dz) / 0.012
    const walk = smooth(0.8, 4, speed)

    let face = this.now[2]
    if (walk > 0.01) {
      let d = (Math.atan2(dx, dz) - face) % (Math.PI * 2)
      if (d > Math.PI) d -= Math.PI * 2
      if (d < -Math.PI) d += Math.PI * 2
      face += d * walk
    }
    this.tech.root.position.set(this.now[0], 0, this.now[1])
    this.tech.root.rotation.y = face

    const f = clamp01(t / LAST) * (this.lengths.length - 1)
    const i = Math.min(this.lengths.length - 2, Math.floor(f))
    const phase = (mix(this.lengths[i], this.lengths[i + 1], f - i) / STEP) * Math.PI

    let from: PoseName = poses[0][1]
    let to = from
    let k = 0
    for (let j = 0; j < poses.length; j += 1) {
      if (poses[j][0] > t) break
      from = poses[j][1]
      const following = poses[j + 1]
      to = following ? following[1] : from
      k = following ? smooth(poses[j][0], following[0], t) : 0
    }
    this.tech.update(from, to, k, walk, phase, time, target, seed)
  }
}

/** Логото е на бял квадрат. Бялото става прозрачно, за да стои като щампа върху плата и ламарината. */
function logoDecal() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const texture = new THREE.CanvasTexture(canvas)
  const image = new Image()
  image.onload = () => {
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return
    ctx.drawImage(image, 0, 0, 256, 256)
    const data = ctx.getImageData(0, 0, 256, 256)
    const p = data.data
    for (let i = 0; i < p.length; i += 4) {
      const ink = 1 - Math.min(p[i], p[i + 1], p[i + 2]) / 255
      const alpha = Math.min(1, ink * 1.25) * (p[i + 3] / 255)
      if (ink > 0.02) for (let c = 0; c < 3; c += 1) p[i + c] = Math.max(0, Math.min(255, (p[i + c] - 255 * (1 - ink)) / ink))
      p[i + 3] = alpha * 255
    }
    ctx.putImageData(data, 0, 0)
    texture.needsUpdate = true
  }
  image.src = '/logo-192.png'
  return texture
}

function softDot() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.4, 'rgba(255,255,255,0.42)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
  }
  return new THREE.CanvasTexture(canvas)
}

const SKY_SHADER = {
  vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }`,
  fragmentShader: `
    uniform vec3 top; uniform vec3 mid; uniform vec3 low; uniform vec3 sun; varying vec3 vDir;
    float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
    void main(){
      vec3 d = normalize(vDir);
      float h = d.y;
      vec3 c = mix(low, mid, smoothstep(-0.02, 0.2, h));
      c = mix(c, top, smoothstep(0.14, 0.62, h));
      // Купести облаци върху въображаем таван; към хоризонта се стапят във въздуха.
      vec2 q = d.xz / (h + 0.16) * 1.15;
      float n = fbm(q);
      float cloud = smoothstep(0.5, 0.72, n) * smoothstep(0.03, 0.2, h);
      float shade = smoothstep(0.45, 0.8, fbm(q + sun.xz * 0.22));
      c = mix(c, mix(vec3(1.0), mix(mid, vec3(0.72, 0.76, 0.82), 0.6), shade * 0.62), cloud * 0.9);
      c += vec3(1.0, 0.86, 0.62) * pow(max(dot(d, normalize(sun)), 0.0), 24.0) * 0.3;
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}

/**
 * Живата част на 3D света (Claude Code): техници, вредители, кутии, светлини, небе, камера.
 * Средите на сградите (Antigravity) са отделни React компоненти, които този клас само показва и скрива.
 */
export class MissionWorld {
  readonly root = new THREE.Group()
  private sprayer: Actor
  private inspector: Actor
  private stations: BaitStation[] = []
  private swarms: Swarm[]
  private lensRoot = new THREE.Group()
  private lensPests: THREE.Mesh[] = []
  private ring: THREE.Mesh
  private yard = new THREE.Group()
  private grass: THREE.InstancedMesh
  private sky: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>
  private hemi = new THREE.HemisphereLight('#dfeaf6', '#a2907c', 1)
  private sun = new THREE.DirectionalLight('#fff0d8', 1)
  private key = new THREE.SpotLight('#fff1df', 50, 26, 0.72, 0.75, 1.7)
  private flash = new THREE.SpotLight('#fff1d6', 0, 9, 0.2, 0.55, 1.4)
  private lamps = [new THREE.PointLight('#ffc27a', 0, 15, 1.7), new THREE.PointLight('#ffc27a', 0, 15, 1.7)]
  private beam: THREE.Mesh<THREE.ConeGeometry, THREE.ShaderMaterial>
  private spray: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>
  private fog = new THREE.Fog('#57434a', 14, 78)
  private cam: number[] = []
  private keyV: number[] = []
  private portraitV: number[] = []
  private skyV: number[] = []
  private look = new THREE.Vector3()
  private target = new THREE.Vector3()
  private sprayTarget = new THREE.Vector3()
  private a = new THREE.Vector3()
  private b = new THREE.Vector3()
  private c = new THREE.Vector3()

  readonly logo: THREE.Texture
  private culled: THREE.Object3D[] = []

  constructor(compact: boolean) {
    const logo = logoDecal()
    logo.colorSpace = THREE.SRGBColorSpace
    logo.anisotropy = 4
    this.logo = logo
    const shadows = !compact
    const addParts = (parent: THREE.Object3D, parts: BuiltPart[]) => {
      for (const { surface, geometry } of parts) {
        const mesh = new THREE.Mesh(geometry, surfaces()[surface])
        mesh.receiveShadow = shadows
        mesh.castShadow = shadows && surface !== 'concrete'
        parent.add(mesh)
      }
    }

    addParts(this.root, buildLandscape(compact))
    addParts(this.yard, buildYard(compact))
    this.root.add(this.yard)
    const leaves = buildLeaves(compact, shadows)
    this.root.add(leaves.trees)
    this.yard.add(leaves.hedge)
    this.grass = buildGrass(compact ? 2200 : 9000, compact ? 700 : 1900, shadows)
    this.root.add(this.grass)

    this.sprayer = new Actor(new Technician({ role: 'sprayer', height: 1.86, glove: '#2f6fb3', skin: '#d9a784', logo, shadows }), SPRAYER)
    this.inspector = new Actor(new Technician({ role: 'inspector', height: 1.76, glove: '#5b4aa0', skin: '#c98f6b', logo, shadows }), INSPECTOR)
    this.root.add(this.sprayer.tech.root, this.inspector.tech.root)

    for (const s of STATIONS) {
      const station = new BaitStation(shadows)
      station.root.position.set(...s.at)
      station.root.rotation.y = s.ry
      this.stations.push(station)
      this.root.add(station.root)
    }

    const specs = swarmSpecs(SET_Z.farm, SET_Z.block, SET_Z.home, HEDGE, compact)
    this.swarms = SCENES.map((scene) => new Swarm(specs[scene.pest], shadows))
    this.swarms.forEach((s) => this.root.add(s.root))

    // „Лупата“: увеличен вредител в червен пръстен — познава се, без да се навираме в него.
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(1, 56),
      new THREE.MeshBasicMaterial({ color: '#fbf5ec', transparent: true, opacity: 0.96, toneMapped: false, depthTest: false, depthWrite: false, fog: false }),
    )
    disc.renderOrder = 20
    disc.onBeforeRender = (renderer) => renderer.clearDepth()
    const rimMaterial = new THREE.MeshBasicMaterial({ color: '#e3201f', transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })
    const rim = new THREE.Mesh(new THREE.RingGeometry(0.975, 1.02, 72), rimMaterial)
    rim.renderOrder = 21
    this.lensRoot.add(disc, rim)
    for (let i = 0; i < 4; i += 1) {
      const tick = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.14), rimMaterial)
      const angle = (i * Math.PI) / 2
      tick.position.set(Math.sin(angle) * 1.06, Math.cos(angle) * 1.06, 0)
      tick.rotation.z = -angle
      tick.renderOrder = 21
      this.lensRoot.add(tick)
    }
    for (const scene of SCENES) {
      const mesh = new THREE.Mesh(pestGeometry(scene.pest), new THREE.MeshStandardMaterial({ ...pestMaterial(scene.pest), transparent: true, fog: false }))
      mesh.geometry.computeBoundingBox()
      const box = mesh.geometry.boundingBox!
      const center = box.getCenter(new THREE.Vector3())
      mesh.geometry.translate(-center.x, -center.y, -center.z)
      const size = box.getSize(new THREE.Vector3())
      mesh.userData.fit = 1.72 / Math.hypot(size.x, size.z)
      mesh.renderOrder = 22
      this.lensPests.push(mesh)
      this.lensRoot.add(mesh)
    }
    this.root.add(this.lensRoot)

    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(0.965, 1, 72),
      new THREE.MeshBasicMaterial({ color: '#e3201f', transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }),
    )
    this.ring.renderOrder = 19
    this.root.add(this.ring)

    // Конусът светлина от фенера
    const cone = new THREE.ConeGeometry(0.2, 1, 28, 1, true)
    cone.translate(0, -0.5, 0)
    cone.rotateX(-Math.PI / 2)
    this.beam = new THREE.Mesh(
      cone,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: { power: { value: 0 } },
        vertexShader: `varying float vZ; varying vec3 vN; varying vec3 vV; void main(){ vZ = position.z; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform float power; varying float vZ; varying vec3 vN; varying vec3 vV; void main(){ float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.6); float fade = pow(1.0 - clamp(vZ, 0.0, 1.0), 1.4); gl_FragColor = vec4(vec3(1.0, 0.92, 0.76) * power * edge * fade, 1.0); }`,
      }),
    )
    this.root.add(this.beam)

    // Фина целева струя
    const count = compact ? 60 : 130
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
    this.spray = new THREE.Points(
      g,
      new THREE.PointsMaterial({ map: softDot(), size: 0.085, transparent: true, opacity: 0, depthWrite: false, color: '#eef8ff', toneMapped: false }),
    )
    this.spray.frustumCulled = false
    this.root.add(this.spray)

    this.sky = new THREE.Mesh(
      new THREE.SphereGeometry(1, 32, 20),
      new THREE.ShaderMaterial({
        ...SKY_SHADER,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(-14, 15, 10) } },
      }),
    )
    this.sky.frustumCulled = false
    this.sky.renderOrder = -10
    this.root.add(this.sky)

    if (shadows) {
      this.sun.castShadow = true
      this.sun.shadow.mapSize.set(2048, 2048)
      this.sun.shadow.camera.left = this.sun.shadow.camera.bottom = -15
      this.sun.shadow.camera.right = this.sun.shadow.camera.top = 15
      this.sun.shadow.camera.far = 70
      this.sun.shadow.bias = -0.0004
      this.sun.shadow.normalBias = 0.03
      this.key.castShadow = true
      this.key.shadow.mapSize.set(1024, 1024)
      this.key.shadow.camera.near = 0.4
      this.key.shadow.bias = -0.0006
      this.key.shadow.normalBias = 0.02
      this.key.shadow.radius = 5
    }
    this.root.add(this.hemi, this.sun, this.sun.target, this.key, this.key.target, this.flash, this.flash.target, ...this.lamps)
  }

  /** Полуготова сцена не се рисува: иначе всяка стъпка би компилирала шейдърите наново. */
  hold(scene: THREE.Scene) {
    scene.visible = false
  }

  /** Шейдърите се компилират на заден план; дотогава сцената е скрита и страницата не блокира. */
  prepare(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, done: () => void) {
    scene.visible = true
    this.warm(scene)
    const begin = () => {
      scene.visible = true
      done()
    }
    gl.compileAsync(scene, camera).then(begin, begin)
    scene.visible = false
  }

  /** При подготовката всичко се рисува веднъж, за да са качени геометрията и шейдърите преди скрола. */
  warm(scene: THREE.Scene) {
    scene.traverse((node) => {
      node.visible = true
      if (node.frustumCulled) {
        node.frustumCulled = false
        this.culled.push(node)
      }
    })
  }

  warmed() {
    this.culled.forEach((node) => {
      node.frustumCulled = true
    })
    this.culled = []
  }

  /** Меки отражения за всички материали (процедурна стая, без HDR файл). Връща почистването. */
  light(gl: THREE.WebGLRenderer, scene: THREE.Scene) {
    const pmrem = new THREE.PMREMGenerator(gl)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04)
    scene.environment = env.texture
    pmrem.dispose()
    return () => {
      scene.environment = null
      env.dispose()
    }
  }

  update(t: number, time: number, camera: THREE.PerspectiveCamera, scene: THREE.Scene, width: number, height: number, free: [top: number, bottom: number], sets: Partial<Record<'farm' | 'block' | 'home', THREE.Object3D | null>>) {
    const s = dwell(t)

    // ---------- Камера ----------
    CAMERA.sample(s, this.cam)
    const aspect = width / Math.max(1, height)
    const portrait = aspect < 0.9
    camera.position.set(this.cam[0] + Math.sin(time * 0.31) * 0.025, this.cam[1] + Math.sin(time * 0.43) * 0.018, this.cam[2])
    this.look.set(this.cam[3], this.cam[4], this.cam[5])
    PORTRAIT.sample(s, this.portraitV)
    const pv = this.portraitV
    if (portrait) {
      this.look.add(this.a.set(pv[1], pv[2], pv[3]))
      camera.position.y += pv[5]
    }
    camera.lookAt(this.look)
    const wide = (2 * Math.atan(Math.tan((pv[0] * Math.PI) / 180) / aspect) * 180) / Math.PI
    const fov = portrait ? Math.min(74, wide) : aspect < 1.4 ? 48 : 42
    camera.near = 0.08
    camera.far = 190
    camera.aspect = aspect
    camera.fov = fov
    // Мястото на текста: вляво на широк екран, горе на телефон — действието се измества встрани от него.
    const travel = 1 - smooth(0.22, 0.42, Math.abs(t - Math.round(t)))
    const shift = travel * (portrait ? 0 : aspect < 1.4 ? 0.2 : 0.215)
    // Портрет: погледът пада в свободната от текст ивица.
    const lift = portrait ? (0.5 - (free[0] + free[1]) / 2 - (pv[4] - 0.5) * Math.min(0.34, free[1] - free[0])) * travel : 0
    camera.setViewOffset(width, height, -shift * width, lift * height, width, height)
    camera.updateMatrixWorld()

    // ---------- Кое се вижда ----------
    const show = (node: THREE.Object3D | null | undefined, [from, to]: [number, number]) => {
      if (node) node.visible = t >= from && t <= to
    }
    show(sets.farm, VISIBLE.farm)
    show(sets.block, VISIBLE.block)
    show(sets.home, VISIBLE.home)
    show(this.yard, VISIBLE.yard)
    this.grass.visible = t < 0.95 || t > 3.3

    // ---------- Небе, мъгла, светлина ----------
    SKY.sample(s, this.skyV)
    const v = this.skyV
    const u = this.sky.material.uniforms
    ;(u.top.value as THREE.Color).setRGB(v[0], v[1], v[2])
    ;(u.mid.value as THREE.Color).setRGB(v[3], v[4], v[5])
    ;(u.low.value as THREE.Color).setRGB(v[6], v[7], v[8])
    this.fog.color.setRGB(v[9], v[10], v[11])
    this.fog.near = v[12]
    this.fog.far = v[13]
    scene.fog = this.fog
    this.hemi.intensity = v[14]
    this.sun.intensity = v[15]
    scene.environmentIntensity = v[16]
    this.sun.color.setRGB(1, mix(0.9, 0.8, smooth(6.2, 7, t)), mix(0.76, 0.56, smooth(6.2, 7, t)))
    const focusZ = this.cam[2] - 5
    this.sun.target.position.set(1, 0, t > 6.3 ? -80 : focusZ)
    this.sun.position.set(this.sun.target.position.x - 14, 15, this.sun.target.position.z + (t > 6.3 ? -12 : 10))

    KEY_LIGHT.sample(s, this.keyV)
    const kv = this.keyV
    this.key.position.set(kv[0], kv[1], kv[2])
    this.key.target.position.set(kv[3], kv[4], kv[5])
    this.key.intensity = kv[6]

    const building = t < 1.52 ? 'farm' : t < 3.45 ? 'block' : 'home'
    const center = SET_Z[building]
    LAMPS[building].forEach((p, i) => {
      this.lamps[i].position.set(p[0], p[1] - 0.15, center + p[2])
      this.lamps[i].intensity = (building === 'farm' ? 22 : building === 'block' ? 10 : 7)
    })

    // ---------- Работните сцени ----------
    let active = -1
    let action = 0
    SCENES.forEach((sc, i) => {
      const d = t - sc.stop
      const swarm = this.swarms[i]
      swarm.root.visible = d > -0.6 && d < 0.4
      if (swarm.root.visible) swarm.update(time, sc.pest === 'mouse' ? smooth(-0.02, 0.2, d) : smooth(0.02, 0.24, d))
      if (Math.abs(d) < 0.5) {
        active = i
        action = d
      }
    })

    const sc = active >= 0 ? SCENES[active] : null
    let aim: THREE.Vector3 | null = null
    let jet: THREE.Vector3 | null = null
    if (sc) {
      this.target.set(...sc.spot)
      this.target.x += Math.sin(time * 0.9) * 0.05
      this.target.z += Math.sin(time * 0.7 + 1) * 0.12
      aim = this.target
      if (sc.spray) {
        this.sprayTarget.set(...sc.spray)
        this.sprayTarget.z += Math.sin(time * 1.1) * 0.16
        jet = this.sprayTarget
      }
    }

    this.sprayer.update(t, time, jet, 0)
    this.inspector.update(t, time, aim, 2.4)
    // При поставянето на кутията ръцете са заети с нея — пръскачката стои прибрана.
    this.sprayer.tech.tool.visible = !(t > 0.7 && t < 1.3)

    const working = sc ? 1 - smooth(0.18, 0.3, Math.abs(action)) : 0
    const lightTip = this.inspector.tech.tip.getWorldPosition(this.a)
    this.flash.position.copy(lightTip)
    this.flash.target.position.copy(this.target)
    this.flash.intensity = working * 13
    this.beam.visible = working > 0.01
    if (this.beam.visible) {
      this.beam.position.copy(lightTip)
      this.beam.lookAt(this.target)
      const reach = lightTip.distanceTo(this.target)
      this.beam.scale.set(reach * 0.95, reach * 0.95, reach)
      this.beam.material.uniforms.power.value = working * 0.3
    }

    this.updateSpray(time, jet ? windowed(-0.12, -0.02, 0.14, 0.22, action) : 0)
    this.updateStations(t)
    this.updateLens(t, time, camera, portrait, active, working, width, height, free[0])

    this.sky.position.copy(camera.position)
    this.sky.scale.setScalar(150)
  }

  private updateSpray(time: number, power: number) {
    // На кратки, целенасочени впръсквания, а не непрекъснато.
    const pulse = power * (0.35 + 0.65 * smooth(-0.1, 0.45, Math.sin(time * 2.6)))
    this.spray.visible = pulse > 0.02
    if (!this.spray.visible) return
    this.spray.material.opacity = pulse * 0.5
    const from = this.sprayer.tech.tip.getWorldPosition(this.a)
    const dir = this.b.copy(this.sprayTarget).sub(from)
    const side = this.c.set(-dir.z, 0, dir.x).normalize()
    const pos = this.spray.geometry.getAttribute('position') as THREE.BufferAttribute
    for (let i = 0; i < pos.count; i += 1) {
      const seed = (i * 0.618034) % 1
      const k = (time * 2.1 + seed) % 1
      const r = k * 0.11
      const a = i * 1.7
      pos.setXYZ(i, from.x + dir.x * k + side.x * Math.cos(a) * r, from.y + dir.y * k + Math.sin(a) * r - k * k * 0.02, from.z + dir.z * k + side.z * Math.cos(a) * r)
    }
    pos.needsUpdate = true
  }

  private updateStations(t: number) {
    const [first, ...others] = this.stations
    // Първата кутия: в ръцете на техника → на пода → капакът се затваря → ключът се завърта.
    const lower = smooth(0.84, 0.95, t)
    const [x, , z] = STATIONS[0].at
    first.root.visible = t > 0.78 && t < 1.8
    first.root.position.set(x + (1 - lower) * 0.16, (1 - lower) * 0.42, z - (1 - lower) * 0.16)
    first.update(1 - smooth(0.99, 1.07, t), clamp01((t - 1.08) / 0.09))
    others.forEach((station) => {
      station.root.visible = t < 1.8
      station.update(0, 0)
    })
  }

  private updateLens(t: number, time: number, camera: THREE.PerspectiveCamera, portrait: boolean, active: number, working: number, width: number, height: number, top: number) {
    const k = active >= 0 ? working : 0
    this.lensRoot.visible = k > 0.01
    this.ring.visible = k > 0.01
    if (k <= 0.01) return
    const sc = SCENES[active]

    // Лупата стои на постоянно място в кадъра: горе вдясно.
    const px = portrait ? Math.min(80, width * 0.105) : height * 0.092
    const x = portrait ? 1 - (2 * (px + 16)) / width : 0.8
    const y = portrait ? 1 - 2 * top - (2 * (px + 18)) / height : Math.min(0.5, 1 - 2 * top - (2 * (px + 16)) / height)
    this.a.set(x, y, 0.5).unproject(camera).sub(camera.position).normalize()
    const depth = 1.1
    const along = depth / this.a.dot(camera.getWorldDirection(this.b))
    this.lensRoot.position.copy(camera.position).addScaledVector(this.a, along)
    this.lensRoot.quaternion.copy(camera.quaternion)
    const half = Math.tan((camera.fov * Math.PI) / 360) * depth
    const radius = half * ((2 * px) / height)
    const grow = smooth(0, 1, k)
    this.lensRoot.scale.setScalar(radius * (0.6 + 0.4 * grow))
    this.lensRoot.children.forEach((node, i) => {
      if (i < 6) return
      node.visible = i - 6 === active
      if (!node.visible) return
      const fit = node.userData.fit as number
      node.scale.setScalar(fit * grow)
      node.rotation.set(sc.pest === 'mouse' ? 0.4 : sc.pest === 'flea' ? 0.5 : 0.92, 0.7 + Math.sin(time * 0.5) * 0.5 + (t - sc.stop) * 1.2, 0, 'XYZ')
      node.position.z = 0.02
    })

    this.ring.position.copy(this.target.set(...sc.spot))
    this.ring.quaternion.copy(camera.quaternion)
    const base = sc.pest === 'mouse' ? 0.5 : sc.pest === 'roach' ? 0.6 : 0.38
    this.ring.scale.setScalar(base * (1.25 - 0.25 * grow) * (1 + Math.sin(time * 2.4) * 0.02))
    const fade = grow * (1 - smooth(0.12, 0.26, t - sc.stop))
    ;(this.ring.material as THREE.MeshBasicMaterial).opacity = 0.6 * fade
  }
}
