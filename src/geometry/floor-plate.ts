import { point2, type Point2 } from "./math.ts"

/** A storey's occupied cells and a disjoint rectangle cover for efficient rendering.
 * Coordinates are cell indices. The section is in continuous XZ, sampled at cell centres. */
export function floorPlate(section: readonly Point2[], keep?: (x: number, z: number) => boolean) {
  if (section.length < 3) throw Error("楼板轮廓至少需要三个点")
  let x0 = Infinity,
    z0 = Infinity,
    x1 = -Infinity,
    z1 = -Infinity
  for (const p of section) {
    const [x, z] = point2(p, "楼板轮廓")
    x0 = Math.min(x0, Math.floor(x))
    z0 = Math.min(z0, Math.floor(z))
    x1 = Math.max(x1, Math.ceil(x))
    z1 = Math.max(z1, Math.ceil(z))
  }
  const w = x1 - x0,
    d = z1 - z0
  if (!(w * d > 0 && w * d <= 9_000_000) || ![x0, x1, z0, z1].every(Number.isSafeInteger))
    throw Error("无效或过大的楼板")
  const dist = new Int32Array(w * d)
  const dir = new Int8Array(w * d)
  const rectangles: { x: number; z: number; width: number; depth: number }[] = []
  const active = new Map<number, number>()
  let area = 0
  // Even-odd scan conversion also accepts concave sections. A court can split a row.
  for (let z = z0; z < z1; z++) {
    const row = z + 0.5,
      crossings: number[] = []
    let [a, b] = section.at(-1)!
    for (const [x, t] of section) {
      if (b > row !== t > row) crossings.push(a + ((x - a) * (row - b)) / (t - b))
      a = x
      b = t
    }
    crossings.sort((a, b) => a - b)
    let j = 0,
      start = x0
    for (let x = x0; x <= x1; x++) {
      while (j < crossings.length && crossings[j] <= x + 0.5) j++
      if (x < x1 && j % 2 && (!keep || keep(x, z))) {
        dist[(z - z0) * w + x - x0] = w + d
        area++
        continue
      }
      if (start < x) {
        const width = x - start
        const previous = rectangles[active.get(start) ?? -1]
        if (previous && previous.z + previous.depth === z && previous.width === width) previous.depth++
        else active.set(start, rectangles.push({ x: start, z, width, depth: 1 }) - 1)
      }
      start = x + 1
    }
  }
  if (!area) throw Error("楼板没有覆盖任何格子")
  // A two-pass Manhattan distance transform finds the nearest exposed edge,
  // including the edges of removed cells. The outside has distance zero.
  for (let i = 0; i < dist.length; i++) {
    if (!dist[i]) continue
    const left = i % w ? dist[i - 1] : 0,
      north = i >= w ? dist[i - w] : 0
    dist[i] = 1 + Math.min(left, north)
    dir[i] = left < north ? 3 : 0
  }
  for (let i = dist.length - 1; i >= 0; i--) {
    if (!dist[i]) continue
    const right = (i + 1) % w ? dist[i + 1] : 0,
      south = i + w < dist.length ? dist[i + w] : 0
    if (Math.min(right, south) + 1 < dist[i]) {
      dist[i] = 1 + Math.min(right, south)
      dir[i] = right < south ? 1 : 2
    }
  }
  function index(x: number, z: number) {
    // Fractional coordinates can otherwise alias a different integral cell in a flattened row.
    if (!Number.isInteger(x) || !Number.isInteger(z)) return -1
    return x >= x0 && x < x1 && z >= z0 && z < z1 ? (z - z0) * w + x - x0 : -1
  }
  // depth = -1 outside, 0 at the rim, 1 immediately behind it, etc.
  const inset = (x: number, z: number) => (dist[index(x, z)] ?? 0) - 1
  const inside = (x: number, z: number, margin = 0) => inset(x, z) >= margin
  // 0 north (-Z), 1 east (+X), 2 south (+Z), 3 west (-X); -1 outside.
  function side(x: number, z: number) {
    const i = index(x, z)
    return dist[i] ? dir[i] : -1
  }
  return { area, rectangles, inset, inside, side }
}
export type FloorPlate = ReturnType<typeof floorPlate>
