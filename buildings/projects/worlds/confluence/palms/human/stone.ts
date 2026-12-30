import type { Fill, Palette, Leaf, Point } from "astra-canvas"
import { cord, delta, dot, mix, path, pulse, ribbon, sat, tau } from "../forms.ts"
import { type Digit, digits, finger, lastStation, nail, nailBed, palm } from "../pose.ts"

export const terracotta: Palette = {
  shade: { name: "赭色石", color: "#bc7950", texture: 0.18 },
  roast: { name: "赤陶", color: "#d49262", texture: 0.19 },
  ochre: { name: "杏砂", color: "#dfa478", texture: 0.17 },
  petra: { name: "月砂", color: "#e9b78b", texture: 0.18 },
  wheat: { name: "麦瓷", color: "#efc99e", texture: 0.17 },
  cut: { name: "向光的刀口", color: "#f7d6a9", texture: 0.12 },
  nail: { name: "桃瓷", color: "#f3ceac", texture: 0.12 },
}
const shades = ["shade", "roast", "ochre", "petra", "wheat", "cut"]
const glaze = (level: number) => shades[Math.min(shades.length - 1, Math.max(0, Math.round(level)))]

// 顺纹叠加细砂纹，腕背和掌缘各留一缕迎光的浅色。
export const stone: Fill = {
  name: "随腕木纹",
  preview: "petra",
  apply({ local: [x, y, z], random }) {
    const grain =
      x + 0.51 * y + 0.38 * z + 1.7 * Math.sin(0.067 * y + 0.02 * z) + 1.5 * Math.sin(0.14 * z - 0.08 * x)
    const tint = 0.16 * Math.sin(1.36 * grain) + 0.28 * Math.sin(0.32 * grain) + 0.15 * Math.cos(0.62 * grain)
    const sun = 0.55 * Math.cos(0.068 * x + 0.035 * y - 0.32) + 0.39 * Math.sin(0.031 * z)
    const tendon = pulse(y, 77, 36) * Math.cos(0.42 * grain)
    return glaze(2.43 + sun + tint + 0.3 * tendon + (random() - 0.5) * 0.75 + 0.8 * pulse(y, 155, 22))
  },
}

// 指缝在实物上转一圈才可看全。着色沿本指的骨骼轴线走，不依赖相机。
function engraving(digit: Digit) {
  const n = digit.path.length - 1
  const frames = Array.from({ length: 2 * n + 1 }, (_, i) => finger(digit, i / 2))
  const segments = frames.slice(1).map((b, i) => {
    const a = frames[i],
      move = delta(b.center, a.center)
    return { a, move, scale: 1 / dot(move, move), index: i }
  })
  return (point: Point, noise: number) => {
    let best = Infinity,
      at = 0,
      u = 0,
      v = 0
    for (const s of segments) {
      const dx = point[0] - s.a.center[0],
        dy = point[1] - s.a.center[1],
        dz = point[2] - s.a.center[2]
      const k = sat((dx * s.move[0] + dy * s.move[1] + dz * s.move[2]) * s.scale)
      const x = dx - s.move[0] * k,
        y = dy - s.move[1] * k,
        z = dz - s.move[2] * k
      const dist = x * x + y * y + z * z
      if (dist >= best) continue
      best = dist
      at = (s.index + k) / 2
      u = (x * s.a.U[0] + y * s.a.U[1] + z * s.a.U[2]) / s.a.w
      v = (x * s.a.V[0] + y * s.a.V[1] + z * s.a.V[2]) / s.a.d
    }
    const dorsal = u * Math.cos(digit.nailAngle) + v * Math.sin(digit.nailAngle)
    let folds = 0
    for (const j of digit.joints) {
      const d = at - j + 0.23 * (dorsal * dorsal - 0.56)
      folds += 1.46 * pulse(d, 0, 0.075) + 0.65 * pulse(d, -0.17, 0.055) - 0.63 * pulse(d, 0.105, 0.068)
    }
    const turn = digit.id === "thumb" ? -v : u
    const edge = 0.35 * Math.sin(at * 4.2 + v * 6) + 0.22 * Math.cos(11 * turn + at)
    return glaze(
      2.16 + 0.84 * dorsal + 0.43 * turn + sat(at / n) ** 2 * 0.93 + edge + 0.66 * (noise - 0.5) - folds,
    )
  }
}

const shading = digits.map(engraving)
export const clay: Fill = {
  name: "关节与指腹",
  preview: "petra",
  apply({ params, local, random }) {
    return shading[params.digit](local, random())
  },
}

export function carving() {
  const arch = ribbon("arch", "stone", lastStation * 3, 56, (t, a) => palm(lastStation * t, tau * a), true, true)
  const hands: Leaf[] = [{ ...arch, name: "手腕、掌弓和大小鱼际" }]
  for (const [index, d] of digits.entries()) {
    const n = d.path.length - 1
    const shell = ribbon(d.id, "clay", 4 * n, 24, (u, v) => finger(d, n * u).round(tau * v, 0, 0.92), true, true)
    hands.push({ ...shell, params: { digit: index }, name: d.label }, nail(d, "nail"))
    const outline = [
      ...path(8, (t) => nailBed(d, 1 - t, 0, 0.14)),
      ...path(10, (t) => nailBed(d, 0, t, 0.14)).slice(1),
      ...path(8, (t) => nailBed(d, t, 1, 0.14)).slice(1),
    ]
    hands.push(cord(d.id + "-moon", "roast", outline))
  }
  // 食指外侧的两行浅浮雕。从虎口伸出的麦穗和手链图案相照应。
  const index = digits[1]
  const stem = (u: number, v: number, h = 1.06) => finger(index, mix(1.39, 5.48, u)).round(0.45 + v, h)
  hands.push(
    cord(
      "ear",
      "wheat",
      path(21, (s) => stem(s, 0.12 * Math.sin(s * tau))),
      0.99,
    ),
  )
  for (const sign of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const root = 0.015 + 0.146 * i + (sign > 0 ? 0.064 : 0)
      hands.push(
        cord(
          "awn-" + sign + "-" + i,
          "wheat",
          path(6, (s) =>
            stem(root + s * 0.23, sign * 0.48 * Math.sin(2.36 * s) + 0.12 * Math.sin((root + s * 0.23) * tau)),
          ),
          0.88,
        ),
      )
    }
  return hands
}
