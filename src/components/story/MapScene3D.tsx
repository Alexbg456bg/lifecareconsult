import {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
  type ReactNode,
} from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { mapViewBox, northRegions } from '../../data/northBulgariaMap'
import {
  buildRegionGeometries,
  clamp01,
  createFloorGlowTexture,
  createTableGridTexture,
  disposeRegionGeometries,
  getPlevenPinPosition,
  getWaveLift,
  LABEL_OFFSET,
  lerp,
  PLEVEN_FINAL_HEIGHT,
  PLEVEN_REGION_ID,
  smoothstep,
  svgToWorldXZ,
  type RegionMeshData,
} from './map3d/mapGeometry'
import '../../styles/map3d.css'

export type MapScene3DProps = {
  /** Прогрес от скрола (0..1). 0 = плоска тъмна карта, 1 = Плевен е издигнат в червено. */
  progress: number
  /** При true показва статичното крайно състояние без анимация. */
  reducedMotion?: boolean
  /** Незадължителен callback с [x, y, z] координатите за „кацане“ на 3D щита върху Плевен. */
  onPinPosition?: (position: [number, number, number]) => void
}

const COLOR_REGION_DARK = new THREE.Color('#2a2625')
const COLOR_PLEVEN_RED = new THREE.Color('#c80f0f')
const COLOR_PLEVEN_EMISSIVE = new THREE.Color('#8f0a0a')
const COLOR_EDGE_LIGHT = new THREE.Color('#f3ece7')
const COLOR_EDGE_ACTIVE = new THREE.Color('#ff6b60')

const CAMERA_FOV = 34
const CAMERA_ELEVATION_RAD = THREE.MathUtils.degToRad(39)
const CAMERA_TARGET = new THREE.Vector3(0, 0.16, 0.08)

function usePrefersReducedMotion(): boolean {
  const [matches, setMatches] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  )

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return
    }
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (event: MediaQueryListEvent) => setMatches(event.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  return matches
}

function hasWebGLSupport(): boolean {
  if (typeof document === 'undefined') {
    return true
  }
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}

function StaticMapFallback() {
  return (
    <div className="map3d__fallback">
      <svg className="map3d__fallback-svg" viewBox={mapViewBox} aria-hidden="true">
        {northRegions.map((region) => (
          <path
            key={region.id}
            d={region.d}
            fill={region.id === PLEVEN_REGION_ID ? '#c80f0f' : '#2a2625'}
            stroke={region.id === PLEVEN_REGION_ID ? '#ff6b60' : 'rgba(243,236,231,0.42)'}
            strokeWidth={region.id === PLEVEN_REGION_ID ? 2 : 1.1}
            strokeLinejoin="round"
          />
        ))}
      </svg>
    </div>
  )
}

class MapErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return <StaticMapFallback />
    }
    return this.props.children
  }
}

// Преизчислени световни позиции на етикетите за 2D проекция (без drei <Html>, без React 19 грешки).
const LABEL_ANCHORS = northRegions.map((region) => {
  const isActive = region.id === PLEVEN_REGION_ID
  const [dx, dy] = LABEL_OFFSET[region.id] ?? [0, 0]
  const [x, z] = svgToWorldXZ(region.cx + dx, region.cy + dy)
  const restOffset = ((region.cx * 0.013 + region.cy * 0.021) % 1) * 0.1
  const y = isActive ? PLEVEN_FINAL_HEIGHT + 0.72 : 0.3 + restOffset + 0.14
  return { id: region.id, name: region.name, isActive, x, y, z }
})

