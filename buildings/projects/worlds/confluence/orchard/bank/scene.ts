import { defineBuilding, type Node, type Point, type Sample } from "astra-canvas"
import tower from "../tower/scene.ts"
import pavilion from "../pavilion/scene.ts"
import kiosk from "../kiosk/scene.ts"
import lookout from "@/shared/architecture/chinese/jade-hall"
import market from "../market/scene.ts"
import shrine from "../shrine/scene.ts"
import bow from "@/shared/parts/chinese/paradise-bridge"
import palace from "@/shared/architecture/chinese/jin-palace"
import pagoda from "@/shared/architecture/chinese/jin-pagoda"
import house from "@/shared/architecture/chinese/jin-house"
import stairs from "@/shared/parts/chinese/kasumi-stair"
import jade from "@/shared/parts/chinese/jade-bridge"
import lamp from "@/shared/props/lighting/paradise-lamp"
import boat from "@/shared/props/decor/sampan"
import arc from "../arc/scene.ts"
import { sites, shops } from "../plan.ts"
import { box } from "../carpentry.ts"

// 高殿前墙，栏杆在迎风幡阶上端留宽十九格的缺口。
function wall({ local, params: { cx, cz, a, b, door, y0, y1 }, random }: Sample) {
  const [u, y, v] = local.map(Math.floor)
  const x = Math.abs(u - cx),
    z = Math.abs(v - cz)
  const edge = Math.min(a - x, b - z)
  const h = y1 - y
  const q = a - x > b - z ? x : z
  const front = v > cz && b - z < 3
  if (h < 0) {
    if (edge > 0 || (front && x <= door)) return
    if (q % 6 === 0 || (x === a && z === b)) return h === -3 ? "crown" : "ivory"
    return h === -1 ? "rail" : h === -2 ? "cap" : undefined
  }
  if (h === 0) return edge < 2 || q % 9 === 0 ? "ivory" : edge === 2 ? "slate" : undefined
  if (edge > 1) return
  if (h === 1 || y === y0) return "slate"
  if (h === 2 || y === y0 + 1 || y === y0 + 2) return "ivory"
  const bead = Math.abs((q % 12) - 6) + Math.abs(h - 8)
  if (q % 12 < 2) return "ash"
  if (bead === 0) return "lantern"
  if (bead === 1) return "red"
  if (bead === 2) return "ivory"
  return random() < 0.2 ? "ash" : "cliff"
}

function podium(id: string, [cx, y, cz]: Point, a: number, b: number, rise: number, door: number) {
  const y0 = y - rise - 1,
    y1 = y - 1
  return box(id, "wall", [cx - a, y0, cz - b], [cx + a, y1 + 3, cz + b], { cx, cz, a, b, y0, y1, door })
}

// 旧楼南侧留有一整圈原作高栏。木梯越栏而过，保留下方的石雕。
function towerCrossing(): Node[] {
  const parts: Node[] = []
  for (let t = -7; t <= 7; t++) {
    const z = -73 + t,
      y = 26 + Math.min(7, 8 - Math.abs(t))
    parts.push(box("over-" + t, Math.abs(t) <= 1 ? "cedar" : "wood", [-145, y, z], [-141, y, z]))
    for (const s of [-1, 1]) {
      const x = -143 + 3 * s
      const key = t + "-" + s
      parts.push(box("edge-" + key, "beam", [x, y, z]))
      if (Math.abs(t) === 4) parts.push(box("leg-" + key, "beam", [x, 27, z], [x, y - 1, z]))
      if (!(t % 3)) {
        parts.push(box("peg-" + key, "red", [x, y + 1, z]))
        parts.push(box("seal-" + key, "crown", [x, y + 2, z]))
      } else parts.push(box("banister-" + key, "fence", [x, y + 1, z]))
    }
  }
  return parts
}

function shoreRamp(): Node[] {
  const parts: Node[] = []
  for (let x = 30; x <= 40; x++) {
    const h = Math.ceil((x - 30) / 2) + 3
    parts.push(
      box("ramp-" + x, "cliff", [x, -2, 101], [x, h - 1, 109]),
      box("rise-" + x, x % 2 ? "step" : "stone", [x, h, 101], [x, h, 109]),
    )
    for (const s of [-1, 1]) {
      const z = 105 + s * 5
      parts.push(
        box("side-" + x + "-" + s, "ash", [x, -2, z], [x, h - 2, z]),
        box("band-" + x + "-" + s, "slate", [x, h - 1, z]),
        box("top-" + x + "-" + s, "ivory", [x, h, z]),
        box("handrail-" + x + "-" + s, "rail", [x, h + 1, z]),
        box("lid-" + x + "-" + s, "cap", [x, h + 2, z]),
      )
      if (x % 5 === 0) {
        parts.push(box("palm-" + x + "-" + s, "ivory", [x, -2, z], [x, h + 2, z]))
        parts.push(box("bead-" + x + "-" + s, "brass", [x, h + 3, z]))
      }
    }
  }
  return parts
}

