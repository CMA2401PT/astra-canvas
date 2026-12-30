import type { Leaf } from "astra-canvas"
import { cord, mix, path, ribbon, tau } from "../forms.ts"
import { type Digit, finger, nail } from "../pose.ts"
import { axle, washer } from "./lathe.ts"

// 转轴与两枚盖板贯穿本指。每个指节绕自己的局部横轴旋转。
function joint(d: Digit, j: number, i: number) {
  const f = finger(d, j)
  const id = d.id + "-hinge-" + i
  const pivot = axle(f.center, f.U)
  const r = 0.78 * f.d
  const parts: Leaf[] = [
    washer(id, "abyss", pivot, 0.24, r, 0, 1.74 * f.w),
    washer(id + "-core", "indigo", pivot, 0.28, r * 1.045, 0, 1.19 * f.w),
    washer(id + "-polish", "blue", pivot, 0.76 * r, r * 1.09, 0, 0.39 * f.w),
  ]
  for (const sign of [-1, 1]) {
    const h = f.w * 0.9 * sign
    const label = id + (sign > 0 ? "-outer" : "-inner")
    parts.push(
      washer(label + "-ring", "bronze", pivot, 0.43 * r, r, h, 1.88),
      washer(label + "-border", "brass", pivot, 0.59 * r, 0.89 * r, h + sign, 1.55),
      washer(label + "-cap", "blue", pivot, 0.2, 0.58 * r, h + sign, 1.4),
      washer(label + "-button", "fuse", pivot, 0.23, 0.31 * r, h + 1.88 * sign, 1.24),
    )
  }
  return parts
}

function scale(d: Digit, index: number, a: number, b: number, tip: boolean) {
  const id = d.id + "-scale-" + index

  const angle = d.nailAngle
  const point = (u: number, v: number, extra = 0) => {
    const phi = tau * v
    const side = Math.sin(phi - angle)
    const ends = (1 - u) * 0.13 * (side ** 2 - 0.5) - (tip ? 0 : 0.16 * u * (side ** 2 - 0.5))
    const t = mix(a, b, u) + ends
    const bevel = u < 0.1 || (!tip && u > 0.89) ? -1.13 : 0
    return finger(d, t).round(phi, extra + bevel, tip ? 0.88 : 0.74)
  }
  const shell = ribbon(id, tip ? "shell" : "moon", Math.max(10, Math.ceil(4.5 * (b - a))), 24, point, true, true)
  const parts: Leaf[] = [shell]
  const ports = tip ? [0] : [0, 1]
  for (const u of ports) {
    parts.push(
      cord(
        id + "-edge-" + u,
        "bronze",
        path(27, (v) => point(u, v, 0.44)),
        1.03,
      ),
    )
    parts.push(
      cord(
        id + "-rim-" + u,
        "brass",
        path(27, (v) => point(u, v, 1.32)),
      ),
    )
  }
  if (!tip || d.id === "thumb") {
    for (const s of [-1, 1]) {
      const guide = (t: number, extra = 0) => point(t, (angle + s * (0.95 + 0.13 * Math.cos(5 * t))) / tau, extra)
      const stop = tip ? 0.48 : 0.9
      parts.push(
        cord(
          id + "-slot-" + s,
          "indigo",
          path(10, (t) => guide(mix(0.1, stop, t))),
          1.08,
        ),
      )
      parts.push(
        cord(
          id + "-blue-" + s,
          "vein",
          path(10, (t) => guide(mix(0.17, stop - 0.07, t), 0.86)),
        ),
      )
    }
  }
  if (tip) parts.push(nail(d, "tip", 0.34))
  return parts
}

export function digit(d: Digit) {
  const n = d.path.length - 1
  const core = ribbon(
    d.id + "-link",
    "abyss",
    3 * n,
    16,
    (t, a) => {
      const sk = finger(d, t * (d.joints.at(-1)! + 0.57))
      return sk.round(tau * a, -0.43 * sk.w)
    },
    true,
    true,
  )
  const pieces: Leaf[] = [core]
  let root = 0
  for (const [i, t] of d.joints.entries()) {
    const width = d.id === "thumb" ? 0.41 : 0.31
    pieces.push(...joint(d, t, i), ...scale(d, i, root, t - width, false))
    root = t + width
  }
  pieces.push(...scale(d, d.joints.length, root, n, true))
  return pieces
}
