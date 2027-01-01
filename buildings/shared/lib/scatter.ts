import { hash2, type Point2 } from "astra-canvas"

type SprigParams = Record<string, number>
const sprigKeys = ["", "stem", "deep", "low", "young", "edge", "snow", "dim"]

function needle(x: number, y: number, z: number, seed: number, { h, r, cap, shift, tiers }: SprigParams) {
  const t = y / h,
    radius = Math.hypot(x, z)
  if (radius < 0.1) return y >= h - 1 ? 6 : t < 0.82 ? 1 : 2
  if (t < 0.1 || radius > r + 0.5 || y >= h - 1) return 0
  const az = Math.atan2(z, x)
  const cut = hash2(x, z, seed),
    light = hash2(x + 2 * y, z, seed + 8)
  const phase = (t - 0.225) * tiers + radius * 0.17
  const lane = Math.floor(phase + 0.5),
    dy = phase - lane
  const crown = (r * (1.18 - t * 1.13) + 0.37) * (lane % 2 ? 0.91 : 1.04)
  const fan = Math.cos(az * (5 + (lane % 3)) + lane * 3.1 + shift)
  const limit = crown * (0.83 + 0.145 * fan + 0.21 * cut)
  if (radius <= 1 && t > 0.21) return y === h - 2 && cap > 0.35 ? 6 : t > 0.72 ? 3 : 2
  if (radius > limit || lane < 0 || dy < -0.38 || dy > 0.445) return 0
  if (dy > 0.405 - tiers / h && cut < cap + 0.06 * fan && dy > -0.08) return light > 0.4 ? 6 : 7
  return light < 0.27 ? 2 : light < 0.62 ? 3 : light < 0.92 ? 4 : 5
}

// 只保留与树干六面连通的针叶与覆雪，每个参数实例仅预计算一次。
const needlesCache = new WeakMap<SprigParams, Uint8Array>()

/**
 * 六连通分层针叶/覆雪冷杉树冠体素采样器（提炼自 first-spring 并供各世界林带共用）。
 * 返回材质槽位名："stem" | "deep" | "low" | "young" | "edge" | "snow" | "dim" | undefined。
 */
export function sprig(x: number, y: number, z: number, seed: number, p: SprigParams): string | undefined {
  const { h, r } = p,
    side = 2 * r + 3,
    step = side * side
  const at = (a: number, b: number, c: number) => (b + 1) * step + (c + r + 1) * side + a + r + 1
  let volume = needlesCache.get(p)
  if (!volume) {
    volume = new Uint8Array(step * (h + 2))
    const queue = new Int32Array(volume.length)
    const neighbours = [1, -1, side, -side, step, -step]
    for (let b = 0; b < h; b++)
      for (let c = -r; c <= r; c++) for (let a = -r; a <= r; a++) volume[at(a, b, c)] = needle(a, b, c, seed, p)
    let end = 1
    const root = at(0, 0, 0)
    queue[0] = root
    volume[root] |= 8
    for (let j = 0; j < end; j++)
      for (const offset of neighbours) {
        const k = queue[j] + offset
        if (volume[k] && volume[k] < 8) {
          volume[k] |= 8
          queue[end++] = k
        }
      }
    needlesCache.set(p, volume)
  }
  const v = volume[at(Math.floor(x), Math.floor(y), Math.floor(z))]
  return v >= 8 ? sprigKeys[v - 8] : undefined
}

export interface ScatterSpot {
  x: number
  y: number
  z: number
  seed: number
  jitter: number
}

/**
 * 确定性抖动网格生态散点器：自动根据高度场与过滤谓词（避让水体、道路、建筑退界及过陡崖面）采集植被与礁石落位。
 */
export function scatterGrid(options: {
  bounds: readonly [Point2, Point2]
  step: number
  seed?: number
  jitter?: number
  heightAt: (x: number, z: number) => number | undefined
  allow?: (x: number, y: number, z: number, cellSeed: number) => boolean
}): ScatterSpot[] {
  const {
    bounds: [[x0, z0], [x1, z1]],
    step,
    seed = 17,
    jitter = 0.72,
    heightAt,
    allow,
  } = options
  const spots: ScatterSpot[] = []
  const cols = Math.floor((x1 - x0) / step)
  const rows = Math.floor((z1 - z0) / step)
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const dx = (hash2(c, r, seed + 11) - 0.5) * step * jitter
      const dz = (hash2(c, r, seed + 29) - 0.5) * step * jitter
      const x = Math.round(x0 + (c + 0.5) * step + dx)
      const z = Math.round(z0 + (r + 0.5) * step + dz)
      const y = heightAt(x, z)
      if (y === undefined) continue
      const cellSeed = Math.floor(hash2(c, r, seed + 71) * 0x7fffffff)
      if (allow && !allow(x, y, z, cellSeed)) continue
      spots.push({ x, y, z, seed: cellSeed, jitter: hash2(c, r, seed + 113) })
    }
  }
  return spots
}
