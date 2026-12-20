import { useEffect, useRef, useState, type RefObject } from 'react'
import * as THREE from 'three'

import { MapScene3D } from './MapScene3D'
import { getPlevenPinPosition } from './map3d/mapGeometry'
import { ShieldPicture } from './ShieldPicture'

/**
 * Глава 5 — сцената (зарежда се отложено): 3D картата на Antigravity (MapScene3D)
 * плюс щитът от глава 2, който се спуска и „каца“ върху Плевен.
 *
 * progressRef.current (0..1) идва от скрола:
 *   0.00–0.72  картата се издига (progress на MapScene3D = p / 0.72)
 *   0.60–0.96  щитът се спуска отгоре, сглобява трите си части и каца върху пина на Плевен
 *
 * Щитът е лек SVG слой над картата (без второ WebGL платно). Позицията на пина се проектира
 * на екрана със същата камера, която MapScene3D настройва (CameraRig).
 */

// Трябва да съвпадат с константите в MapScene3D.tsx (CameraRig) — иначе щитът няма да уцели Плевен.
const CAMERA_FOV = 34
const CAMERA_ELEVATION_RAD = THREE.MathUtils.degToRad(39)
const CAMERA_TARGET = new THREE.Vector3(0, 0.16, 0.08)

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}

const MAP_END = 0.72
/** Къде е долният връх на щита в квадратната кутия на ShieldPicture (viewBox -1.6 -1.35 3.2 2.85). */
const TIP_RATIO = (1 - 2.85 / 3.2) / 2 + (1.12 + 1.35) / 3.2
/** Стъпка на прогреса към MapScene3D: по-малко пререндерирания при скрол. */
const MAP_STEP = 0.004

function makeProjector() {
  const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 80)
  const point = new THREE.Vector3()
  return (width: number, height: number, position: [number, number, number]) => {
    const aspect = width / Math.max(height, 1)
    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2))
    const dist = Math.max(6.75 / (tanHalfFov * aspect), 2.65 / tanHalfFov)
    camera.aspect = aspect
    camera.position.set(
      0,
      CAMERA_TARGET.y + dist * Math.sin(CAMERA_ELEVATION_RAD),
      CAMERA_TARGET.z + dist * Math.cos(CAMERA_ELEVATION_RAD),
    )
    camera.lookAt(CAMERA_TARGET)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    point.set(...position).project(camera)
    return { x: (point.x * 0.5 + 0.5) * width, y: (-point.y * 0.5 + 0.5) * height }
  }
}

export type MapStage3DProps = {
  progressRef: RefObject<number>
  reducedMotion: boolean
  /** false, когато главата е извън екрана — тогава цикълът спира */
  active: boolean
}

export default function MapStage3D({ progressRef, reducedMotion, active }: MapStage3DProps) {
  const [mapProgress, setMapProgress] = useState(reducedMotion ? 1 : 0)
  const [spread, setSpread] = useState(reducedMotion ? 0 : 1)
  const wrapRef = useRef<HTMLDivElement>(null)
  const shieldRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const wrap = wrapRef.current
    const shield = shieldRef.current
    if (!wrap || !shield || !active) return

    const project = makeProjector()
    let frame = 0
    let shown = reducedMotion ? 1 : 0
    let lastMap = -1
    let lastSpread = -1

    const loop = () => {
      const target = reducedMotion ? 1 : clamp01(progressRef.current ?? 0)
      shown += (target - shown) * 0.18
      if (Math.abs(target - shown) < 0.0005) shown = target
      const p = shown

      const map = Math.round(clamp01(p / MAP_END) / MAP_STEP) * MAP_STEP
      if (map !== lastMap) {
        lastMap = map
        setMapProgress(map)
      }

      const land = smooth(0.6, 0.96, p)
      // Щитът идва разделен (както завършва глава 2) и се сглобява по време на спускането.
      const nextSpread = Math.round((1 - smooth(0.62, 0.86, p)) * 20) / 20
      if (nextSpread !== lastSpread) {
        lastSpread = nextSpread
        setSpread(nextSpread)
      }

      const { width, height } = wrap.getBoundingClientRect()
      const pin = project(width, height, getPlevenPinPosition(clamp01(p / MAP_END)))
      const size = Math.max(44, Math.min(78, width * 0.07))
      const startScale = 2.4
      const scale = startScale + (1 - startScale) * land
      const fromY = -size * 2
      // Долният връх на щита (82.6 % от височината на SVG кутията) стъпва точно върху пина.
      const y = fromY + (pin.y - size * TIP_RATIO - fromY) * land
      shield.style.width = `${size}px`
      shield.style.height = `${size}px`
      shield.style.transform = `translate(${(pin.x - size / 2).toFixed(1)}px, ${y.toFixed(1)}px) scale(${scale.toFixed(3)})`
      shield.style.opacity = smooth(0.58, 0.68, p).toFixed(3)

      frame = window.requestAnimationFrame(loop)
    }

    frame = window.requestAnimationFrame(loop)
    return () => window.cancelAnimationFrame(frame)
  }, [progressRef, reducedMotion, active])

  return (
    <div className="story-map__view" ref={wrapRef}>
      <MapScene3D progress={mapProgress} reducedMotion={reducedMotion} />
      <div className="story-map__shield" ref={shieldRef} aria-hidden="true">
        <ShieldPicture spread={spread} className="story-map__shield-svg" />
      </div>
    </div>
  )
}
