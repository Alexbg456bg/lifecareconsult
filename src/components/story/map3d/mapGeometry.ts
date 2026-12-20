import * as THREE from 'three'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js'
import { northRegions } from '../../../data/northBulgariaMap'

type NorthRegion = (typeof northRegions)[number]

export const PLEVEN_REGION_ID = 'BG-15'

// SVG viewBox е '0 0 1000 355'. Центрираме картата в (0, 0, 0) върху равнината XZ.
const VIEWBOX_CENTER_X = 500
const VIEWBOX_CENTER_Y = 177.5

export const MAP_WORLD_SCALE = 0.012
export const MAP_FLAT_HEIGHT = 0.055
export const MAP_BASE_HEIGHT = 0.3
export const PLEVEN_FINAL_HEIGHT = 0.92
export const PLEVEN_SHIELD_OFFSET_Y = 0.08

// Единствен източник на камерата (използва се от CameraRig и projectPlevenPin).
export const MAP_CAMERA_FOV = 34
export const MAP_CAMERA_ELEVATION_RAD = THREE.MathUtils.degToRad(39)
export const MAP_CAMERA_TARGET: [number, number, number] = [0, 0.16, 0.08]

/**
 * Позиция, цел и зрителен ъгъл на камерата за зададено съотношение width/height.
 * Гарантира, че всички 14 области (Видин → Добрич) се побират без изрязване.
 */
export function getMapCameraPose(aspect: number): {
  position: [number, number, number]
  target: [number, number, number]
  fov: number
} {
  const safeAspect = Math.max(aspect, 0.5)
  const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(MAP_CAMERA_FOV / 2))
  const distH = 6.75 / (tanHalfFov * safeAspect)
  const distV = 2.65 / tanHalfFov
  const dist = Math.max(distH, distV)

  return {
    position: [
      0,
      MAP_CAMERA_TARGET[1] + dist * Math.sin(MAP_CAMERA_ELEVATION_RAD),
      MAP_CAMERA_TARGET[2] + dist * Math.cos(MAP_CAMERA_ELEVATION_RAD),
    ],
    target: MAP_CAMERA_TARGET,
    fov: MAP_CAMERA_FOV,
  }
}

const projectionCamera = new THREE.PerspectiveCamera(MAP_CAMERA_FOV, 1, 0.1, 80)
const projectionVector = new THREE.Vector3()

/**
 * Проектира върха на пина на Плевен в пиксели спрямо горния ляв ъгъл на `.map3d`.
 * Използва същата `getMapCameraPose()`, която `CameraRig` прилага върху `<Canvas>`.
 */
export function projectPlevenPin(
  width: number,
  height: number,
  progress: number,
): { x: number; y: number } {
  const aspect = width / Math.max(height, 1)
  const pose = getMapCameraPose(aspect)
  projectionCamera.fov = pose.fov
  projectionCamera.aspect = aspect
  projectionCamera.position.set(...pose.position)
  projectionCamera.lookAt(...pose.target)
  projectionCamera.updateProjectionMatrix()
  projectionCamera.updateMatrixWorld()

  projectionVector.set(...getPlevenPinPosition(progress)).project(projectionCamera)
  return {
    x: (projectionVector.x * 0.5 + 0.5) * width,
    y: (-projectionVector.y * 0.5 + 0.5) * height,
  }
}

// Фини отмествания за етикети (същите като в 2D картата, за да не докосват граници или съседи).
export const LABEL_OFFSET: Record<string, [number, number]> = {
  'BG-05': [2, -2], // Видин
  'BG-06': [-26, 4], // Враца (да не се скрива зад издигнатия Плевен)
  'BG-04': [-18, 6], // Велико Търново
  'BG-25': [12, 2], // Търговище
  'BG-18': [-16, 6], // Русе
  'BG-17': [10, 16], // Разград
}

export function svgToWorldXZ(svgX: number, svgY: number): [number, number] {
  return [(svgX - VIEWBOX_CENTER_X) * MAP_WORLD_SCALE, (svgY - VIEWBOX_CENTER_Y) * MAP_WORLD_SCALE]
}

const plevenRegion = northRegions.find((region) => region.id === PLEVEN_REGION_ID)!
const [PLEVEN_X, PLEVEN_Z] = svgToWorldXZ(plevenRegion.cx, plevenRegion.cy)

/**
 * Позиция [x, y, z] на върха на област Плевен при progress = 1,
 * където може да „кацне“ 3D щитът от глава 2.
 */
export const PLEVEN_PIN_POSITION: [number, number, number] = [
  PLEVEN_X,
  PLEVEN_FINAL_HEIGHT + PLEVEN_SHIELD_OFFSET_Y,
  PLEVEN_Z,
]

export function getRegionHeight(region: NorthRegion, isActive: boolean): number {
  if (isActive) {
    return 0.38
  }
  // Дискретна релефна вариация по ширина/дължина (детерминирана, без Math.random).
  const offset = ((region.cx * 0.013 + region.cy * 0.021) % 1) * 0.1
  return MAP_BASE_HEIGHT + offset
}

