import { defineBuilding, type Point } from "astra-canvas"
import { sites, crossing, court, westArc, eastArc, type Islet } from "../chart.ts"
import { ceramic, garden, indigo, library, lights, paint } from "../paints.ts"
import { Frame, radial, tau, eye } from "../shape.ts"
import { cascade, flowerBed, lamp, rose, trim } from "../reading.ts"
import { plant } from "../tree/scene.ts"

export const squares: Record<string, [Point, number]> = {
  court: [court, 17],
  crossing: [crossing, 11],
  westTurn: [westArc, 10],
  eastTurn: [eastArc, 10],
}

function arcade(g: Frame, r: number, level: number) {
  const height = level + 4,
    n = Math.max(6, Math.round((r * tau) / 14.5))
  const args = { r, n, level }
  g.disc("apron", "ivory", [0, -2, 0], r, 2)
  g.disc("tiles", "pavement", [0, -1, 0], r - 1.28)
  g.arc("gilt", "rim", [0, -2, 0], r)
  if (level >= 7) {
    g.disc("dentils", "shade", [0, -3, 0], r - 0.85)
    g.disc("cornice", "ivory", [0, -4, 0], r - 2, 1, r - 1)
    // 相邻的半圆拱共享同一根立柱。拱肩有一道单独的浅色镶边。
    g.disc("arches", "arches", [0, -height, 0], r - 1.36, height - 4, r - 1.36, args)
    for (let i = 0; i < n; i++) {
      const p = radial([0, -height, 0], r - 3.27, (i * tau) / n)
      g.disc("shoe-" + i, "stone", p, 2.07, 6, 1.55)
      g.disc("pier-" + i, "shell", p, 1.67, height - 5, 1.29)
    }
  } else {
    for (let i = 0; i < 10; i++) {
      const [x, , z] = radial([0, 0, 0], r - 1.6, (i * tau) / 10)
      g.disc("pin-" + i, "shell", [x, -height, z], 1.05, height - 4, 0.91)
      g.disc("flare-" + i, "rim", [x, -4, z], 1.06, 2, 2.6)
    }
  }
  g.disc("post", "shade", [0, -height, 0], r * 0.21, height - 4, r * 0.24)
  g.disc("cap", "stone", [0, -6, 0], r * 0.24, 3, r * 0.82)
}

function gardens(g: Frame, item: Islet, random: (key: string) => number, seedFor: (key: string) => number) {
  if (item.kind === "study") {
    for (const d of [-1, 1]) lamp(g.group("lamp-" + d, "桌灯"), [Math.round(d * (item.radius - 3)), 0, 2], 3)
    return
  }
  const r = item.radius
  const bearings: Record<string, number[]> = {
    prologue: [0.96, -1.1, 2.82],
    nest: [-0.89, 1.27, 2.44],
    frame: [-1.35, 2.83],
    folio: [-1.24, 1.67, 2.89],
    draft: [0.9, -1.42, 2.59],
    foundry: [-0.57, 0.51, 1.49],
    return: [0.92, -1.59, 2.24],
    evening: [-1.04, 1.03, 2.43],
    melon: [-0.24, 0.25, 1.5, 1.91, 3.22],
    lily: [1.46, 1.13, 3.94],
  }
  for (const [i, a] of bearings[item.id].entries()) {
    const p = radial([0, 0, 0], r - 3.5, a)
    const id = item.id + "-" + i
    const kind = item.kind === "garden" || i === 2 ? 3 : i === 0 && item.kind !== "draft" ? 1 : 2
    const high = kind === 3 ? 15 : 10 + Math.round(4 * random(id))
    g.add(plant("tree-" + i, seedFor(id), p, high, kind === 3 ? 5 : high + 1, kind))
    lamp(g.group("pillar-" + i, "铜灯"), radial([0, 0, 0], r - 1.6, a + 0.2), 4)
    cascade(
      g.group("ivy-" + i, "悬花"),
      random,
      [0, 0, 0],
      r - 0.6,
      a - 0.24,
      a + 0.24,
      Math.min(15, item.at[1] - 3),
    )
  }
}

export default defineBuilding({
  name: "候鸟书城 · 水上台基",
  namespace: "rookery-landing",
  seed: 4802,
  palette: paint(ceramic, indigo, library, lights, garden),
  fills: {
    ...trim,
    arches: {
      name: "径向券洞",
      preview: "ivory",
      apply({ local: [u, y, v], params: { r, n } }) {
        const x = u - 0.5,
          z = v - 0.5,
          d = Math.hypot(x, z),
          offset = r - d
        if (offset > 5.4) return
        const k = (Math.atan2(x, z) / tau) * n,
          span = ((r - 3.18) * tau) / n
        const w = span * 0.5 - 1.36,
          a = span * (0.5 - Math.abs(k - Math.round(k)))
        const b = Math.max(0, y + 4 + w)
        const q = Math.hypot(a, b) - w
        if (q < 0) return
        if (q < 1.05) return "white"
        if (q < 1.62) return "rim"
        return offset < 2.5 ? "ivory" : "shell"
      },
    },
  },
  environment: "coast",
  cameras: [eye("main", "金线与水门", [-58, 76, 271], [9, 29, -39], 49)],
  build({ seedFor, random }) {
    const g = new Frame()
    for (const [id, [at, r]] of Object.entries(squares)) {
      const f = g.group(id, "临水广场", at)
      arcade(f, r, at[1])
      rose(f, r * 0.72, -1)
      if (id === "court") {
        for (const side of [-1, 1]) {
          lamp(f.group("lobby-" + side, "照壁"), [side * 9, 0, 10], 6)
          flowerBed(f.group("bouquet-" + side, "迎宾花台", [side * 9, 0, 8]), [0, 0, 0], 3, side === 1 ? 1 : 2)
        }
      }
    }
    for (const item of Object.values(sites)) {
      const f = g.group(item.id, "水上拱廊", item.at)
      arcade(f, item.radius, item.at[1])
      gardens(f, item, random, seedFor)
    }
    return g.parts
  },
})
