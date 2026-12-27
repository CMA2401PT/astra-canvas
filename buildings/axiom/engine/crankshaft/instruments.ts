import type { Fill, Node, Point } from "astra-canvas"
import { path, tau } from "../machine.ts"

// 每一站在两壁分别画出位置曲线与一对气门的升程示意。编号朝过道内侧读。
const figures = [
  [7, 5, 5, 5, 7],
  [2, 6, 2, 2, 7],
  [7, 1, 7, 4, 7],
  [7, 1, 7, 1, 7],
  [5, 5, 7, 1, 1],
  [7, 4, 7, 1, 7],
  [7, 4, 7, 5, 7],
  [7, 1, 1, 1, 1],
  [7, 5, 7, 5, 7],
]

export const gauge: Fill = {
  name: "相位刻度",
  preview: "carbon",
  apply({ local: [x, y], params: { id, side, centre } }) {
    const u = Math.round((centre - x) * side),
      v = Math.round(y + 0.5)
    if (Math.abs(u) === 15 || Math.abs(v) === 4) return "oxide"
    if (u === -5) return "iron"
    if (Math.abs(v) > 2) return "soot"
    if (u <= -6) {
      const i = u + 13
      if (i < 0 || i > 6 || i === 3) return "soot"
      const bit = 1 << (2 - (i % 4))
      return figures[i < 3 ? 0 : id][2 - v] & bit ? "silver" : "soot"
    }
    const step = u + 3
    if (step < 0 || step > 16) return "soot"
    const cursor = 2 * (id - 1)
    const a = (tau * step) / 16
    const lift = Math.max(0, Math.sin(a)) ** 3 - Math.max(0, -Math.sin(a)) ** 3
    const ordinate = Math.round(2 * (side > 0 ? lift : Math.cos(a)))
    if (v === ordinate) return step === cursor ? "beacon" : "mint"
    if (step === cursor) return "honed"
    if (!v || step % 4 === 0) return "emerald"
    return "soot"
  },
}

export function instruments(): Node[] {
  const parts: Node[] = []
  for (const sign of [-1, 1]) {
    for (const side of [-1, 1]) {
      parts.push(
        {
          kind: "box",
          id: "sill-" + sign + "-" + side,
          fill: "iron",
          center: [111 * sign, -5, 6 * side],
          size: [198, 2, 2],
        },
        {
          kind: "box",
          id: "cap-" + sign + "-" + side,
          fill: "honed",
          center: [111 * sign, -4.5, 5.5 * side],
          size: [198, 1, 1],
        },
      )
    }
    for (let i = 0; i < 4; i++) {
      const centre = sign * (30 + 52 * i) + 0.5
      const id = i * 2 + (sign === 1 ? 2 : 1)
      for (const side of [-1, 1]) {
        const key = id + "-" + side
        parts.push(
          {
            kind: "box",
            id: "readout-" + key,
            fill: "gauge",
            params: { id, side, centre },
            center: [centre, -0.5, side * 7.5],
            size: [31, 9, 1],
          },
          { kind: "box", id: "shade-" + key, fill: "pewter", center: [centre, 3.5, side * 6.5], size: [33, 1, 2] },
          {
            kind: "box",
            id: "mark-" + key,
            fill: "beacon",
            center: [centre - side * 14, 3.5, side * 6.5],
            size: [2, 1, 1],
          },
        )
      }
    }
    for (const interval of [10, 55, 107, 159, 207]) {
      const x = sign * interval + 0.5
      const arch = (u: number): Point[] => [
        [u, -4, -6.5],
        [u, 3, -6.5],
        [u, 6.5, -3],
        [u, 6.5, 3],
        [u, 3, 6.5],
        [u, -4, 6.5],
      ]
      const key = sign + "-" + interval
      parts.push(
        path("arch-" + key, "oxide", arch(x), 1.2),
        path("inlay-" + key, "silver", arch(x - 0.95 * sign)),
        { kind: "box", id: "lamp-" + key, fill: "beacon", center: [x, 5.5, 0], size: [3, 1, 4] },
        { kind: "box", id: "threshold-" + key, fill: "oxide", center: [x, -5.5, 0.5], size: [1, 1, 9] },
      )
    }
  }
  return parts
}
