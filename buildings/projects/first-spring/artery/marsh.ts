import {
  junction,
  mountain,
  plain,
  river,
  road,
  terrain,
  terrainField,
  type BuildContext,
  type Fills,
  type Node,
  type Point,
} from "astra-canvas"
import shelter from "@/shared/parts/special/quay-pergola"
import waterfowl from "../fauna/animal/scene.ts"
import { lines } from "../survey.ts"
import { Detail } from "../works.ts"

export const marshFills: Fills = {
  shoal: {
    name: "融雪浅滩",
    preview: "sod",
    apply({ local: [, y], terrain: c, random }) {
      if (!c) return
      if (c.water != null && y > c.ground) return "water"
      if (c.ground - y > 1) return "blueSteel"
      if (c.water != null) return "bone"
      return random(7) < 0.18 ? "fern" : "sod"
    },
  },
  walk: {
    name: "桦木栈道与桩脚",
    preview: "plank",
    apply({ road, part, along, local: [, y], random }) {
      if (!road || part.kind !== "road") return
      const rim = part.width / 2 - Math.abs(road.offset)
      const beam = along % 8 < 1.4
      if (road.depth <= 1) {
        if (rim < 1) return beam ? "gilt" : "wood"
        return beam || random(9) < 0.25 ? "birch" : "plank"
      }
      if (road.depth <= 2 && (rim < 1 || beam)) return "wood"
      if (beam && rim < 1.2 && y > -2) return y < 1 ? "blueSteel" : "trim"
    },
  },
}

// 支汊水位与冰河齐平。草屿托住水台，中央水道穿过两排木桩，向东汇回主河。
export function marsh({ place, random }: BuildContext): Node {
  const shoal = terrain(
    "hide-shoal",
    [
      plain(
        [
          [208, 160],
          [212, 156],
          [221, 154],
          [231, 158],
          [232, 163],
          [228, 170],
          [229, 175],
          [222, 178],
          [213, 176],
          [210, 172],
          [212, 167],
        ],
        { y: 2 },
      ),
      mountain(
        [
          [210, 160],
          [216, 156],
          [222, 156],
          [225, 159],
          [220, 162],
          [212, 162],
        ],
        { y: 2, height: 2 },
      ),
      river(
        [
          [207, 165],
          [214, 163],
          [219, 166],
          [225, 166],
          [233, 161],
        ],
        { y: 1, width: 4.5, depth: 2 },
      ),
    ],
    { name: "芦苇洲", base: -3, fill: "shoal" },
  )
  const field = terrainField(shoal)
  const d = new Detail()
  for (let x = 209; x < 232; x++)
    for (let z = 154; z < 178; z++) {
      if (x >= 214 && x <= 227 && z >= 157 && z <= 172) continue
      const key = "reed-" + x + "-" + z
      if (random(key) > 0.22) continue
      const c = field.column(x + 0.5, z + 0.5)
      if (!c || c.water != null) continue
      const y = Math.round(c.ground)
      d.rect(key, random(key + "-kind") < 0.45 ? "fern" : "leaf", x, y, z, x + 1, y + 1, z + 1)
      if (random(key + "-tips") < 0.35) d.rect(key + "-tip", "rose", x, y + 1, z, x + 1, y + 2, z + 1)
    }

  const { width, knots, name } = lines.hide
  const [head, turn, bank, ramp, end] = knots.map(([x, z, y]): Point => [x, y, z])
  const cross = junction("hide-cross", [203.5, 6, 165.5], { width, fill: "plank", thickness: 2 })
  const deck = { thickness: 9, fill: "walk" }
  for (const x of [201, 205])
    for (const z of [163, 167]) {
      const key = "light-" + x + "-" + z
      d.rect(key + "-pile", "trim", x, -1, z, x + 1, 7, z + 1)
      d.rect(key + "-ring", "gilt", x, 7, z, x + 1, 8, z + 1)
      d.rect(key + "-lamp", "cream", x, 8, z, x + 1, 9, z + 1)
      d.rect(key + "-cap", "teal", x, 9, z, x + 1, 10, z + 1)
    }
  return {
    id: "hide",
    kind: "group",
    name,
    children: [
      shoal,
      cross,
      road("hide-north", [head, turn, cross.north], deck),
      road("hide-south", [cross.south, bank, ramp, end], deck),
      road("hide-east", [cross.east, [212, 6, 165.5], [218, 6, 165.5]], deck),
      ...d.list,
      place("hide-pergola", shelter, {
        params: { bays: 1, stilts: 6, shade: 0, tone: 1 },
        transform: { translate: [221, -1, 166], rotate: -90 },
      }),
      place("reed-duck", waterfowl, {
        params: { species: 5, yaw: 90 },
        transform: { translate: [212, 2, 174] },
      }),
      place("reed-duckling", waterfowl, {
        params: { species: 5, yaw: 180 },
        transform: { translate: [216, 2, 176] },
      }),
    ],
  }
}
