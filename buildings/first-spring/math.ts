export const sat = (t: number) => Math.max(0, Math.min(1, t))
export function smooth(a: number, b: number, t: number) {
  t = sat((t - a) / (b - a))
  return t * t * (3 - t * 2)
}
export function mix(a: number, b: number, t: number) {
  return a + (b - a) * t
}
export function hash(x: number, z: number, s = 0) {
  let n = Math.imul(x, 0x21f0aaad) ^ Math.imul(z, 0x735a2d97) ^ Math.imul(s, 0x59739995)
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
export function noise(x: number, z: number, size: number, s = 0) {
  x /= size
  z /= size
  const i = Math.floor(x),
    k = Math.floor(z)
  const a = smooth(0, 1, x - i),
    b = smooth(0, 1, z - k)
  return mix(mix(hash(i, k, s), hash(i + 1, k, s), a), mix(hash(i, k + 1, s), hash(i + 1, k + 1, s), a), b)
}
export const dist = (x: number, z: number) => Math.sqrt(x * x + z * z)
