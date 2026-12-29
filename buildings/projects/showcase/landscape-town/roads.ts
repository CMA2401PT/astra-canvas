import { junction, road, type Fills, type Node, type Point } from "astra-canvas"
import { ground, type Field } from "./valley.ts"
import { bankPier, box, riverPier } from "./site.ts"

export const roadPaint: Fills = {
  carriageway: {
    name: "双车道、斑马线与桥侧灯带", preview: "asphalt",
    apply({ part, road, along, local: [, y], params }) {
      if (part.kind !== "road" || !road || y < 0) return
      const inset = part.width / 2 - Math.abs(road.offset)
      // On the ramp, the top course carries just the raised kerbs.
      const guard = params.guard ?? 0
      if (guard && road.depth < 1 && y > 1)
        return inset < 1 ? (along % 9 < 1 ? "gold" : "lattice") : undefined
      if (road.depth > 1 + guard) return inset < 1.1 ? "patina" : "ashlar"
      if (inset < 1) return y > 2 && along % 7 < 1 ? "gold" : "coping"
      if (along > 1 && along < 4)
        return Math.floor(road.offset) % 2 === 0 ? "porcelain" : "asphalt"
      if (Math.abs(road.offset - 1e-8) <= 0.5 && along % 7 < 4) return "gold"
      return "asphalt"
    },
  },
}

// The stepped footing reaches the solid bed in every column, even on a sloping bank.
// An abutment on dry ground needs no submerged courses.
function pier(field: Field, id: string, [x, top, z]: Point, across: boolean): Node[] {
  const nodes: Node[] = []
  const soffit = top - 2
  const foot = Math.min(1, soffit - 1)
  const bed: Point[] = []
  for (let u = x - 2; u < x + 2; ++u) for (let v = z - 2; v < z + 2; ++v) {
    bed.push([u, ground(field, u, v)!, v])
  }
  const bottom = bed[0][1]
  if (bed.every(([, y]) => y === bottom)) {
    nodes.push(box(id + "-foot", [x, (bottom + foot) / 2, z], [4, foot - bottom, 4], "slate"))
  } else {
    for (const [u, y, v] of bed) {
      nodes.push(box(`${id}-foot-${u}-${v}`, [u + 0.5, (y + foot) / 2, v + 0.5], [1, foot - y, 1], "slate"))
    }
  }
  if (soffit - 1 > foot) nodes.push(box(id + "-column",
    [x, (foot + soffit - 1) / 2, z], across ? [2, soffit - 1 - foot, 4] : [4, soffit - 1 - foot, 2], "ashlar"))
  nodes.push(box(id + "-cap", [x, soffit - 0.5, z], across ? [2, 1, 8] : [8, 1, 2], "coping"))
  return nodes
}

export function network(field: Field, rise: number): Node[] {
  const cross = junction("cross", [-52, 1, 24], { name: "站前十字街", width: 10 })
  const bridge: Point[] = [[15, 5, 24], [riverPier[0], 5, riverPier[1]], [38, 5, 24]]
  const ramp: Point[] = [
    [-49, 3, 10], [-38, 5, 4], [-21, rise - 3, 4], [-3, rise, 4],
    [11, rise, 10], [15, rise, 21], [bankPier[0], rise, bankPier[1]], [14, rise, 51],
    [6, rise, 64], [-9, rise, 69], [-28, rise, 69], [-43, rise, 69],
    [-63, rise, 69], [-78, Math.round(rise * 0.65), 69], [-94, 2, 69],
  ]
  const fill = "carriageway"
  const parts: Node[] = [
    cross,
    road("west", [cross.west, [-105, 24]], { name: "车站大道", fill }),
    road("south", [cross.south, [-52, 90]], { name: "南街", fill }),
    road("east", [cross.east, [-9, 1, 24], ...bridge, [57, 1, 24], [105, 1, 24]],
      { name: "白鹭桥", thickness: 2, fill }),
    road("ramp", [cross.north, ...ramp.map(([x, h, z]): Point => [x, h + 1, z]), [-105, 2, 69]],
      { name: "松湾回旋高架", thickness: 3, fill, params: { guard: 1 } }),
  ]
  // Leave both lower carriageways completely clear. Caps follow the local direction of travel.
  for (const p of bridge) parts.push(...pier(field, "bridge-" + p[0], p, true))
  for (const p of ramp) {
    const [x, h, z] = p
    if (h < 4 || z === 21) continue
    parts.push(...pier(field, `ramp-${x}-${z}`, p, x < 5 || z > 60))
  }
  for (const z of [19, 28]) {
    parts.push(box("balustrade-" + z, [26.5, 5.5, z + 0.5], [27, 1, 1], "lattice"))
    for (const x of [23, 31, 39]) {
      const id = `span-${x}-${z}`
      parts.push(
        box(id + "-post", [x + 0.5, 7, z + 0.5], [1, 2, 1], "patina"),
        box(id + "-light", [x + 0.5, 8.5, z + 0.5], [1, 1, 1], "light"),
      )
    }
  }
  return parts
}
