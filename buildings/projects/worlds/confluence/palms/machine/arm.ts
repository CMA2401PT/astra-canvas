import type { Leaf } from "astra-canvas"
import { cord, mix, path, pulse, ribbon, tau } from "../forms.ts"
import { lastStation, palm } from "../pose.ts"
import { clockwork, compass } from "./lathe.ts"

// 前侧的检修窗沿曲面展开。两块外壳的弧边让出一对大轮和两枚小轮。
function edges(t: number) {
  const center = -1.06 + 0.061 * t
  const space = 0.26 + 0.49 * pulse(t, 4.48, 2.5)
  return [center - space, center + space, center + 2.64 + 0.23 * Math.sin(t), center + 3.38 + 0.23 * Math.sin(t)]
}

function plate(id: string, side: number) {
  const p = (t: number, u: number, bump = 0) => {
    const [lo, hi, left, right] = edges(t)
    const angle = side === 0 ? mix(hi, left, u) : mix(right, lo + tau, u)
    return palm(t, angle, 1.19 + bump, false)
  }
  const parts: Leaf[] = [ribbon(id, "shell", 24, 23, (s, t) => p(s * 6.71, t))]
  // 沿上层白瓷的边缘下折，露出金属截面和压线。
  for (const edge of [0, 1]) {
    const suffix = id + "-edge-" + edge
    parts.push(
      ribbon(suffix, "indigo", 26, 3, (s, t) => p(s * 6.72, edge, -11.54 * t)),
      cord(
        suffix + "-brass",
        "bronze",
        path(39, (s) => p(s * 6.71, edge, 0.1)),
        1.87,
      ),
      cord(
        suffix + "-light",
        "brass",
        path(39, (s) => p(s * 6.71, edge, 1.47)),
        0.84,
      ),
    )
  }
  const stripe = (t: number, u: number, h = 0) => {
    const flare = 0.28 * pulse(t, 4.3, 1.27) + 0.16 * pulse(t, 0.36, 1.5)
    const seam = 0.18 - 0.13 * Math.cos(t * 1.17)
    const q = seam + (0.052 + flare) * u
    return p(t, side === 0 ? q : 1 - q, h)
  }
  parts.push(ribbon(id + "-strip", "beryl", 29, 7, (s, t) => stripe(s * 6.71, t, 0.95)))
  for (const [v, color] of ["indigo", "vein", "fuse", "indigo", "brass"].entries()) {
    const q = [0.02, 0.25, 0.37, 0.97, 1.03][v]
    parts.push(
      cord(
        id + "-inlay-" + v,
        color,
        path(39, (s) => stripe(s * 6.71, q, 1.77)),
        v === 1 ? 1.55 : 0.82,
      ),
    )
  }
  for (let j = 0; j < 5; j++) {
    const t = 3.66 + 0.29 * j
    parts.push(
      cord(
        id + "-lead-" + j,
        "brass",
        path(6, (s) => stripe(t - 0.18 * s, 0.47 + 0.46 * s, 2.12)),
        0.78,
      ),
    )
  }
  // 瓷缝沿外壳起伏，回避正面的表盘。
  for (const [j, s] of [1.48, 5.35].entries()) {
    parts.push(
      cord(
        id + "-joint-" + j,
        "seam",
        path(27, (u) => p(s + 0.49 * Math.sin(6 * u), 0.6 + 0.4 * u, 0.6)),
      ),
    )
  }
  return parts
}

function chamber() {
  const parts: Leaf[] = []
  for (let k = 0; k < 4; k++) {
    const trace = (s: number, h = 0) => {
      const t = 6.77 * s
      const [, , a, b] = edges(t)
      return palm(t, mix(a, b, 0.17 + 0.21 * k), h - 4.37, false)
    }
    const id = "piston-" + k
    parts.push(
      cord(
        id,
        k % 2 ? "blue" : "bronze",
        path(24, (t) => trace(t)),
        2.18,
      ),
    )
    parts.push(
      cord(
        id + "-face",
        k % 2 ? "pewter" : "brass",
        path(24, (t) => trace(t, 1.97)),
        0.84,
      ),
    )
    for (const [j, start] of [0.11, 0.57, 0.67].entries()) {
      parts.push(
        cord(
          id + "-valve-" + j,
          "indigo",
          path(7, (t) => trace(start + 0.046 * t)),
          2.75,
        ),
      )
    }
  }
  return parts
}

export function forearm(): Leaf[] {
  const core = ribbon("housing", "abyss", 24, 38, (t, u) => palm(t * 6.75, tau * u, -11.55, false), true, true)
  const shell = ribbon(
    "back",
    "moon",
    29,
    48,
    (t, u) => palm(mix(6.65, lastStation, t), tau * u, 0, false),
    true,
    true,
  )
  const parts: Leaf[] = [core, shell, ...plate("right-panel", 0), ...plate("left-panel", 1), ...chamber()]
  parts.push(
    ...clockwork("hour", [132, 19, -11], [-0.27, 0.09, 1], 11.3, 10, 0.19),
    ...clockwork("minute", [124, 39, -9], [-0.22, -0.03, 1], 11.8, 10, 0.11),
    ...clockwork("second", [114, 63, -6], [-0.2, -0.12, 1], 16.2, 14, 0.19),
    ...clockwork("escape", [110, 85, 3], [-0.09, -0.26, 1], 8.1, 8, 0.45),
    ...compass("iris", [153, 47, -9], [0.56, 0.19, 0.86], 12.86),
  )
  for (const [i, [s, r]] of [
    [6.62, 2.9],
    [6.54, 1.54],
    [6.77, 1.3],
    [7.08, 0.93],
  ].entries()) {
    const material = ["indigo", "brass", "bronze", "vein"][i]
    parts.push(
      cord(
        "cuff-" + i,
        material,
        path(82, (v) => palm(s, tau * v, 1 + (i > 0 ? 2 : 0), false)),
        r,
      ),
    )
  }
  // 从腕弓分流至四根掌骨的导光带。
  for (let i = 0; i < 4; i++) {
    const line = (s: number, h: number) =>
      palm(mix(6.74, 11.67, s), -0.5 - i * 0.64 + 0.26 * Math.sin(5 * s + i), h, false)
    parts.push(
      cord(
        "channel-" + i,
        "indigo",
        path(19, (s) => line(s, 0)),
        1.85,
      ),
      cord(
        "conductor-" + i,
        "vein",
        path(19, (s) => line(s, 1.32)),
        0.94,
      ),
      cord(
        "tracer-" + i,
        "fuse",
        path(19, (s) => line(s, 2.08)),
      ),
    )
  }
  return parts
}