function CameraRig({
  labelRefs,
  progress,
}: {
  labelRefs: MutableRefObject<(HTMLSpanElement | null)[]>
  progress: number
}) {
  const { camera, size, invalidate } = useThree()
  const projVec = useMemo(() => new THREE.Vector3(), [])

  const projectLabels = useCallback(() => {
    const p = clamp01(progress)
    const plevenOpacity = String(smoothstep(clamp01((p - 0.68) / 0.24)))

    LABEL_ANCHORS.forEach((anchor, index) => {
      const el = labelRefs.current[index]
      if (!el) {
        return
      }
      projVec.set(anchor.x, anchor.y, anchor.z).project(camera)
      const left = (projVec.x * 0.5 + 0.5) * 100
      const top = (-projVec.y * 0.5 + 0.5) * 100
      el.style.left = `${left.toFixed(2)}%`
      el.style.top = `${top.toFixed(2)}%`
      if (anchor.isActive) {
        el.style.opacity = plevenOpacity
      }
    })
  }, [camera, labelRefs, progress, projVec])

  useEffect(() => {
    const aspect = size.width / Math.max(size.height, 1)
    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2))

    // Точно разстояние по хоризонтала и вертикала, за да не се режат Видин и Добрич на нито една ширина.
    const distH = 6.75 / (tanHalfFov * aspect)
    const distV = 2.65 / tanHalfFov
    const dist = Math.max(distH, distV)

    camera.position.set(
      0,
      CAMERA_TARGET.y + dist * Math.sin(CAMERA_ELEVATION_RAD),
      CAMERA_TARGET.z + dist * Math.cos(CAMERA_ELEVATION_RAD),
    )
    camera.lookAt(CAMERA_TARGET)
    camera.updateMatrixWorld()
    camera.updateProjectionMatrix()

    projectLabels()
    invalidate()
  }, [camera, size.width, size.height, projectLabels, invalidate])

  return null
}

type MapContentProps = {
  progress: number
  isReduced: boolean
}

