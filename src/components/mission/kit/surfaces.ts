import * as THREE from 'three'

/**
 * Общите материали на 3D света (един екземпляр за целия сайт). Цветът идва от върховете,
 * затова тук са само „усещанията“: дърво, мазилка, метал... Текстурите са процедурни (без файлове).
 */
export type Surface = 'matte' | 'plaster' | 'concrete' | 'wood' | 'metal' | 'fabric' | 'gloss' | 'glass' | 'glow' | 'suit'

type Paint = (ctx: CanvasRenderingContext2D, size: number, random: () => number) => void

function mulberry(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), a | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function canvasTexture(size: number, seed: number, paint: Paint, srgb: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx) paint(ctx, size, mulberry(seed))
  const t = new THREE.CanvasTexture(canvas)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 4
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  return t
}

const speckle =
  (base: number, spread: number, dots: number, max: number): Paint =>
  (ctx, size, random) => {
    ctx.fillStyle = `rgb(${base},${base},${base})`
    ctx.fillRect(0, 0, size, size)
    for (let i = 0; i < dots; i += 1) {
      const v = Math.round(base + (random() - 0.5) * spread)
      ctx.fillStyle = `rgba(${v},${v},${v},${0.12 + random() * 0.3})`
      const r = 0.5 + random() * max
      const x = random() * size
      const y = random() * size
      // Повтаря се по краищата, за да няма видим шев.
      for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
        if (x + dx < -r || x + dx > size + r || y + dy < -r || y + dy > size + r) continue
        ctx.beginPath()
        ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }

const planks: Paint = (ctx, size, random) => {
  const rows = 4
  const h = size / rows
  for (let r = 0; r < rows; r += 1) {
    const v = 214 + Math.round((random() - 0.5) * 38)
    ctx.fillStyle = `rgb(${v},${v},${v})`
    ctx.fillRect(0, r * h, size, h)
    for (let i = 0; i < 26; i += 1) {
      const y = r * h + random() * h
      ctx.strokeStyle = `rgba(60,60,60,${0.05 + random() * 0.14})`
      ctx.lineWidth = 0.5 + random() * 1.6
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.bezierCurveTo(size * 0.33, y + (random() - 0.5) * 6, size * 0.66, y + (random() - 0.5) * 6, size, y)
      ctx.stroke()
    }
    ctx.fillStyle = 'rgba(20,20,20,0.55)'
    ctx.fillRect(0, r * h, size, 1.6)
  }
}

const weave: Paint = (ctx, size) => {
  ctx.fillStyle = '#e4e4e4'
  ctx.fillRect(0, 0, size, size)
  const n = 32
  const s = size / n
  for (let x = 0; x < n; x += 1)
    for (let y = 0; y < n; y += 1) {
      ctx.fillStyle = (x + y) % 2 ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.25)'
      ctx.fillRect(x * s, y * s, s, s)
    }
}

/** Гънките на защитния гащеризон. */
const creases: Paint = (ctx, size, random) => {
  ctx.fillStyle = '#808080'
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < 46; i += 1) {
    const x = random() * size
    const y = random() * size
    const len = 18 + random() * 60
    const a = (random() - 0.5) * 1.5 + (random() > 0.5 ? 0 : Math.PI)
    const v = random() > 0.5 ? 235 : 40
    for (let k = 5; k > 0; k -= 1) {
      ctx.strokeStyle = `rgba(${v},${v},${v},0.09)`
      ctx.lineWidth = k * 2.2
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.5 + 8, y + Math.sin(a) * len * 0.5 - 8, x + Math.cos(a) * len, y + Math.sin(a) * len)
      ctx.stroke()
    }
  }
}

let cache: Record<Surface, THREE.Material> | null = null

export function surfaces(): Record<Surface, THREE.Material> {
  if (cache) return cache
  const plaster = canvasTexture(256, 11, speckle(236, 46, 900, 7), true)
  const concrete = canvasTexture(256, 23, speckle(214, 110, 1500, 6), true)
  const wood = canvasTexture(256, 37, planks, true)
  const fabric = canvasTexture(128, 5, weave, true)
  const suitBump = canvasTexture(256, 71, creases, false)
  const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ vertexColors: true, ...p })
  cache = {
    matte: std({ roughness: 0.85, metalness: 0 }),
    plaster: std({ roughness: 0.95, metalness: 0, map: plaster }),
    concrete: std({ roughness: 0.9, metalness: 0, map: concrete }),
    wood: std({ roughness: 0.72, metalness: 0, map: wood }),
    metal: std({ roughness: 0.36, metalness: 0.75 }),
    fabric: std({ roughness: 1, metalness: 0, map: fabric }),
    gloss: std({ roughness: 0.22, metalness: 0.05 }),
    glass: std({ roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.28, depthWrite: false }),
    suit: std({ roughness: 0.78, metalness: 0, bumpMap: suitBump, bumpScale: 2.4 }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  }
  return cache
}
