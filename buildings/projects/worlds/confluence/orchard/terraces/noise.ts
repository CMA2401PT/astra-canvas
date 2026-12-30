export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const limit = (x: number) => Math.max(0, Math.min(1, x))
export function smooth(low: number, high: number, x: number) {
  const t = limit((x - low) / (high - low))
  return t * t * (3 - 2 * t)
}

export function grain(x: number, z: number, salt: number) {
  let n = Math.imul(x, 1597334677) ^ Math.imul(z, 3812015801) ^ Math.imul(salt, 17431)
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

export function noise(x: number, z: number, size: number, salt: number) {
  const i = Math.floor(x / size),
    k = Math.floor(z / size)
  const tx = smooth(0, 1, x / size - i)
  return (
    mix(
      mix(grain(i, k, salt), grain(i + 1, k, salt), tx),
      mix(grain(i, k + 1, salt), grain(i + 1, k + 1, salt), tx),
      smooth(0, 1, z / size - k),
    ) - 0.5
  )
}

export function ellipse(x: number, z: number, a: number, b: number) {
  return (Math.hypot(x / a, z / b) - 1) * Math.min(a, b)
}

export function rect(x: number, z: number, a: number, b: number) {
  const u = Math.abs(x) - a,
    v = Math.abs(z) - b
  return Math.hypot(Math.max(0, u), Math.max(0, v)) + Math.min(0, Math.max(u, v))
}
