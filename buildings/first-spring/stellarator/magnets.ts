import type { Point } from "astra-canvas"
import { Assembly, PI, TAU, sin, cos, polar, arc, plus, normal, cross, samples } from "./shapes.ts"

// 五周期闭合磁轴。截面基底正交于切线，翻越波峰时保持管径不变。
// v 的零点朝环外、π/2 朝上。铜色环内的极向绕组与外部白瓷带相对旋转。
const waves = 5
export const phase = 0.86
export function axis(t: number): Point {
  const p = waves * t + phase
  return polar(t, 101 + 8.7 * sin(p), 62 - 9 * cos(t) + 14.5 * cos(p))
}
function frame(t: number) {
  const center = axis(t),
    tangent = normal(plus(axis(t + 0.0001), axis(t - 0.0001), -1))
  const up = normal(cross(polar(t, 1, 0), tangent))
  const radial = cross(tangent, up)
  return (r: number, v: number) => plus(plus(center, radial, r * cos(v)), up, r * sin(v))
}

const shellAngle = (t: number) => 5 * t + phase + 0.52
const engineAngle = (t: number) => -0.19 + 0.24 * sin(t * 5 + 0.3)

function vessel(main: Assembly, i: number) {
  const unit = main.group("chamber" + i, "真空室 " + (i + 1))
  const from = arc(i, 10),
    size = arc(1, 10)
  const fromUnit = (u: number, r: number, v: number): Point => {
    const t = from + u * size
    return frame(t)(r, v + engineAngle(t))
  }

  // 层叠的热屏蔽瓦。明暗带沿管道转向，两道白炽灯夹着槽口。
  const plates: [number, number, string][] = [
    [-0.71, -0.45, "sienna"],
    [-0.45, -0.15, "foundry"],
    [-0.15, 0.28, "redhot"],
    [0.28, 0.48, "amber"],
    [0.48, 0.81, "redhot"],
    [0.81, 1.14, "foundry"],
    [1.14, 1.37, "sienna"],
    [1.37, 1.77, "russet"],
    [1.77, 2.06, "sienna"],
    [2.06, 2.68, "redhot"],
    [2.68, 3.02, "amber"],
    [3.02, 3.61, "redhot"],
    [3.61, 4.1, "sienna"],
    [4.1, TAU - 0.71, "navy"],
  ]
  plates.forEach(([v0, v1, color], j) => {
    unit.skin("plate" + j, color, 20, Math.ceil((v1 - v0) * 4), (u, w) => fromUnit(u, 10.6, v0 + w * (v1 - v0)))
  })
  const strips: [number, number, string][] = [
    [-0.72, 1.13, "bronze"],
    [0.35, 0, "hotLight"],
    [1.36, 1.18, "bronze"],
    [1.56, 0, "gilt"],
    [2.83, 0, "hotLight"],
    [4.1, 1.23, "steel"],
  ]
  strips.forEach(([v, radius, color], j) =>
    unit.line(
      "bus" + j,
      color,
      samples(24, (u) => fromUnit(u, 10.85, v)),
      radius,
    ),
  )

  // 两侧分瓣的石墨背甲与冷却回路。暖色面故意留出大开窗。
  for (const [j, angle] of [1.68, 4.75].entries()) {
    const half = j === 0 ? 0.34 : 0.84
    unit.skin("shield" + j, "steel", 20, j ? 7 : 4, (u, w) => fromUnit(u, 12, angle + (2 * w - 1) * half))
    for (const k of [-1, 1]) {
      unit.line(
        "edge" + j + k,
        "abyss",
        samples(24, (u) => fromUnit(u, 12.2, angle + k * half)),
        1.26,
      )
      unit.line(
        "braid" + j + k,
        j === 0 ? "gilt" : "titanium",
        samples(24, (u) => fromUnit(u, 13, angle + k * half)),
        0,
      )
    }
    unit.line(
      "coolant" + j,
      j ? "cyan" : "navy",
      samples(24, (u) => fromUnit(u, 12.35, angle)),
      1.25,
    )
    unit.line(
      "indicator" + j,
      j ? "status" : "seal",
      samples(24, (u) => fromUnit(u, 13.55, angle)),
      0,
    )
  }

  for (let k = 0; k < 6; k++) {
    const t = k / 6,
      large = k === 0 || k === 3
    const at = (r: number, v: number) => fromUnit(t, r, v)
    unit.line(
      "join" + k,
      large ? "navy" : "russet",
      samples(24, (w) => at(11.1, TAU * w)),
      large ? 1.6 : 0.89,
    )
    if (large) {
      unit.line(
        "clamp" + k,
        "bronze",
        samples(24, (w) => at(12.95, TAU * w)),
        1.25,
      )
      unit.line(
        "inlay" + k,
        "gilt",
        samples(24, (w) => at(13.9, TAU * w)),
      )
      for (let j = 0; j < 9; j++) {
        const p = at(14.25, arc(j, 9))
        unit.oval("bolt" + k + "-" + j, j % 3 === 0 ? "whiteLight" : "brass", p, [1.17, 1.17, 1.17])
      }
    }
  }
}