function pier(): Node[] {
  const parts = [
    box("joint", "wood", [97, 7, 100], [108, 8, 110]),
    box("apron", "stone", [80, 8, 99], [97, 8, 110]),
    box("stitch", "cedar", [97, 8, 100], [97, 8, 110]),
  ]
  for (const z of [100, 110]) {
    for (const x of [98, 106]) {
      const k = x + "-" + z
      parts.push(box("pile-" + k, "beam", [x, -2, z], [x, 11, z]), box("socket-" + k, "brass", [x, 12, z]))
    }
    parts.push(box("side-" + z, "fence", [99, 9, z], [105, 9, z]))
  }
  return parts
}

export default defineBuilding({
  name: "朱楼旧梦",
  namespace: "confluence-old-quarter",
  environment: "coast",
  seed: 317,
  palette: {
    slate: { name: "勾边", color: "#5f6274" },
    ivory: { name: "白石", color: "#f0e7ce" },
    cap: { name: "栏帽", color: "#f2dfc4", shape: "slab" },
    rail: { name: "石栏杆", color: "#d6d0ba", shape: "fence" },
    crown: { name: "望柱头", color: "#efc16a", shape: "slab" },
    stone: { name: "青石", color: "#beb7ae", pattern: "tile" },
    red: { name: "朱砂", color: "#c93221" },
    ash: { name: "条石", color: "#afaba0", pattern: "brick" },
    cliff: { name: "城砖", color: "#807d77", pattern: "brick" },
    lantern: { name: "琥珀", color: "#ffcc76", glow: 0.86 },
    step: { name: "半阶", color: "#d2c7b6", shape: "slab" },
    wood: { name: "金杉木", color: "#b07841", pattern: "plank" },
    beam: { name: "枕木", color: "#65412b", pattern: "plank" },
    brass: { name: "码头铜", color: "#e4af5b", pattern: "metal" },
    cedar: { name: "榉木", color: "#915129", pattern: "plank" },
    westLadder: { name: "西向阁梯", color: "#ac743b" },
    fence: { name: "麻绳", color: "#b38048", shape: "fence" },
  },
  fills: { wall: { name: "花墙照殿", preview: "cliff", apply: wall } },
  build({ place, seedFor }) {
    const floor = ([x, y, z]: Point, offset = -1) => ({ translate: [x, y + offset, z] as Point })
    const chamber = { bays: 1, open: 1, rows: 1, spacing: 5, centerBay: 7 }
    const parts: Node[] = [
      place("hill-kiosk", kiosk, { transform: floor(sites.skylight, 0) }),
      place("sunrise", lookout, { transform: floor(sites.sunrise), params: chamber }),
      place("pines", lookout, { transform: floor(sites.pines), params: chamber }),
      place("harbor", market, { transform: floor(sites.market) }),
      podium("palace-wall", sites.palace, 37, 35, 16, 9),
      place("hall", palace, { params: { style: 0, bays: 5, floors: 2 }, transform: floor(sites.palace) }),
      place("standard", stairs, { params: { rise: 15, width: 21, spacing: 9 }, transform: floor(sites.stair) }),
      place("original-tower", tower, { transform: floor(sites.tower) }),
      place("original-pavilion", pavilion, { transform: floor(sites.pavilion, 0) }),
      // 用琥珀灯芯接起阁心的暗海晶石柱和上方灯帽。
      box("pavilion-wick", "lantern", [-12, 53, -85], [-12, 55, -85]),
      place("original-shrine", shrine, { transform: { translate: [-154, 24, -28] } }),
      place("cliff-pagoda", pagoda, { params: { floors: 5 }, transform: floor(sites.pagoda) }),
      place("red-bridge", jade, { params: { bays: 5 }, transform: floor(sites.covered) }),
      place("original-bridge", bow, { transform: floor(sites.bow, -2) }),
      place("harvest-moon", arc, { transform: floor(sites.stone) }),
      ...towerCrossing(),
      ...shoreRamp(),
      ...pier(),
    ]
    for (const [id, x, top, z, width, depth, floors, kind, form, rotate] of shops) {
      parts.push(
        place(id, house, {
          seed: seedFor(id),
          params: { width, depth, floors, kind, form, tone: 0 },
          transform: { translate: [x + Number(rotate === -90), top - 1, z], rotate },
        }),
      )
    }
    // 东岸小店转了 90°，梯子贴着东侧梁枋，踏棍改朝西。
    parts.push(box("west-stair", "westLadder", [100, 17, -39], [100, 28, -39]))
    for (const [x, y, z] of [
      [-143, 27, -66],
      [-12, 24, -60],
      [-77, 39, -73],
      [71, 21, -61],
    ] as const)
      for (const side of [-1, 1])
        parts.push(place("lamp-" + x + "-" + side, lamp, { transform: { translate: [x + 6 * side, y, z] } }))
    for (const [id, x, z, rotate, canopy] of [
      ["sugar", 36, 136, 7, 1],
      ["supper", 88, 149, -22, 0],
      ["ferry", 119, 62, -87, 1],
    ] as const)
      parts.push(place(id, boat, { transform: { translate: [x, 0, z], rotate }, params: { canopy } }))
    return parts
  },
  cameras: [
    {
      id: "town",
      name: "从水面回望",
      eye: [151, 130, 237],
      target: [-22, 45, -57],
      fov: 42,
      rect: [0, 0, 0.65, 1],
    },
    { id: "span", name: "桥上客", eye: [76, 22, 72], target: [39, 21, 12], fov: 33, rect: [0.65, 0, 0.35, 1] },
  ],
})
