import { hash, dist } from "../../survey.ts"

type Params = Record<string, number>
const keys = ["", "stem", "deep", "low", "young", "edge", "snow", "dim"]
function needle(x: number, y: number, z: number, seed: number, { h, r, cap, shift, tiers }: Params) {
  const t = y / h,
    radius = dist(x, z)
  if (radius < 0.1) return y >= h - 1 ? 6 : t < 0.82 ? 1 : 2
  if (t < 0.1 || radius > r + 0.5 || y >= h - 1) return 0
  const az = Math.atan2(z, x)
  const cut = hash(x, z, seed),
    light = hash(x + 2 * y, z, seed + 8)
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

// 只保留与树干六面相连的枝雪。每个填充实例只需一次遍历。
const needles = new WeakMap<Params, Uint8Array>()
export function sprig(x: number, y: number, z: number, seed: number, p: Params) {
  const { h, r } = p,
    side = 2 * r + 3,
    step = side * side
  const at = (a: number, b: number, c: number) => (b + 1) * step + (c + r + 1) * side + a + r + 1
  let volume = needles.get(p)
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
    needles.set(p, volume)
  }
  const v = volume[at(Math.floor(x), Math.floor(y), Math.floor(z))]
  return v >= 8 ? keys[v - 8] : undefined
}
