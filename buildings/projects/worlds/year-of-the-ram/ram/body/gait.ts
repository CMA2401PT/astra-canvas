import type { Fills, Node, Point } from "astra-canvas"
import { profile, route, tube, type Knot } from "../forms.ts"
import { oval } from "../style.ts"

export const details: Fills = {
  cuff: {
    name: "环金",
    preview: "gilt",
    apply({ local: [x, y, z] }) {
      if (Math.abs(y) > 1.48) return y > 0 ? "blaze" : "honey"
      if (Math.abs(x) < 0.75 || Math.abs(z) < 0.75) return "blaze"
      if (Math.abs(x) + Math.abs(z) > 6.6 || x > 2.8) return "amber"
      return "gilt"
    },
  },
  cloven: {
    name: "分趾",
    preview: "walnut",
    apply({ local: [x, y, z] }) {
      if (Math.abs(z) < 0.82 && y < -7) return "sole"
      if (y < -9.2 || x < -2.4) return "hoof"
      if (y > -5.3 || x > 2.1) return "umber"
      return "walnut"
    },
  },
}

type Leap = {
  name: string
  upper: Knot[]
  knee: Point
  lower: Knot[]
  angle: number
}

// 腕、飞节和蹄尖分开转向，让四条腿在仰视和侧视时都有空隙。
const legs: Record<string, Leap> = {
  "fore-right": {
    name: "前蹄 · 屈",
    upper: [
      [27, -9, 11, 6.6],
      [35, -7, 13.3, 5.1],
      [43, -4.5, 14.5, 3.8],
      [49.5, -2.5, 14, 4.2],
      [53, -3, 13.5, 4.3],
    ],
    knee: [53, -3, 13.5],
    lower: [
      [53, -3, 13.5, 4.5],
      [51.4, -9, 13, 4.2],
      [47.3, -16, 12.3, 3.3],
      [43.5, -22.2, 12, 3.6],
    ],
    angle: -31,
  },
  "fore-left": {
    name: "前蹄 · 探",
    upper: [
      [27, -8, -8, 7.4],
      [36, -6, -10, 5.3],
      [49, 0, -9, 3.9],
      [60, 2.5, -8.5, 4.1],
      [66, 1.5, -8.5, 4.5],
    ],
    knee: [66, 1.5, -8.5],
    lower: [
      [66, 1.5, -8.5, 4.4],
      [71, -1, -8.5, 4],
      [75, -7, -8.5, 3.4],
      [77, -11.7, -8.5, 3.7],
    ],
    angle: 25,
  },
  "hind-right": {
    name: "后蹄 · 跃",
    upper: [
      [-24, -12, 7, 10.4],
      [-32, -18, 8, 9.1],
      [-38, -22, 8, 7.3],
      [-45, -28, 8, 5.7],
    ],
    knee: [-45, -28, 8],
    lower: [
      [-45, -28, 8, 5.4],
      [-49, -34, 8, 4],
      [-52.5, -40, 8, 3.5],
      [-55.5, -45, 8, 3.6],
    ],
    angle: -39,
  },
  "hind-left": {
    name: "后蹄 · 蹬",
    upper: [
      [-28, -10, -7.3, 9.4],
      [-35, -10, -8.4, 8.1],
      [-45, -11.4, -8, 5.6],
      [-54, -12, -8, 4.5],
    ],
    knee: [-54, -12, -8],
    lower: [
      [-54, -12, -8, 4.5],
      [-59, -15, -8, 4.3],
      [-65, -21, -8, 3.5],
      [-72, -27, -8, 3.6],
    ],
    angle: -47,
  },
}

function foot(id: string, [x, y, z]: Knot, angle: number): Node {
  return {
    id: id + "-ankle",
    kind: "group",
    transform: { translate: [x, y, z], rotate: [0, 0, angle] },
    children: [
      oval(id + "-fur", "snow", [0, -1.5, 0], [3.62, 4.4, 3.65]),
      profile(
        id + "-gold",
        "cuff",
        [
          [-2.15, -4.4, 4.4, 4.48],
          [-1.3, -5.3, 5.3, 5.3],
          [1.3, -5.3, 5.3, 5.3],
          [2.15, -4.4, 4.4, 4.48],
        ],
        "y",
      ),
      profile(
        id + "-hoof",
        "cloven",
        [
          [-10.6, -1, 3.1, 2.7],
          [-9.2, -2.8, 3.6, 3.65],
          [-6.5, -3.6, 3.45, 3.9],
          [-4, -3.42, 3.1, 3.6],
        ],
        "y",
      ),
    ],
  }
}

export function gallop(): Node[] {
  return Object.entries(legs).map(([id, { name, upper, knee, lower, angle }]) => ({
    id,
    name,
    kind: "group",
    children: [
      tube(id + "-upper", "shank", route(upper)),
      oval(id + "-joint", "wool", knee, [4.66, 4.61, 4.75]),
      tube(id + "-lower", "shank", route(lower)),
      foot(id, lower.at(-1)!, angle),
    ],
  }))
}
