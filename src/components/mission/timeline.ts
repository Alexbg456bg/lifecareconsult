/** Ключови кадри с монотонна кубична интерполация (PCHIP): плавно, без „прехвърляне“ през стени. */

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
export const mix = (a: number, b: number, k: number) => a + (b - a) * k
export const smooth = (a: number, b: number, v: number) => {
  const k = clamp01((v - a) / (b - a))
  return k * k * (3 - 2 * k)
}
/** 0 → 1 → 1 → 0 */
export const windowed = (a: number, b: number, c: number, d: number, v: number) => smooth(a, b, v) * (1 - smooth(c, d, v))

export type Key = { t: number; v: number[] }

export class Track {
  private slopes: number[][]
  private keys: Key[]
  readonly size: number

  constructor(keys: Key[]) {
    this.keys = keys
    this.size = keys[0].v.length
    const n = keys.length
    this.slopes = keys.map(() => new Array<number>(this.size).fill(0))
    for (let c = 0; c < this.size; c += 1) {
      const d: number[] = []
      for (let i = 0; i < n - 1; i += 1) d.push((keys[i + 1].v[c] - keys[i].v[c]) / (keys[i + 1].t - keys[i].t))
      for (let i = 1; i < n - 1; i += 1) {
        if (d[i - 1] * d[i] <= 0) continue
        const h0 = keys[i].t - keys[i - 1].t
        const h1 = keys[i + 1].t - keys[i].t
        const w1 = 2 * h1 + h0
        const w2 = h1 + 2 * h0
        this.slopes[i][c] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])
      }
    }
  }

  sample(t: number, out: number[]) {
    const { keys, slopes } = this
    const last = keys.length - 1
    if (t <= keys[0].t) return this.copy(keys[0].v, out)
    if (t >= keys[last].t) return this.copy(keys[last].v, out)
    let i = 0
    while (t > keys[i + 1].t) i += 1
    const h = keys[i + 1].t - keys[i].t
    const s = (t - keys[i].t) / h
    const s2 = s * s
    const s3 = s2 * s
    for (let c = 0; c < this.size; c += 1) {
      out[c] =
        (2 * s3 - 3 * s2 + 1) * keys[i].v[c] +
        (s3 - 2 * s2 + s) * h * slopes[i][c] +
        (-2 * s3 + 3 * s2) * keys[i + 1].v[c] +
        (s3 - s2) * h * slopes[i + 1][c]
    }
    return out
  }

  private copy(v: number[], out: number[]) {
    for (let c = 0; c < this.size; c += 1) out[c] = v[c]
    return out
  }
}

/** Скролът спира за малко при всяка сцена: около цялото число движението е бавно, между сцените — бързо. */
export function dwell(t: number) {
  const i = Math.floor(t)
  const f = t - i
  return i + 0.14 * f + 0.86 * smooth(0.2, 0.8, f)
}
