import type { BuildContext, Leaf, Point } from "astra-canvas"
import { add, cord, dotAt, path, tau } from "../forms.ts"
import { palm } from "../pose.ts"
import type { Channel } from "./current.ts"

const radial = (center: Point, a: number, r: number, y: number): Point =>
  add(center, [r * Math.cos(a), y, 0.79 * r * Math.sin(a)])

export function splash({ params: { spray }, random }: BuildContext, { id, target, radius: r }: Channel) {
  const parts: Leaf[] = []
  const count = Math.ceil(3 * r + 15)
  for (let i = 0; i < count; i++) {
    const key = id + "-foam-" + i
    const a = (tau * (i + random(key))) / count
    const size = (r + 1.5) * (0.75 + 0.85 * random(key + "s"))
    parts.push({
      id: key,
      kind: "ellipsoid",
      center: radial(target, a, size * 0.94, 0.57 + random(key + "y")),
      radii: [size * 0.74, 1.33 + size * 0.22, size * 0.54],
      fill: i % 3 ? "foam" : "mist",
    })
    if (random(key + "r") < spray) {
      const height = (3 + 1.38 * r) * (0.38 + 0.8 * random(key + "h"))
      const p = (u: number) => radial(target, a, size * (0.34 + 2 * u), 0.25 + height * 4 * u * (1 - u))
      parts.push({ ...cord(key + "-rise", "lace", path(12, p)), params: { spray } })
      parts.push(dotAt(key + "-pearl", i % 2 ? "star" : "glint", p(0.41), 0.93))
    }
  }
  for (let i = 0; i < 8; i++) {
    const a = tau * random(id + "wave" + i)
    const span = 0.74 + 2.31 * random(id + "span" + i)
    const size = (r + 1.55) * (1.91 + 0.23 * i)
    const points = path(21, (t) => radial(target, a + t * span, size + Math.sin(t * 6 + i), 0.43))
    parts.push({ ...cord(id + "-wave-" + i, "lace", points), params: { spray } })
  }
  return parts
}

// 从曲面上反求腕部与海水的交线。碎浪只围绕入水处，避免漂到手环上。
export function surf({ params: { spray }, random }: BuildContext, sign: number) {
  const parts: Leaf[] = []
  const rim = (a: number, h: number): Point => {
    let lo = 0,
      hi = 1.41
    for (let i = 0; i < 8; i++) {
      const t = (lo + hi) / 2
      if (palm(t, a)[1] < 0) lo = t
      else hi = t
    }
    const [x, , z] = palm((lo + hi) / 2, a, h)
    return [sign * x, 0.56, z]
  }
  for (let i = 0; i < 37; i++) {
    const key = "surf-" + sign + "-" + i
    const angle = (tau * i) / 37
    const points = path(6, (t) => rim(angle + t * 0.29, 2.58 + 1.76 * Math.sin(4 * t + i)))
    parts.push({ ...cord(key, "lace", points), params: { spray } })
    if (random(key) < 0.78 * spray) {
      const center = rim(angle, 1.67 + random(key + "r") * 2.74)
      parts.push({
        id: key + "-spray",
        kind: "ellipsoid",
        center,
        radii: [3.55, 1.01 + 2.08 * random(key + "h"), 3.22],
        fill: i % 2 ? "mist" : "foam",
      })
    }
  }
  return parts
}