function MapContent({ progress, isReduced }: MapContentProps) {
  const { invalidate } = useThree()

  const regions = useMemo<RegionMeshData[]>(() => buildRegionGeometries(), [])
  const glowTexture = useMemo(() => createFloorGlowTexture(), [])
  const tableTexture = useMemo(() => createTableGridTexture(), [])

  const meshRefs = useRef<(THREE.Mesh | null)[]>([])
  const edgeMatRefs = useRef<(THREE.LineBasicMaterial | null)[]>([])
  const plevenMatRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const plevenLightRef = useRef<THREE.PointLight | null>(null)
  const glowPlaneMatRef = useRef<THREE.MeshBasicMaterial | null>(null)
  const ringRef = useRef<THREE.Mesh | null>(null)
  const ringMatRef = useRef<THREE.MeshBasicMaterial | null>(null)
  const ring2Ref = useRef<THREE.Mesh | null>(null)
  const ring2MatRef = useRef<THREE.MeshBasicMaterial | null>(null)
  const pinGroupRef = useRef<THREE.Group | null>(null)

  const pulseState = useRef({ active: false, startedAt: 0, wasHigh: false })

  useEffect(() => {
    return () => {
      disposeRegionGeometries(regions)
      glowTexture.dispose()
      tableTexture.dispose()
    }
  }, [regions, glowTexture, tableTexture])

  // Позиционира и оцветява всички 14 области според progress; стартира ограничен 3-циклов пулс при пристигане.
  useEffect(() => {
    const p = clamp01(progress)
    const plevenRise = smoothstep(clamp01((p - 0.56) / 0.36))

    regions.forEach((region, index) => {
      const mesh = meshRefs.current[index]
      const edgeMat = edgeMatRefs.current[index]
      const waveLift = getWaveLift(region.cx, p)

      let height = lerp(0.055, region.restHeight, waveLift)
      if (region.isActive) {
        height = lerp(height, PLEVEN_FINAL_HEIGHT, plevenRise)
      }

      if (mesh) {
        mesh.scale.y = height
      }

      if (edgeMat) {
        if (region.isActive) {
          edgeMat.color.lerpColors(COLOR_EDGE_LIGHT, COLOR_EDGE_ACTIVE, plevenRise)
          edgeMat.opacity = lerp(0.32, 0.95, plevenRise)
        } else {
          edgeMat.color.copy(COLOR_EDGE_LIGHT)
          edgeMat.opacity = lerp(0.24, 0.38, waveLift)
        }
      }
    })

    if (plevenMatRef.current) {
      plevenMatRef.current.color.lerpColors(COLOR_REGION_DARK, COLOR_PLEVEN_RED, plevenRise)
      plevenMatRef.current.emissive.copy(COLOR_PLEVEN_EMISSIVE)
      plevenMatRef.current.emissiveIntensity = lerp(0, 0.52, plevenRise)
      plevenMatRef.current.roughness = lerp(0.78, 0.4, plevenRise)
      plevenMatRef.current.metalness = lerp(0.14, 0.24, plevenRise)
    }

    if (plevenLightRef.current) {
      plevenLightRef.current.intensity = lerp(0, 5.2, plevenRise)
    }

    if (glowPlaneMatRef.current) {
      glowPlaneMatRef.current.opacity = lerp(0.12, 0.85, plevenRise)
    }

    const [px, py, pz] = getPlevenPinPosition(p)
    if (pinGroupRef.current) {
      pinGroupRef.current.position.set(px, py - 0.08, pz)
      pinGroupRef.current.visible = p > 0.62
      const pinScale = smoothstep(clamp01((p - 0.62) / 0.28))
      pinGroupRef.current.scale.setScalar(Math.max(0.001, pinScale))
    }

    const isHigh = p >= 0.72
    if (isReduced || !isHigh) {
      pulseState.current.active = false
      pulseState.current.wasHigh = isHigh
      if (ringRef.current && ringMatRef.current) {
        ringRef.current.scale.setScalar(isHigh ? 1.55 : 0.6)
        ringMatRef.current.opacity = isHigh ? 0.42 : 0
      }
      if (ring2Ref.current && ring2MatRef.current) {
        ring2Ref.current.scale.setScalar(isHigh ? 2.1 : 0.6)
        ring2MatRef.current.opacity = isHigh ? 0.2 : 0
      }
    } else if (!pulseState.current.wasHigh) {
      pulseState.current.wasHigh = true
      pulseState.current.active = true
      pulseState.current.startedAt = performance.now()
    }

    invalidate()
  }, [progress, isReduced, regions, invalidate])

  // Кратък 3-циклов пулсиращ пръстен около Плевен — после спира за 0% idle натоварване (frameloop="demand").
  useFrame(() => {
    if (!pulseState.current.active || isReduced) {
      return
    }

    const cycleMs = 1750
    const maxDurationMs = cycleMs * 3
    const elapsed = performance.now() - pulseState.current.startedAt

    if (elapsed >= maxDurationMs) {
      pulseState.current.active = false
      if (ringRef.current && ringMatRef.current) {
        ringRef.current.scale.setScalar(1.55)
        ringMatRef.current.opacity = 0.42
      }
      if (ring2Ref.current && ring2MatRef.current) {
        ring2Ref.current.scale.setScalar(2.1)
        ring2MatRef.current.opacity = 0.2
      }
      invalidate()
      return
    }

    const t1 = (elapsed % cycleMs) / cycleMs
    const t2 = ((elapsed + cycleMs * 0.5) % cycleMs) / cycleMs

    if (ringRef.current && ringMatRef.current) {
      ringRef.current.scale.setScalar(lerp(0.65, 2.5, t1))
      ringMatRef.current.opacity = (1 - t1) * 0.72
    }

    if (ring2Ref.current && ring2MatRef.current) {
      ring2Ref.current.scale.setScalar(lerp(0.65, 2.5, t2))
      ring2MatRef.current.opacity = (1 - t2) * 0.52
    }

    invalidate()
  })

  const pleven = regions.find((r) => r.isActive)!

  return (
    <>
      <color attach="background" args={['#111111']} />

      {/* Осветление — без сенки в реално време */}
      <ambientLight intensity={0.48} color="#f7f3ef" />
      <hemisphereLight args={['#f7f3ef', '#1b1918', 0.65]} />
      <directionalLight position={[6, 11, 7]} intensity={1.4} color="#fff5ee" />
      <directionalLight position={[-7, 6, -6]} intensity={0.65} color="#f3ece7" />
      <pointLight
        ref={plevenLightRef}
        position={[pleven.worldX, PLEVEN_FINAL_HEIGHT + 1.15, pleven.worldZ]}
        color="#e3201f"
        distance={6.5}
        decay={1.8}
        intensity={0}
      />

      {/* Архитектурна повърхност (тъмна точкова маса + меко червено сияние) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <planeGeometry args={[44, 28]} />
        <meshBasicMaterial map={tableTexture} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[pleven.worldX, -0.005, pleven.worldZ]}>
        <planeGeometry args={[7.4, 7.4]} />
        <meshBasicMaterial
          ref={glowPlaneMatRef}
          map={glowTexture}
          transparent
          opacity={0.12}
          depthWrite={false}
        />
      </mesh>

      {/* 14-те области на Северна България */}
      <group>
        {regions.map((region, index) => (
          <mesh
            key={region.id}
            ref={(el) => {
              meshRefs.current[index] = el
            }}
            geometry={region.geometry}
            scale={[1, 0.055, 1]}
          >
            {region.isActive ? (
              <meshStandardMaterial
                ref={plevenMatRef}
                color="#2a2625"
                roughness={0.78}
                metalness={0.14}
              />
            ) : (
              <meshStandardMaterial color="#2a2625" roughness={0.78} metalness={0.14} />
            )}

            <lineSegments geometry={region.edges}>
              <lineBasicMaterial
                ref={(el) => {
                  edgeMatRefs.current[index] = el
                }}
                color="#f3ece7"
                transparent
                opacity={0.28}
              />
            </lineSegments>
          </mesh>
        ))}
      </group>

      {/* Пулсиращ пръстен + фина маркерна точка върху Плевен (място за кацане на щита) */}
      <group
        ref={pinGroupRef}
        position={[pleven.worldX, PLEVEN_FINAL_HEIGHT, pleven.worldZ]}
        visible={false}
      >
        <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, 0]}>
          <ringGeometry args={[0.38, 0.44, 48]} />
          <meshBasicMaterial
            ref={ringMatRef}
            color="#ff6b60"
            transparent
            opacity={0}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        <mesh ref={ring2Ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.032, 0]}>
          <ringGeometry args={[0.38, 0.43, 48]} />
          <meshBasicMaterial
            ref={ring2MatRef}
            color="#e3201f"
            transparent
            opacity={0}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>

        {/* Централен пин (основа за 3D щита) */}
        <mesh position={[0, 0.055, 0]}>
          <cylinderGeometry args={[0.09, 0.09, 0.05, 24]} />
          <meshStandardMaterial color="#ffffff" roughness={0.35} metalness={0.1} />
        </mesh>
        <mesh position={[0, 0.085, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.04, 24]} />
          <meshStandardMaterial
            color="#c80f0f"
            emissive="#c80f0f"
            emissiveIntensity={0.4}
            roughness={0.3}
          />
        </mesh>
      </group>
    </>
  )
}

