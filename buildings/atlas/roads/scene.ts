import { defineBuilding, type Fills, type Node, type Palette } from "astra-canvas"
import { lanes, avenues, flyovers, crossings, forestRoads, type Route } from "../roads.ts"
import { paint, length, box, along } from "../plan.ts"

const palette: Palette = {
  asphalt: { name: "玄武岩沥青", color: "#52525d", pattern: "grain", texture: 0.18 },
  rail: { name: "防撞栏", color: "#aaa599", pattern: "metal" },
  foot: { name: "人行道", color: "#928c86", pattern: "tile", texture: 0.16 },
  line: { name: "道路标线", color: "#b8b6ab" },
  amber: { name: "中央黄线", color: "#efc283" },
  girder: { name: "桥底钢梁", color: "#343c48", pattern: "metal" },
  flood: { name: "路灯", color: "#fff2c1", glow: 0.55 },
}
const fills: Fills = {
  street: {
    name: "人行道与标线",
    preview: "asphalt",
    apply({ part, distance: d, along }) {
      if (part.kind !== "line") return
      const r = part.radius!
      if (d > r - 0.88) return "foot"
      if (r > 3.3 && d < 0.44 && along % 8 < 4) return "amber"
      if (r > 2.7 && along % 18 < 1 && d > 1.7) return "line"
      return "asphalt"
    },
  },
  deck: {
    name: "立交、引桥与墩柱",
    preview: "rail",
    apply({ local: [, y], distance, along, params: p }) {
      const dx = Math.sqrt(Math.max(0, distance * distance - y * y))
      if (dx > p.r) return
      const h = 1 + Math.floor(Math.min(1, along / 16, (p.len - along) / 16) * p.rise)
      const layer = Math.floor(y) + 3
      if (layer < 1 || layer > h + 1) return
      const edge = dx > p.r - 0.85
      if (layer === h + 1) return edge ? "rail" : undefined
      if (layer === h) {
        if (edge) return "girder"
        if (dx < 0.47 && along % 6 < 3) return "line"
        return "asphalt"
      }
      if (layer === h - 1 || (along % 23 < 2 && dx < p.r * 0.6)) return "girder"
    },
  },
}
export default defineBuilding({
  name: "滨海交通网",
  palette,
  fills,
  build() {
    const parts: Node[] = []
    const buildAtGrade = (id: string, routes: Route[]) =>
      routes.forEach((r, i) => parts.push(paint(id + "-" + i, r, 1, "street")))
    buildAtGrade("trail", forestRoads)
    buildAtGrade("lane", lanes)
    buildAtGrade("avenue", avenues)
    function bridge(id: string, r: Route, rise: number) {
      parts.push({
        id,
        kind: "line",
        points: r.points.map(([x, z]) => [x, 0, z]),
        transform: { translate: [0, 3.5, 0] },
        radius: Math.hypot(r.width / 2, 4.1),
        params: { r: r.width / 2, len: length(r), rise },
        fill: "deck",
      })
    }
    flyovers.forEach((r, i) => bridge("slope-" + i, r, i < 3 ? 4 : 3))
    crossings.forEach((r, i) => bridge("span-" + i, r, 2))
    for (const [i, r] of [...avenues, ...forestRoads].entries()) {
      const l = length(r)
      for (let s = 11; s < l; s += 25) {
        const [x, z] = along(r, s),
          [u, v] = along(r, s + 1)
        const d = r.width / 2
        const a = Math.floor(x + (z - v) * d) + 0.5,
          b = Math.floor(z + (u - x) * d) + 0.5
        parts.push(
          box("lamp-" + i + "-" + s, [a, 3, b], [1, 3, 1], "girder"),
          box("bulb-" + i + "-" + s, [a, 5.5, b], [1, 1, 1], "flood"),
        )
      }
    }
    return parts
  },
})
