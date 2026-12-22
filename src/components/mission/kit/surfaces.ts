import * as THREE from 'three'

/**
 * Общите материали на 3D света (един екземпляр за целия сайт). Цветът идва от върховете,
 * затова тук са само „усещанията“: дърво, мазилка, метал, плочки, листа...
 * Текстурите са процедурни (без външни файлове и заявки).
 *
 * ЗАБЕЛЕЖКА: `suit`, `gloss` и `glow` НЕ се променят — ползват се за техниците и вредителите.
 */
export type Surface =
  | 'matte'
  | 'plaster'
  | 'concrete'
  | 'wood'
  | 'metal'
  | 'fabric'
  | 'gloss'
  | 'glass'
  | 'glow'
  | 'suit'
  | 'tile'
  | 'leaf'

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

function makeCanvas(size: number, seed: number, paint: Paint) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx) paint(ctx, size, mulberry(seed))
  return canvas
}

function toTexture(canvas: HTMLCanvasElement, srgb: boolean) {
  const t = new THREE.CanvasTexture(canvas)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 4
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  return t
}

function canvasTexture(size: number, seed: number, paint: Paint, srgb: boolean) {
  return toTexture(makeCanvas(size, seed, paint), srgb)
}

/** Генерира bump/roughness карта от същия рисуващ код, преизползвайки canvas логиката. */
function pairTextures(size: number, seed: number, paintColor: Paint, paintBump: Paint, paintRough?: Paint) {
  const map = toTexture(makeCanvas(size, seed, paintColor), true)
  const bumpMap = toTexture(makeCanvas(size, seed, paintBump), false)
  const roughnessMap = paintRough ? toTexture(makeCanvas(size, seed, paintRough), false) : undefined
  return { map, bumpMap, roughnessMap }
}

/** Мазилка: меки движения с маламашка и фини минерални зрънца (светла, за да пази цвета). */
const plasterColor: Paint = (ctx, size, random) => {
  ctx.fillStyle = '#efefef'
  ctx.fillRect(0, 0, size, size)
  // Меки петна от маламашка (повтарящи се по краищата)
  for (let i = 0; i < 420; i += 1) {
    const v = 228 + Math.round((random() - 0.5) * 28)
    const rx = 10 + random() * 34
    const ry = 6 + random() * 18
    const ang = (random() - 0.5) * Math.PI
    const x = random() * size
    const y = random() * size
    ctx.fillStyle = `rgba(${v},${v},${v},0.16)`
    for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
      if (x + dx < -rx || x + dx > size + rx || y + dy < -ry || y + dy > size + ry) continue
      ctx.save()
      ctx.translate(x + dx, y + dy)
      ctx.rotate(ang)
      ctx.beginPath()
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
  }
  // Фини зрънца
  for (let i = 0; i < 1800; i += 1) {
    const v = 205 + Math.round((random() - 0.5) * 44)
    ctx.fillStyle = `rgba(${v},${v},${v},0.18)`
    ctx.fillRect(random() * size, random() * size, 1.5, 1.5)
  }
}

const plasterBump: Paint = (ctx, size, random) => {
  ctx.fillStyle = '#808080'
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < 420; i += 1) {
    const v = 128 + Math.round((random() - 0.5) * 68)
    const rx = 8 + random() * 28
    const ry = 5 + random() * 16
    const ang = (random() - 0.5) * Math.PI
    const x = random() * size
    const y = random() * size
    ctx.fillStyle = `rgba(${v},${v},${v},0.2)`
    for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
      if (x + dx < -rx || x + dx > size + rx || y + dy < -ry || y + dy > size + ry) continue
      ctx.save()
      ctx.translate(x + dx, y + dy)
      ctx.rotate(ang)
      ctx.beginPath()
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
  }
}

/** Бетон: агрегатни петна, фини пори и деликатни пукнатини (без тежки тъмни кръгове). */
const drawConcreteCracks = (ctx: CanvasRenderingContext2D, size: number, random: () => number, color: string, width: number) => {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  for (let c = 0; c < 4; c += 1) {
    let x = random() * size
    let y = random() * size
    let ang = random() * Math.PI * 2
    ctx.beginPath()
    ctx.moveTo(x, y)
    const steps = 6 + Math.floor(random() * 6)
    for (let s = 0; s < steps; s += 1) {
      ang += (random() - 0.5) * 0.9
      const len = 10 + random() * 22
      x += Math.cos(ang) * len
      y += Math.sin(ang) * len
      ctx.lineTo(x, y)
    }
    ctx.stroke()
  }
}