export function MapScene3D({ progress, reducedMotion = false, onPinPosition }: MapScene3DProps) {
  const osReduced = usePrefersReducedMotion()
  const [webglReady] = useState(() => hasWebGLSupport())
  const labelRefs = useRef<(HTMLSpanElement | null)[]>([])

  const isReduced = reducedMotion || osReduced
  const effectiveProgress = isReduced ? 1 : clamp01(progress)

  useEffect(() => {
    if (onPinPosition) {
      onPinPosition(getPlevenPinPosition(effectiveProgress))
    }
  }, [effectiveProgress, onPinPosition])

  return (
    <div
      className="map3d"
      role="img"
      aria-label="Карта на Северна България — област Плевен"
    >
      {webglReady ? (
        <MapErrorBoundary>
          <Canvas
            frameloop="demand"
            dpr={[1, 1.5]}
            camera={{ position: [0, 8.2, 10.0], fov: CAMERA_FOV, near: 0.1, far: 80 }}
            gl={{ antialias: true, powerPreference: 'high-performance' }}
          >
            <CameraRig labelRefs={labelRefs} progress={effectiveProgress} />
            <MapContent progress={effectiveProgress} isReduced={isReduced} />
          </Canvas>

          {/* Етикети на всички 14 области (проектирани в 2D, скрити под 920 px чрез CSS) */}
          <div className="map3d__labels" aria-hidden="true">
            {LABEL_ANCHORS.map((anchor, index) => (
              <span
                key={anchor.id}
                ref={(el) => {
                  labelRefs.current[index] = el
                }}
                className={`map3d__label${anchor.isActive ? ' map3d__label--active' : ''}`}
              >
                {anchor.name}
              </span>
            ))}
          </div>
        </MapErrorBoundary>
      ) : (
        <StaticMapFallback />
      )}
    </div>
  )
}
