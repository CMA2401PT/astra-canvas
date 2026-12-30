import type { Leaf, Palette } from "astra-canvas"
import { cord, dotAt, path, ribbon, tau } from "../forms.ts"
import { palm } from "../pose.ts"

export const loom: Palette = {
  rust: { name: "朱红纬线", color: "#b64020", texture: 0.29 },
  garnet: { name: "枣色经线", color: "#782b1a", texture: 0.29 },
  amber: { name: "小琥珀", color: "#ffd46e", glow: 0.23, texture: 0.18 },
  straw: { name: "芡黄", color: "#f8c576", texture: 0.24 },
  flax: { name: "本色麻绳", color: "#f7dfb0", texture: 0.25 },
  jute: { name: "亚麻背面", color: "#bb844d", texture: 0.24 },
  ochreThread: { name: "赭金织线", color: "#e98b34", texture: 0.17 },
}

export function braid(): Leaf[] {
  const on = (a: number, u: number, h: number) => palm(2.72 + 0.26 * Math.sin(a * 2 + 0.38) + u, a, h)
  const parts: Leaf[] = [
    ribbon("weft", "garnet", 6, 96, (t, v) => on(v * tau, (2 * t - 1) * 0.59, 1.1), true),
    ribbon("warp", "rust", 4, 96, (t, v) => on(v * tau, (2 * t - 1) * 0.45, 1.84), true),
  ]
  for (const sign of [-1, 1]) {
    const edge = 0.53 * sign
    parts.push(
      cord(
        "hemp-edge-" + sign,
        "jute",
        path(96, (s) => on(s * tau, edge, 2.46)),
        2.12,
      ),
    )
    for (const twist of [-1, 1]) {
      const thread = path(268, (s) =>
        on(s * tau, edge + twist * 0.047 * Math.sin(tau * 39 * s), 2.99 + twist * 1.05 * Math.cos(tau * 39 * s)),
      )
      parts.push(cord("rope-" + sign + "-" + twist, twist > 0 ? "straw" : "flax", thread, 1.15))
    }
    parts.push(
      cord(
        "under-" + sign,
        "garnet",
        path(165, (s) => on(s * tau, sign * 0.411 * Math.sin(5 * tau * s), 2.57)),
        2.36,
      ),
    )
  }
  for (const sign of [-1, 1]) {
    const knot = (a: number, h: number) =>
      on(a, sign * 0.413 * Math.sin(5 * a), 4 + sign * 1.64 * Math.cos(5 * a) + h)
    parts.push(
      cord(
        "over-" + sign,
        "flax",
        path(185, (s) => knot(s * tau, 0)),
        1.53,
      ),
    )
    parts.push(
      cord(
        "over-core-" + sign,
        "jute",
        path(185, (s) => knot(s * tau, 1.22)),
      ),
    )
  }
  for (let i = 0; i < 10; i++) {
    const a = ((i + 0.5) * tau) / 10
    parts.push(
      cord(
        "diamond-" + i,
        "ochreThread",
        path(4, (s) => on(a + 0.118 * Math.cos(s * tau), 0.217 * Math.sin(s * tau), 2.91)),
        1.08,
      ),
    )
    parts.push(dotAt("bead-" + i, "amber", on(a, 0, 3.23), 1.82))
  }
  return parts
}