const concreteColor: Paint = (ctx, size, random) => {
  ctx.fillStyle = '#e4e4e4'
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < 650; i += 1) {
    const v = 218 + Math.round((random() - 0.5) * 44)
    const r = 4 + random() * 22
    const x = random() * size
    const y = random() * size
    ctx.fillStyle = `rgba(${v},${v},${v},0.16)`
    for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
      if (x + dx < -r || x + dx > size + r || y + dy < -r || y + dy > size + r) continue
      ctx.beginPath()
      ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  for (let i = 0; i < 2400; i += 1) {
    const v = 188 + Math.round((random() - 0.5) * 76)
    ctx.fillStyle = `rgba(${v},${v},${v},0.22)`
    const r = 0.7 + random() * 2.1
    ctx.fillRect(random() * size, random() * size, r, r)
  }
  drawConcreteCracks(ctx, size, random, 'rgba(95,95,95,0.28)', 1.1)
}

const concreteBump: Paint = (ctx, size, random) => {
  ctx.fillStyle = '#888888'
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < 650; i += 1) {
    const v = 136 + Math.round((random() - 0.5) * 56)
    const r = 3 + random() * 18
    const x = random() * size
    const y = random() * size
    ctx.fillStyle = `rgba(${v},${v},${v},0.18)`
    for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
      if (x + dx < -r || x + dx > size + r || y + dy < -r || y + dy > size + r) continue
      ctx.beginPath()
      ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  for (let i = 0; i < 2400; i += 1) {
    const v = 110 + Math.round((random() - 0.5) * 90)
    ctx.fillStyle = `rgba(${v},${v},${v},0.26)`
    ctx.fillRect(random() * size, random() * size, 1.8, 1.8)
  }
  drawConcreteCracks(ctx, size, random, 'rgba(30,30,30,0.65)', 1.8)
}

const concreteRough: Paint = (ctx, size, random) => {
  ctx.fillStyle = 'rgb(228,228,228)'
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < 500; i += 1) {
    const v = 212 + Math.round(random() * 40)
    ctx.fillStyle = `rgba(${v},${v},${v},0.35)`
    const r = 6 + random() * 24
    ctx.beginPath()
    ctx.arc(random() * size, random() * size, r, 0, Math.PI * 2)
    ctx.fill()
  }
}

