import type { Node, Point, Transform } from "astra-canvas"

// Construction drawings of the cottage use *inclusive* integer cell coordinates.
// Curved members and spheres, in contrast, take continuous world positions.
export class Joinery {
  parts: Node[] = []
  beam(id: string, fill: string, [x, y, z]: Point, [u, v, w]: Point = [x, y, z]) {
    this.parts.push({
      id,
      kind: "box",
      fill,
      center: [(x + u + 1) / 2, (y + v + 1) / 2, (z + w + 1) / 2],
      size: [Math.abs(u - x) + 1, Math.abs(v - y) + 1, Math.abs(w - z) + 1],
    })
  }
  rod(id: string, fill: string, points: Point[], radius = 0.81, smooth = false) {
    this.parts.push({ id, kind: "line", points, radius, smooth, fill })
  }
  stone(id: string, fill: string, center: Point, radii: Point, transform?: Transform) {
    this.parts.push({ id, kind: "ellipsoid", fill, center, radii, transform })
  }
}

export const clamp = (x: number) => Math.max(0, Math.min(x, 1))
export function ramp(a: number, b: number, x: number) {
  const f = clamp((x - a) / (b - a))
  return f * f * (3 - 2 * f)
}
export function grain(x: number, z: number, k = 173) {
  let v = Math.imul(x, 31415921) ^ Math.imul(z, 179426549) ^ k
  v = Math.imul(v ^ (v >>> 16), 0x7feb352d)
  v = Math.imul(v ^ (v >>> 15), 0x846ca68b)
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296
}
export function ripple(x: number, z: number, s: number, k = 173) {
  x /= s
  z /= s
  const i = Math.floor(x),
    j = Math.floor(z),
    a = ramp(0, 1, x - i),
    b = ramp(0, 1, z - j)
  return (
    ((1 - a) * grain(i, j, k) + a * grain(i + 1, j, k)) * (1 - b) +
    ((1 - a) * grain(i, j + 1, k) + a * grain(i + 1, j + 1, k)) * b
  )
}
export const roundTrip = (n: number) => Array.from({ length: n + 1 }, (_, i) => (2 * Math.PI * i) / n)