function coils(main: Assembly, strand: number, index: number) {
  const unit = main.group("coil" + strand + "-" + index, "白瓷磁带 " + (strand === 0 ? "甲" : "乙") + (index + 1))
  const at = (u: number, r: number, v: number) => {
    const t = arc(index + u, 10)
    return frame(t)(r, shellAngle(t) + strand * PI + v)
  }
  const web = (id: string, color: string, r: number, a: number, b: number, m: number, r1 = r) =>
    unit.skin(id, color, 24, m, (u, v) => at(u, r + (r1 - r) * v, a + (b - a) * v))
  web("inside", "steel", 15.3, -0.49, 0.49, 5)
  web("surface", "pearl", 20.2, -0.36, 0.36, 4)
  for (const k of [-1, 1]) {
    web("rim" + k, "shell", 20.2, 0.36 * k, 0.48 * k, 2, 19)
    web("skirt" + k, "alum", 19, 0.48 * k, 0.49 * k, 1, 15.3)
    unit.line(
      "trim" + k,
      "pearl",
      samples(24, (u) => at(u, 19.6, 0.44 * k)),
      0.95,
    )
    unit.line(
      "thread" + k,
      "brass",
      samples(24, (u) => at(u, 16.9, 0.53 * k)),
      1.1,
    )
    unit.line(
      "threadlight" + k,
      "gilt",
      samples(24, (u) => at(u, 16.9, 0.582 * k)),
    )
    unit.line(
      "dark" + k,
      "navy",
      samples(24, (u) => at(u, 15, 0.43 * k)),
      1.04,
    )
    unit.line(
      "gasket" + k,
      "alum",
      samples(24, (u) => at(u, 20.5, 0.235 * k)),
    )
    unit.line(
      "flute" + k,
      "pearl",
      samples(24, (u) => at(u, 21, 0.32 * k)),
      0.93,
    )
  }
  // 片缝与快卸夹具避免落在同一位置。边缘两排铆钉在近看时才显露。
  for (let k = 0; k < 6; k++) {
    const u = k / 6
    unit.line(
      "seam" + k,
      "alum",
      samples(6, (w) => at(u, 20.5, -0.34 + 0.68 * w)),
    )
    if (k !== 0 && k !== 3) {
      for (const side of [-1, 1])
        unit.oval("stud" + k + "x" + side, "titanium", at(u, 21.8, side * 0.31), [1, 1, 1])
      continue
    }
    const large = k === 0
    unit.line(
      "brace" + k,
      large ? "brass" : "pearl",
      samples(9, (w) => at(u, 21.22, -0.53 + 1.06 * w)),
      large ? 1.85 : 1.21,
    )
    if (large)
      unit.line(
        "braze" + k,
        "gilt",
        samples(9, (w) => at(u, 22.9, -0.478 + 0.956 * w)),
      )
    for (const side of [-1, 1]) {
      const p = "tag" + k + "x" + side,
        v = 0.52 * side
      unit.line(p + "-clip", large ? "brass" : "shell", [at(u, 14.1, v), at(u, 21.1, v)], large ? 1.8 : 1.4)
      unit.oval(p + "-housing", "steel", at(u, 18.6, 0.594 * side), [1.7, 1.7, 1.7])
      unit.oval(p + "-pin", large ? "whiteLight" : "gilt", at(u, 18.55, 0.656 * side), [1.04, 1.04, 1.04])
    }
  }
}

export function magnets() {
  const ring = new Assembly("device", "五周期仿星器 · 曦冠")
  for (let i = 0; i < 10; i++) vessel(ring, i)
  for (let i = 0; i < 10; i++) {
    coils(ring, 0, i)
    coils(ring, 1, i)
  }
  return ring.node
}