export function getPlevenPinPosition(progress: number): [number, number, number] {
  const clamped = Math.max(0, Math.min(1, progress))
  const waveLift = getWaveLift(plevenRegion.cx, clamped)
  const baseHeight = lerp(MAP_FLAT_HEIGHT, 0.38, waveLift)
  const plevenRise = smoothstep(clamp01((clamped - 0.56) / 0.36))
  const height = lerp(baseHeight, PLEVEN_FINAL_HEIGHT, plevenRise)
  return [PLEVEN_X, height + PLEVEN_SHIELD_OFFSET_Y, PLEVEN_Z]
}

export function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value))
}

export function lerp(start: number, end: number, t: number): number {
  return start + (end - start) * t
}

export function smoothstep(t: number): number {
  const x = clamp01(t)
  return x * x * (3 - 2 * x)
}

const minCx = Math.min(...northRegions.map((r) => r.cx))
const maxCx = Math.max(...northRegions.map((r) => r.cx))

/**
 * Вълнообразно издигане от запад (Видин) на изток (Добрич) в диапазона progress 0..0.6.
 */
export function getWaveLift(cx: number, progress: number): number {
  const t = (cx - minCx) / (maxCx - minCx)
  const start = t * 0.32
  const duration = 0.28
  return smoothstep(clamp01((progress - start) / duration))
}

export type RegionMeshData = {
  id: string
  name: string
  isActive: boolean
  cx: number
  worldX: number
  worldZ: number
  labelX: number
  labelZ: number
  restHeight: number
  geometry: THREE.ExtrudeGeometry
  edges: THREE.EdgesGeometry
}

/**
 * Парсва SVG пътищата от northBulgariaMap.ts във валидни Three.js форми
 * с правилна ориентация (север = -Z, юг = +Z, изток = +X, височина = +Y).
 */
export function buildRegionGeometries(): RegionMeshData[] {
  const loader = new SVGLoader()

  return northRegions.map((region) => {
    const isActive = region.id === PLEVEN_REGION_ID
    const svgSnippet = `<svg xmlns="http://www.w3.org/2000/svg"><path d="${region.d}" /></svg>`
    const parsed = loader.parse(svgSnippet)
    const shapes: THREE.Shape[] = []

    parsed.paths.forEach((svgPath) => {
      svgPath.subPaths.forEach((subPath) => {
        const pts = subPath.getPoints()
        if (pts.length < 3) {
          return
        }
        const transformed = pts.map(
          (p) =>
            new THREE.Vector2(
              (p.x - VIEWBOX_CENTER_X) * MAP_WORLD_SCALE,
              -(p.y - VIEWBOX_CENTER_Y) * MAP_WORLD_SCALE,
            ),
        )
        const shape = new THREE.Shape(transformed)
        shapes.push(shape)
      })
    })

    // Екструдираме с базова височина 1 и скалираме mesh.scale.y за плавни 60 fps анимации.
    const geometry = new THREE.ExtrudeGeometry(shapes, {
      depth: 1,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.018,
      bevelSegments: 2,
      curveSegments: 2,
    })

    // Завъртаме от локална XY + екструзия Z към равнината XZ + височина +Y.
    geometry.rotateX(-Math.PI / 2)
    geometry.computeVertexNormals()

    const edges = new THREE.EdgesGeometry(geometry, 42)
    const [worldX, worldZ] = svgToWorldXZ(region.cx, region.cy)
    const [dx, dy] = LABEL_OFFSET[region.id] ?? [0, 0]
    const [labelX, labelZ] = svgToWorldXZ(region.cx + dx, region.cy + dy)

    return {
      id: region.id,
      name: region.name,
      isActive,
      cx: region.cx,
      worldX,
      worldZ,
      labelX,
      labelZ,
      restHeight: getRegionHeight(region, isActive),
      geometry,
      edges,
    }
  })
}

export function disposeRegionGeometries(regions: RegionMeshData[]): void {
  regions.forEach((region) => {
    region.geometry.dispose()
    region.edges.dispose()
  })
}

/**
 * Лека текстура за мека фалшива сянка и деликатно червено сияние върху тъмния макет
 * (без скъпи сенки в реално време).
 */
export function createFloorGlowTexture(): THREE.CanvasTexture {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!

  ctx.clearRect(0, 0, size, size)

  // Меко топло сияние около центъра на картата
  const baseGrad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2)
  baseGrad.addColorStop(0, 'rgba(200, 15, 15, 0.22)')
  baseGrad.addColorStop(0.38, 'rgba(200, 15, 15, 0.08)')
  baseGrad.addColorStop(0.7, 'rgba(17, 17, 17, 0)')
  ctx.fillStyle = baseGrad
  ctx.fillRect(0, 0, size, size)

  const texture = new THREE.CanvasTexture(canvas)
  texture.needsUpdate = true
  return texture
}

/**
 * Дискретна точкова мрежа за архитектурната маса под картата.
 */
export function createTableGridTexture(): THREE.CanvasTexture {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = '#111111'
  ctx.fillRect(0, 0, size, size)

  ctx.fillStyle = 'rgba(243, 236, 231, 0.09)'
  const step = 32
  for (let x = step / 2; x < size; x += step) {
    for (let y = step / 2; y < size; y += step) {
      ctx.beginPath()
      ctx.arc(x, y, 1.15, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(8, 5)
  texture.needsUpdate = true
  return texture
}
