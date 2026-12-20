import { useMemo, useRef, type RefObject } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'

import { PIECE_COLORS, pointInPolygon, shieldPieces, type ShieldPiece } from './shieldShape'

/**
 * Глава 2 „Щитът“ — 3D сцената (зарежда се отложено чрез React.lazy).
 * progressRef.current (0..1) идва от скрола (GSAP ScrollTrigger в ShieldChapter):
 *   0.00–0.45  мъгла от частици, която светлината събира към формата на щита
 *   0.45–0.60  частиците угасват, щитът (екструдиран контур от логото) се появява
 *   0.62–0.86  щитът се разделя на 3 части — по една за всяка услуга
 */

export type ShieldScene3DProps = {
  progressRef: RefObject<number>
  reducedMotion: boolean
  compact: boolean
  /** false, когато главата е извън екрана — тогава сцената не се рисува */
  active: boolean
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}

/** Детерминиран генератор (mulberry32): еднаква мъгла при всяко зареждане и чист рендер. */
function seededRandom(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const DEPTH = 0.22
const SPLIT_DISTANCE = 0.4

function makeDotTexture() {
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.35, 'rgba(255,255,255,0.55)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, size, size)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

type PieceData = {
  piece: ShieldPiece
  geometry: THREE.ExtrudeGeometry
  outline: THREE.BufferGeometry
  materials: [THREE.MeshStandardMaterial, THREE.MeshStandardMaterial]
  lineMaterial: THREE.LineBasicMaterial
}

function usePieces(): PieceData[] {
  return useMemo(
    () =>
      shieldPieces().map((piece) => {
        const [cx, cy] = piece.centroid
        // Всяка част е центрирана около собствения си център на тежестта, за да се върти около него.
        const local = piece.polygon.map(([x, y]) => new THREE.Vector2(x - cx, y - cy))
        const shape = new THREE.Shape(local)
        const geometry = new THREE.ExtrudeGeometry(shape, {
          depth: DEPTH,
          bevelEnabled: true,
          bevelThickness: 0.035,
          bevelSize: 0.025,
          bevelSegments: 3,
          curveSegments: 4,
        })
        geometry.translate(0, 0, -DEPTH / 2)
        geometry.computeVertexNormals()

        const front = DEPTH / 2 + 0.036
        const outline = new THREE.BufferGeometry().setFromPoints(
          [...local, local[0]].map((p) => new THREE.Vector3(p.x, p.y, front)),
        )

        const colors = PIECE_COLORS[piece.index]
        const face = new THREE.MeshStandardMaterial({
          color: colors.face,
          roughness: piece.index === 1 ? 0.42 : 0.32,
          metalness: 0.18,
          transparent: true,
        })
        const side = new THREE.MeshStandardMaterial({
          color: colors.edge,
          roughness: 0.5,
          metalness: 0.1,
          transparent: true,
        })
        const lineMaterial = new THREE.LineBasicMaterial({
          color: piece.index === 1 ? '#f7f3ef' : '#e3201f',
          transparent: true,
        })
        return { piece, geometry, outline, materials: [face, side], lineMaterial } satisfies PieceData
      }),
    [],
  )
}

type Particles = {
  geometry: THREE.BufferGeometry
  start: Float32Array
  target: Float32Array
  delay: Float32Array
  texture: THREE.Texture
}

function useParticles(count: number): Particles {
  return useMemo(() => {
    const random = seededRandom(20261220)
    const pieces = shieldPieces()
    const all = pieces.flatMap((p) => p.polygon)
    const start = new Float32Array(count * 3)
    const target = new Float32Array(count * 3)
    const delay = new Float32Array(count)
    const colors = new Float32Array(count * 3)
    const red = new THREE.Color('#e3201f')
    const light = new THREE.Color('#f3ece7')
    const minX = Math.min(...all.map((p) => p[0]))
    const maxX = Math.max(...all.map((p) => p[0]))
    const minY = Math.min(...all.map((p) => p[1]))
    const maxY = Math.max(...all.map((p) => p[1]))

    for (let i = 0; i < count; i += 1) {
      // Мъгла: разпръснати точки, по-гъсти към горния ляв ъгъл, откъдето идва светлината.
      start[i * 3] = (random() - 0.6) * 7
      start[i * 3 + 1] = (random() - 0.35) * 4.4
      start[i * 3 + 2] = (random() - 0.5) * 3

      let x = 0
      let y = 0
      let pieceIndex = 0
      for (let tries = 0; tries < 40; tries += 1) {
        x = minX + random() * (maxX - minX)
        y = minY + random() * (maxY - minY)
        const hit = pieces.findIndex((p) => pointInPolygon([x, y], p.polygon))
        if (hit >= 0) {
          pieceIndex = hit
          break
        }
      }
      target[i * 3] = x
      target[i * 3 + 1] = y
      target[i * 3 + 2] = (random() - 0.5) * DEPTH
      delay[i] = random()

      const c = pieceIndex === 1 ? red : light
      colors[i * 3] = c.r
      colors[i * 3 + 1] = c.g
      colors[i * 3 + 2] = c.b
    }

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(start.slice(), 3))
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    return { geometry, start, target, delay, texture: makeDotTexture() }
  }, [count])
}

function Shield({ progressRef, reducedMotion, compact }: ShieldScene3DProps) {
  const pieces = usePieces()
  const particles = useParticles(compact ? 520 : 1500)
  const group = useRef<THREE.Group>(null)
  const pieceRefs = useRef<Array<THREE.Group | null>>([])
  const meshRefs = useRef<Array<THREE.Mesh | null>>([])
  const lineRefs = useRef<Array<THREE.LineLoop | null>>([])
  const pointsRef = useRef<THREE.Points>(null)
  const beam = useRef<THREE.SpotLight>(null)
  const shown = useRef(reducedMotion ? 1 : 0)

  // Всички промени на 3D обектите стават през refs в useFrame (извън рендера).
  useFrame((state, delta) => {
    const { camera, size, pointer } = state
    const target = reducedMotion ? 1 : clamp01(progressRef.current ?? 0)
    // Плавно догонване на скрола, за да няма накъсване при бърз скрол.
    shown.current += (target - shown.current) * Math.min(1, delta * 5)
    const p = reducedMotion ? 1 : shown.current
    const time = state.clock.elapsedTime

    // Камерата се отдалечава на тесни екрани, така че разделеният щит да се побира.
    const aspect = size.width / Math.max(1, size.height)
    const distance = aspect < 1 ? 5.4 / Math.max(aspect, 0.55) : 5.6
    camera.position.set(0, 0, distance)
    camera.lookAt(0, 0, 0)

    // Частиците: от мъглата към контура на щита.
    const points = pointsRef.current
    if (!points) return
    const positions = points.geometry.getAttribute('position') as THREE.BufferAttribute
    const arr = positions.array as Float32Array
    const gather = reducedMotion ? 1 : 0
    for (let i = 0; i < particles.delay.length; i += 1) {
      const local = gather || smooth(0.05 + particles.delay[i] * 0.18, 0.3 + particles.delay[i] * 0.18, p)
      const drift = (1 - local) * 0.12
      const i3 = i * 3
      arr[i3] = particles.start[i3] + (particles.target[i3] - particles.start[i3]) * local + Math.sin(time * 0.6 + i) * drift
      arr[i3 + 1] =
        particles.start[i3 + 1] + (particles.target[i3 + 1] - particles.start[i3 + 1]) * local + Math.cos(time * 0.5 + i * 1.3) * drift
      arr[i3 + 2] = particles.start[i3 + 2] + (particles.target[i3 + 2] - particles.start[i3 + 2]) * local
    }
    positions.needsUpdate = true
    const pointsMaterial = points.material as THREE.PointsMaterial
    pointsMaterial.opacity = 0.9 * (1 - smooth(0.5, 0.62, p))

    // Щитът се появява и после се разделя.
    const appear = smooth(0.46, 0.6, p)
    const split = smooth(0.62, 0.86, p)
    pieces.forEach((data, i) => {
      const mesh = meshRefs.current[i]
      if (mesh) {
        for (const material of mesh.material as THREE.Material[]) material.opacity = appear
      }
      const outline = lineRefs.current[i]
      if (outline) (outline.material as THREE.Material).opacity = appear * (0.35 + split * 0.4)
      const node = pieceRefs.current[i]
      if (!node) return
      const [cx, cy] = data.piece.centroid
      const [dx, dy] = data.piece.direction
      node.position.set(cx + dx * SPLIT_DISTANCE * split, cy + dy * SPLIT_DISTANCE * split, split * 0.15)
      node.rotation.set(-dy * 0.18 * split, dx * 0.22 * split, dx * 0.05 * split)
      node.scale.setScalar(0.92 + appear * 0.08)
    })

    if (group.current) {
      const sway = reducedMotion ? 0 : Math.sin(time * 0.45) * 0.12 * (1 - split * 0.6)
      const tilt = reducedMotion || compact ? 0 : pointer.x * 0.18
      group.current.rotation.y = (1 - appear) * -0.7 + sway + tilt
      group.current.rotation.x = reducedMotion || compact ? 0 : -pointer.y * 0.1
      // На широк екран под щита остава място за третата карта.
      group.current.position.y = compact ? 0.1 : 0.45 * split
      group.current.scale.setScalar(compact ? 1 : 1 - 0.2 * split)
    }

    // Лъчът на фенерчето идва отгоре вляво и спира върху щита.
    if (beam.current) {
      beam.current.position.set(-4 + 3 * smooth(0, 0.6, p), 3.2, 4)
      beam.current.intensity = 40 + 50 * appear
    }
  })

  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[3, 4, 5]} intensity={1.6} />
      <directionalLight position={[-4, -2, 3]} intensity={0.5} color="#ffd9d2" />
      <pointLight position={[0, 0, -2.5]} intensity={12} color="#c80f0f" distance={8} />
      <spotLight ref={beam} position={[-4, 3.2, 4]} angle={0.42} penumbra={0.8} intensity={60} color="#fff1e0" />
      <points ref={pointsRef} geometry={particles.geometry} visible={!reducedMotion}>
        <pointsMaterial
          size={compact ? 0.08 : 0.07}
          map={particles.texture}
          vertexColors
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
      <group ref={group}>
        {pieces.map((data, i) => (
          <group
            key={data.piece.index}
            ref={(node) => {
              pieceRefs.current[i] = node
            }}
          >
            <mesh
              ref={(node) => {
                meshRefs.current[i] = node
              }}
              geometry={data.geometry}
              material={data.materials}
            />
            <lineLoop
              ref={(node) => {
                lineRefs.current[i] = node
              }}
              geometry={data.outline}
              material={data.lineMaterial}
            />
          </group>
        ))}
      </group>
    </>
  )
}

export default function ShieldScene3D(props: ShieldScene3DProps) {
  return (
    <Canvas
      className="story-shield__gl"
      dpr={[1, props.compact ? 1.5 : 2]}
      frameloop={props.reducedMotion ? 'demand' : props.active ? 'always' : 'never'}
      camera={{ fov: 32, near: 0.1, far: 50, position: [0, 0, 5.6] }}
      // По подразбиране платното мери размера си с отлагане, което се рестартира при всеки скрол:
      // докато се скролира, сцената не се изгражда и тежката работа пада в първата пауза.
      resize={{ scroll: false, debounce: { scroll: 0, resize: 0 } }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      aria-hidden="true"
    >
      <Shield {...props} />
    </Canvas>
  )
}
