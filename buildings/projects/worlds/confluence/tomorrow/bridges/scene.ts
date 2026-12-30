import { defineBuilding, road, type Point } from "astra-canvas"
import { court, west, trail, sites, crossing } from "../chart.ts"
import { Frame, blend, eye } from "../shape.ts"
import { ceramic, indigo, library, garden, lights, paint } from "../paints.ts"
import { trim, lamp } from "../reading.ts"

function inset(p: Point) {
  if (p === court) return 14
  if (p === crossing) return 8
  const island = Object.values(sites).find((s) => s.at === p)
  return island ? island.radius - 3 : 0
}
const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[2] - b[2])

// 两端先退入平台三格，再分配整段的纵坡。平台中心留给书亭，不从厅内穿行。
export function link(path: Point[]) {
  const from = path[0],
    to = path.at(-1)!
  const lengths = [0]
  for (let i = 1; i < path.length; i++) lengths.push(lengths[i - 1] + dist(path[i], path[i - 1]))
  const first = inset(from),
    last = lengths.at(-1)! - inset(to)
  const point = (u: number): Point => {
    const i = Math.max(
      1,
      lengths.findIndex((d) => d >= u),
    )
    const t = (u - lengths[i - 1]) / (lengths[i] - lengths[i - 1])
    return [
      blend(path[i - 1][0], path[i][0], t),
      blend(from[1], to[1], (u - first) / (last - first)),
      blend(path[i - 1][2], path[i][2], t),
    ]
  }
  return [first, ...lengths.filter((l) => l > first + 7 && l < last - 7), last].map(point)
}

export default defineBuilding({
  name: "候鸟书城 · 来信长桥",
  namespace: "rookery-causeway",
  environment: "coast",
  palette: paint(ceramic, indigo, library, garden, lights),
  fills: {
    ...trim,
    arcade: {
      name: "瓷拱过水，砂金压边",
      preview: "ivory",
      apply({ part, local: [, y], along, road, params: { span, main, n }, random }) {
        if (part.kind !== "road" || !road || y < -4) return
        const deck = road.depth - 6
        const near = part.width * 0.5 - Math.abs(road.offset)
        const u = along / span,
          p = span * Math.abs(u - Math.round(u)),
          side = near < 1.03
        if (deck < 0) {
          if (side && u > 0.07 && u < n - 0.07) {
            if (p < 0.62 && main && deck > -5) {
              return deck > -2 ? "ivory" : deck > -3 ? "brass" : deck > -4 ? "lamp" : "gold"
            }
            if (deck > -1) return main && p < 1.68 ? "ivory" : "post"
          }
          return "air"
        }
        if (deck < 1) {
          if (side) return "white"
          if (near < 1.91 && part.width > 6) return p < 0.96 ? "lamp" : "rim"
          if (main && Math.abs(road.offset) < 0.64 && p < 1.12) return "inlay"
          return Math.floor(along) % 7 === 0 && main ? "tile" : random() < 0.32 ? "white" : "ivory"
        }
        const shallow = part.width < 7
        if (deck < 2 && !shallow) return near < 0.85 ? "gold" : "shell"
        // 同一拱跨中的净空按半圆弦长求得，窄脚桥的拱线压低。
        const clear = span * 0.5 - (shallow ? 0.79 : 1.49)
        const centre = Math.max(0, span * 0.5 - p)
        const lift = shallow ? 0.52 : 0.96
        const q = Math.hypot(centre, Math.max(0, clear - (deck - (shallow ? 1 : 2.8)) / lift)) - clear
        if (q < 0) return
        if (near < (shallow ? 0.36 : 1.1)) return
        if (p < (shallow ? 0.7 : 1.48) && deck > clear * lift + 3.5) {
          if (y <= 1.6) return "stone"
          if (deck < clear * lift + 4.5) return "rim"
          if (near < 2.1) return "white"
          return p < 0.6 ? "shell" : "ivory"
        }
        if (q < 0.96) return "white"
        if (q < 1.56) return "rim"
        return deck < 3.69 ? "ivory" : "shell"
      },
    },
  },
  cameras: [eye("west", "长桥灯", [-119, 18, 108], [-74, 13, 87], 67)],
  build() {
    const f = new Frame()
    for (const [id, { path, width, span, main }] of Object.entries(trail)) {
      const line = link(path)
      let length = 0
      for (let i = 1; i < line.length; i++)
        length += Math.hypot(dist(line[i - 1], line[i]), line[i - 1][1] - line[i][1])
      const n = Math.max(1, Math.round(length / span))
      f.add(
        road(
          id,
          line.map(([x, y, z]) => [x + 0.5, y + 6, z + 0.5]),
          {
            width,
            thickness: Math.max(...line.map((q) => q[1])) + 10,
            fill: "arcade",
            params: { span: length / n, main: main ? 1 : 0, n },
          },
        ),
      )
    }

    // 桥座向西保留整面平直的接口。
    const gate = f.group("gate", "初稿埠", west)
    gate.box("plinth", "shell", [0, -3, -7], [11, -1, 7])
    gate.box("parapet", "rim", [0, -2, -7], [11, -2, 7])
    gate.box("walkway", "pavement", [0, -1, -7], [11, -1, 7])
    gate.box("clear", "air", [0, 0, -5], [10, 4, 5])
    for (const s of [-1, 1]) {
      gate.disc("pier-" + s, "ivory", [3, -13, 5 * s], 1.75, 11, 1.23)
      gate.disc("shoe-" + s, "stone", [3, -13, 5 * s], 2.2, 6, 1.8)
      lamp(gate.group("light-" + s, "迎客灯"), [3, 0, 6 * s], 7)
      gate.box("rail-" + s, "post", [0, 0, 7 * s], [6, 0, 7 * s])
    }
    return f.parts
  },
})
