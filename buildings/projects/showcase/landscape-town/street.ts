import type { Fills, Node, Palette } from "astra-canvas"
import { box } from "./site.ts"

export const enamel: Palette = {
  red: { name: "莓红珐琅", color: "#e0443a", texture: 0.07 },
  mint: { name: "青柠汽水", color: "#4db7a7", texture: 0.07 },
  cream: { name: "奶油漆", color: "#fff2d3", texture: 0.09 },
  cab: { name: "蓝黑车窗", color: "#274561", pattern: "glass" },
}

export const streetFills: Fills = {
  traffic: {
    name: "巴士与小客车", preview: "red",
    apply({ local: [x, y, z], params: { bus, tone } }) {
      const a = Math.abs(x), h = Math.floor(y)
      const end = bus ? 4 : 3
      const paint = ["red", "mint", "orange", "porcelain"][tone]
      if (h === 0) {
        if (a === end - 1 && z) return "basalt"
        return a < end ? "graphite" : undefined
      }
      if (h === 1) return a === end && z ? x > 0 ? "light" : "red" : paint
      if (!bus && a > 2) return
      if (h === 2) return x % 3 === 0 ? (bus ? "cream" : paint) : "cab"
      if (!bus && a === 2) return
      return bus ? "cream" : paint
    },
  },
  booth: {
    name: "条纹篷冰饮摊", preview: "red",
    apply({ local: [x, y, z], params: { tone } }) {
      const h = Math.floor(y)
      const edge = Math.max(Math.abs(x), Math.abs(z))
      const stripe = tone ? "mint" : "red"
      if (h === 0) return edge === 2 ? "oak" : "wood"
      if (Math.abs(x) === 2 && Math.abs(z) === 1 && h < 5) return "wood"
      if (h === 1 && Math.abs(z) === 1) return "cream"
      if (h === 2 && Math.abs(z) === 1 && Math.abs(x) < 2) return x ? "gold" : stripe
      if (h === 3 && !x && !z) return "light"
      if (h === 4 || (h === 5 && edge < 2)) return x % 2 ? "cream" : stripe
    },
  },
  garden: {
    name: "绣球与金盏", preview: "heath",
    apply({ local: [, y], random }) {
      if (y < 1) return random() < 0.45 ? "heath" : "moss"
      const t = random()
      return t < 0.24 ? "daisy" : t < 0.5 ? "dandelion" : t < 0.76 ? "tulip" : "poppy"
    },
  },
  direction: {
    name: "雪峰标志", preview: "patina",
    apply({ local: [x, y] }) {
      const h = Math.floor(y)
      return Math.abs(Math.abs(x) - 2) + h === 3 ? "light" : "patina"
    },
  },
}

export function streetLife(rise: number): Node[] {
  const parts: Node[] = []
  // The three-block vehicles live on level stretches of one lane each.
  for (const [id, x, y, z, rotate, tone, bus] of [
    ["station-bus", -81, 1, 26, 0, 0, 1],
    ["shuttle", -34, rise, 71, 180, 1, 1],
    ["taxi", -53, 1, 45, -90, 2, 0],
    ["estate", 27, 5, 26, 0, 0, 0],
    ["van", 78, 1, 21, 180, 3, 1],
    ["roadster", -23, 1, 21, 180, 1, 0],
    ["coupe", 17, rise, 43, -90, 2, 0],
  ] as const) {
    parts.push({
      ...box(id, [0, 2, 0], [bus ? 9 : 7, 4, 3], "traffic"), params: { bus, tone },
      transform: { translate: [x + 0.5, y, z + 0.5], rotate },
    })
  }

  for (const [x, z, tone] of [[51, 2, 0], [43, 14, 1], [-35, 47, 0], [-18, 80, 1]]) {
    parts.push({
      ...box("kiosk-" + x, [0, 3, 0], [5, 6, 5], "booth"),
      params: { tone }, transform: { translate: [x + 0.5, 0, z + 0.5] },
    })
  }
  // The fascia backs directly onto the south end of the lift canopy.
  parts.push({ ...box("summit-sign", [0, 2, 0], [11, 4, 1], "direction"),
    transform: { translate: [17.5, 9, -2.5] } })
  for (const [x, z, width, depth] of [
    [-93, 17, 14, 2], [-70, 17, 14, 2], [-63, 43, 2, 12], [-63, 54, 2, 6],
    [-14, 59, 2, 4], [-9, 59, 2, 4], [-26, 59, 6, 2], [2, 59, 6, 2],
    [-91, 86, 10, 2], [-75, 76, 8, 2], [-30, 86, 13, 2], [-11, 79, 2, 9],
    [-29, 11, 12, 2], [-9, 11, 10, 2], [26, -16, 2, 14], [50, 13, 4, 2],
    [61, 17, 4, 2], [77, 17, 4, 2], [36, 56, 2, 10], [50, 62, 4, 2],
  ]) parts.push(box(`flowers-${x}-${z}`, [x, 1, z], [width, 2, depth], "garden"))

  for (const [x, z] of [
    [-84, 16], [-79, 16], [-58, 15], [-46, 30], [-58, 31], [-46, 60], [-58, 75],
    [-30, 60], [6, 59], [25, -6], [27, -26], [59, 13], [78, 13], [96, 18], [93, 30],
  ]) {
    const id = `lamp-${x}-${z}`
    parts.push(
      box(id + "-foot", [x + 0.5, 0.5, z + 0.5], [1, 1, 1], "slate"),
      box(id + "-pole", [x + 0.5, 3, z + 0.5], [1, 4, 1], "lattice"),
      box(id + "-glow", [x + 0.5, 5.5, z + 0.5], [1, 1, 1], "lantern"),
      box(id + "-cap", [x + 0.5, 6.5, z + 0.5], [1, 1, 1], "patina"),
    )
  }
  return parts
}
