import type { Fill, Palette } from "astra-canvas"
import { homeSun } from "./view.ts"
import type { Timber } from "./wood.ts"

// 单开时用于校准取景。入总图后，视线一直穿过此处，抵达主场景自己的太阳。
const sky = ["#071028", "#0c1d3b", "#10284e", "#14305d", "#1f4176", "#34558b", "#54709b", "#7989a2", "#ad9b9d", "#ecaf7a", "#ffc366", "#ffda89", "#ffe7bd"]
export const dawnColors: Palette = Object.fromEntries(sky.map((color, i) => [
  "dawn" + i, { name: "晨光 " + i, color, glow: 0.54 },
]))
export const scattered: Fill = {
  name: "晨光与远星",
  preview: "dawn1",
  apply({ local: [, y, z], random }) {
    const r = Math.hypot(z + 52, y - 10)
    const n = 10 * Math.exp(-Math.max(0, r - 27) * 0.024) + 3.3 * Math.exp(-Math.abs(y + 7 + z * 0.12) * 0.027)
    if (n < 4 && random(5) < 0.002) return "sirius"
    return "dawn" + Math.min(12, Math.floor(n + random()))
  },
}

export function daylight(g: Timber) {
  g.add({ id: "sky", kind: "box", fill: "scattered", center: [286.5, 5, 0], size: [1, 154, 486] })
  g.orb("sun", "sun", homeSun, [26, 26, 26])
  // 近侧的弧面只取窗里看得到的一段。
  const horizon = (z: number) => 5 - 0.12 * z - 0.00093 * z * z
  const colors = ["sun", "sirius", "ice", "patina", "lapis", "shade"] as const
  const layers = [0, 1.1, 2.4, 4, 7.5, 15, 78]
  for (let k = 0; k < colors.length; k++) {
    const points = [], triangles: [number, number, number][] = []
    for (let z = -178; z <= 178; z += 4) {
      const n = points.length
      points.push([205.5, horizon(z) - layers[k], z] as const, [205.5, horizon(z) - layers[k + 1], z] as const)
      if (n) triangles.push([n - 2, n - 1, n], [n, n - 1, n + 1])
    }
    g.add({ id: "limb-" + k, kind: "face", fill: colors[k], points, triangles })
  }
}
