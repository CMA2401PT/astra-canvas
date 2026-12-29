import type { Fill, Node, Point } from "astra-canvas"
import { galleryFloor, galleryLength, tread } from "./layout.ts"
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
  apply({ local: [, y, z], params: { id, side, centre } }) {
    const u = Math.round((z - centre) * side),
      v = Math.round(y - 0.5)
    if (Math.abs(u) === 11 || Math.abs(v) === 4) return "oxide"
    if (u === -3) return "iron"
    if (Math.abs(v) > 2) return "soot"
    if (u <= -4) {
      const i = u + 10
      if (i < 0 || i > 6 || i === 3) return "soot"
      const bit = 1 << (2 - (i % 4))
      return figures[i < 3 ? 0 : id][2 - v] & bit ? "silver" : "soot"
    }
    const step = u + 2
    if (step < 0 || step > 12) return "soot"
    const cursor = Math.round((12 * (id - 1)) / 8)
    const a = (tau * step) / 12
    const lift = Math.max(0, Math.sin(a)) ** 3 - Math.max(0, -Math.sin(a)) ** 3
    const ordinate = Math.round(2 * (side > 0 ? lift : Math.cos(a)))
    if (v === ordinate) return step === cursor ? "beacon" : "mint"
    if (step === cursor) return "honed"
    if (!v || step % 3 === 0) return "emerald"
    return "soot"
  },
}

const firstArch = 2
export const pitch = (galleryLength - firstArch - 2) / 8
export const firstDial = firstArch + pitch / 2

export function instruments(): Node[] {
  const parts: Node[] = []
  const length = galleryLength
  const mid = length / 2
  for (const side of [-1, 1]) {
    parts.push(
      {
        kind: "box",
        id: "sill-" + side,
        fill: "iron",
        center: [6 * side, (galleryFloor - 3) / 2, mid],
        size: [2, -3 - galleryFloor, length],
      },
      {
        kind: "box",
        id: "cap-" + side,
        fill: "honed",
        center: [5.5 * side, -3.5, mid],
        size: [1, 1, length],
      },
    )
    for (let i = 0; i < 8; i++) {
      const centre = firstDial + pitch * i
      const id = i + 1
      const key = id + "-" + side
      parts.push(
        {
          kind: "box",
          id: "readout-" + key,
          fill: "gauge",
          params: { id, side, centre },
          center: [side * 7.5, 0.5, centre],
          size: [1, 9, 23],
        },
        {
          kind: "box",
          id: "shade-" + key,
          fill: "pewter",
          center: [side * 6.5, 4.5, centre],
          size: [2, 1, 23],
        },
        {
          kind: "box",
          id: "mark-" + key,
          fill: "beacon",
          center: [side * 6.5, 4.5, centre + side * 9],
          size: [2, 1, 2],
        },
      )
    }
  }
  for (let i = 0; i <= 8; i++) {
    const t = firstDial + (i - 0.5) * pitch
    const arch = (z: number): Point[] => [
      [-6.5, galleryFloor, z],
      [-6.5, 4, z],
      [-3, 7, z],
      [3, 7, z],
      [6.5, 4, z],
      [6.5, galleryFloor, z],
    ]
    parts.push(
      path("arch-" + i, "oxide", arch(t), 1.1),
      path("inlay-" + i, "silver", arch(t - 0.9)),
      { kind: "box", id: "lamp-" + i, fill: "beacon", center: [0, 6.5, t], size: [4, 1, 3] },
      { kind: "box", id: "threshold-" + i, fill: "oxide", center: [0, galleryFloor, t], size: [10, tread, 1] },
    )
  }
  return parts
}