/** Дърво: ясни дъски, жилки, фуги, напречни снадки и чворове. */
const paintPlanks = (mode: 'color' | 'bump' | 'rough'): Paint => (ctx, size, random) => {
  const rows = 4
  const h = size / rows
  for (let r = 0; r < rows; r += 1) {
    const shade = Math.round((random() - 0.5) * 26)
    const base = mode === 'color' ? 232 + shade : mode === 'bump' ? 148 + shade * 0.4 : 176 + shade * 0.5
    ctx.fillStyle = `rgb(${base},${base},${base})`
    ctx.fillRect(0, r * h, size, h)

    // Жилки на дървесината
    const lines = 38
    for (let i = 0; i < lines; i += 1) {
      const y = r * h + random() * h
      const wave = (random() - 0.5) * 9
      const alpha = mode === 'color' ? 0.08 + random() * 0.14 : 0.12 + random() * 0.18
      const val = mode === 'color' ? (random() > 0.35 ? 110 : 255) : mode === 'bump' ? 92 : 204
      ctx.strokeStyle = `rgba(${val},${val},${val},${alpha})`
      ctx.lineWidth = 0.7 + random() * 2.1
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.bezierCurveTo(size * 0.33, y + wave, size * 0.66, y - wave * 0.8, size, y)
      ctx.stroke()
    }

    // 1–2 чвора на дъска
    const knots = 1 + (random() > 0.55 ? 1 : 0)
    for (let k = 0; k < knots; k += 1) {
      const kx = (0.14 + random() * 0.72) * size
      const ky = r * h + (0.25 + random() * 0.5) * h
      const rx = 10 + random() * 11
      const ry = 4 + random() * 4.5
      for (let ring = 3; ring >= 1; ring -= 1) {
        const kr = ring / 3
        ctx.fillStyle =
          mode === 'color'
            ? `rgba(${90 + ring * 26},${90 + ring * 26},${90 + ring * 26},0.22)`
            : mode === 'bump'
              ? `rgba(${60 + ring * 28},${60 + ring * 28},${60 + ring * 28},0.35)`
              : 'rgba(215,215,215,0.28)'
        ctx.beginPath()
        ctx.ellipse(kx, ky, rx * kr, ry * kr, (random() - 0.5) * 0.18, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    // Хоризонтална фуга между дъските
    ctx.fillStyle = mode === 'color' ? 'rgba(52,52,52,0.52)' : mode === 'bump' ? 'rgb(24,24,24)' : 'rgb(235,235,235)'
    ctx.fillRect(0, r * h, size, 3.2)

    // Напречна снадка (шахматно разместена)
    const jx = ((r * 0.37 + 0.22) % 1) * size
    ctx.fillRect(jx, r * h, 2.2, h)
  }
}

/** Плат: ясна ленена тъкан с кръстосани нишки. */
const fabricColor: Paint = (ctx, size, random) => {
  ctx.fillStyle = '#ececec'
  ctx.fillRect(0, 0, size, size)
  const n = 32
  const s = size / n
  for (let i = 0; i < n; i += 1) {
    const vH = 222 + Math.round((random() - 0.5) * 20)
    const vV = 226 + Math.round((random() - 0.5) * 20)
    ctx.fillStyle = `rgba(${vH},${vH},${vH},0.45)`
    ctx.fillRect(0, i * s, size, s * 0.62)
    ctx.fillStyle = `rgba(${vV},${vV},${vV},0.35)`
    ctx.fillRect(i * s, 0, s * 0.62, size)
  }
  for (let x = 0; x < n; x += 1) {
    for (let y = 0; y < n; y += 1) {
      ctx.fillStyle = (x + y) % 2 ? 'rgba(80,80,80,0.09)' : 'rgba(255,255,255,0.22)'
      ctx.fillRect(x * s, y * s, s, s)
    }
  }
}

const fabricBump: Paint = (ctx, size) => {
  ctx.fillStyle = '#606060'
  ctx.fillRect(0, 0, size, size)
  const n = 32
  const s = size / n
  for (let x = 0; x < n; x += 1) {
    for (let y = 0; y < n; y += 1) {
      ctx.fillStyle = (x + y) % 2 ? '#b8b8b8' : '#787878'
      ctx.fillRect(x * s + 0.8, y * s + 0.8, s - 1.6, s - 1.6)
    }
  }
}

/** Метал: фино шлайфани хоризонтални линии. */
const paintMetal = (mode: 'color' | 'bump' | 'rough'): Paint => (ctx, size, random) => {
  const base = mode === 'color' ? 236 : mode === 'bump' ? 128 : 96
  ctx.fillStyle = `rgb(${base},${base},${base})`
  ctx.fillRect(0, 0, size, size)
  for (let y = 0; y < size; y += 1) {
    const d = Math.round((random() - 0.5) * (mode === 'color' ? 22 : mode === 'bump' ? 42 : 34))
    const v = Math.max(0, Math.min(255, base + d))
    ctx.fillStyle = `rgba(${v},${v},${v},0.42)`
    ctx.fillRect(0, y, size, 1)
  }
}

/** Плочки (нова повърхност `tile`): 4×4 гланцирани керамични плочки с матови фуги. */
const paintTile = (mode: 'color' | 'bump' | 'rough'): Paint => (ctx, size, random) => {
  const n = 4
  const step = size / n
  const grout = Math.max(4, size * 0.015)
  ctx.fillStyle = mode === 'color' ? '#c8c8c8' : mode === 'bump' ? '#2c2c2c' : '#e8e8e8'
  ctx.fillRect(0, 0, size, size)
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      const v = mode === 'color' ? 238 + Math.round((random() - 0.5) * 18) : mode === 'bump' ? 215 + Math.round((random() - 0.5) * 16) : 54 + Math.round((random() - 0.5) * 16)
      ctx.fillStyle = `rgb(${v},${v},${v})`
      ctx.fillRect(c * step + grout / 2, r * step + grout / 2, step - grout, step - grout)
      if (mode === 'color') {
        // Лек отблясък по горния ръб на плочката
        ctx.fillStyle = 'rgba(255,255,255,0.35)'
        ctx.fillRect(c * step + grout / 2, r * step + grout / 2, step - grout, 3)
        ctx.fillStyle = 'rgba(80,80,80,0.1)'
        ctx.fillRect(c * step + grout / 2, (r + 1) * step - grout / 2 - 3, step - grout, 3)
      }
    }
  }
}

/** Листа (нова повърхност `leaf`): органична жилка за стайни и дворни растения. */
const paintLeaf = (mode: 'color' | 'bump'): Paint => (ctx, size, random) => {
  ctx.fillStyle = mode === 'color' ? '#eaeaea' : '#808080'
  ctx.fillRect(0, 0, size, size)
  ctx.strokeStyle = mode === 'color' ? 'rgba(255,255,255,0.32)' : 'rgba(210,210,210,0.55)'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(size / 2, 0)
  ctx.lineTo(size / 2, size)
  ctx.stroke()
  ctx.lineWidth = 2
  for (let i = 0; i < 10; i += 1) {
    const y = (i / 10) * size + random() * 10
    ctx.strokeStyle = mode === 'color' ? 'rgba(130,130,130,0.14)' : 'rgba(180,180,180,0.4)'
    ctx.beginPath()
    ctx.moveTo(size / 2, y)
    ctx.quadraticCurveTo(size * 0.25, y - 14, 0, y - 28)
    ctx.moveTo(size / 2, y)
    ctx.quadraticCurveTo(size * 0.75, y - 14, size, y - 28)
    ctx.stroke()
  }
}

/** Гънките на защитния гащеризон. НЕ СЕ ПРОМЕНЯ. */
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
  const plaster = pairTextures(512, 11, plasterColor, plasterBump)
  const concrete = pairTextures(512, 23, concreteColor, concreteBump, concreteRough)
  const wood = pairTextures(512, 37, paintPlanks('color'), paintPlanks('bump'), paintPlanks('rough'))
  const fabric = pairTextures(256, 5, fabricColor, fabricBump)
  const metal = pairTextures(256, 47, paintMetal('color'), paintMetal('bump'), paintMetal('rough'))
  const tile = pairTextures(512, 83, paintTile('color'), paintTile('bump'), paintTile('rough'))
  const leaf = pairTextures(256, 97, paintLeaf('color'), paintLeaf('bump'))
  const suitBump = canvasTexture(256, 71, creases, false)

  const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ vertexColors: true, ...p })
  cache = {
    matte: std({ roughness: 0.85, metalness: 0 }),
    plaster: std({ roughness: 0.92, metalness: 0, map: plaster.map, bumpMap: plaster.bumpMap, bumpScale: 0.012 }),
    concrete: std({ roughness: 1, metalness: 0, map: concrete.map, bumpMap: concrete.bumpMap, bumpScale: 0.022, roughnessMap: concrete.roughnessMap }),
    wood: std({ roughness: 1, metalness: 0, map: wood.map, bumpMap: wood.bumpMap, bumpScale: 0.018, roughnessMap: wood.roughnessMap }),
    metal: std({ roughness: 1, metalness: 0.78, map: metal.map, bumpMap: metal.bumpMap, bumpScale: 0.008, roughnessMap: metal.roughnessMap }),
    fabric: std({ roughness: 0.98, metalness: 0, map: fabric.map, bumpMap: fabric.bumpMap, bumpScale: 0.014 }),
    tile: std({ roughness: 1, metalness: 0.02, map: tile.map, bumpMap: tile.bumpMap, bumpScale: 0.02, roughnessMap: tile.roughnessMap }),
    leaf: std({ roughness: 0.58, metalness: 0, map: leaf.map, bumpMap: leaf.bumpMap, bumpScale: 0.015 }),
    // Непроменени материали (suit, gloss, glow):
    gloss: std({ roughness: 0.22, metalness: 0.05 }),
    glass: std({ roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.28, depthWrite: false }),
    suit: std({ roughness: 0.78, metalness: 0, bumpMap: suitBump, bumpScale: 2.4 }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  }
  return cache
}
