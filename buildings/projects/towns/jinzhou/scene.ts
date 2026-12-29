import {
  defineBuilding,
  terrain,
  plain,
  lake,
  river,
  mountain,
  terrainField,
  road,
  type Node,
  type Point2,
} from "astra-canvas"
import { decor } from "./decor.ts"
import pagoda from "@/shared/architecture/chinese/jin-pagoda"
import hall from "@/shared/architecture/chinese/jade-hall"
import ensemble, { ensemblePlan } from "@/shared/architecture/chinese/jin-ensemble"
import court, { face } from "@/shared/architecture/chinese/jin-court"
import palace from "@/shared/architecture/chinese/jin-palace"
import house from "@/shared/architecture/chinese/jin-house"
import walk from "@/shared/parts/chinese/jin-walk"
import tree from "@/shared/nature/trees/cloud-tree"
import boat from "@/shared/props/decor/sampan"

export default defineBuilding({
  name: "锦州 · 云津阙",
  environment: "ink",
  seed: 616,
  params: { gap: -1, peak: 0, spring: 1, gateBays: 0, mirror: -1 },
  catalog: { ensemble, palace, house, court, walk, tree, boat },
  cameras: [
    {
      id: "river",
      name: "隔河望阙",
      eye: [216, 362, 579],
      target: [0, 38, -5],
      ortho: 370,
      fitAspect: 1.51,
      fov: 37,
      avoidPanels: true,
      rect: [0, 0, 0.7, 1],
    },
    {
      id: "high",
      name: "折殿与夹廊",
      eye: [315, 209, 50],
      target: [36, 48, -79],
      ortho: 205,
      fitAspect: 1.48,
      fov: 35,
      rect: [0.7, 0, 0.3, 0.34],
    },
    {
      id: "south",
      name: "十里灯市",
      eye: [139, 55, 240],
      target: [-10, 14, 82],
      ortho: 135,
      fitAspect: 1.54,
      fov: 35,
      rect: [0.7, 0.34, 0.3, 0.33],
    },
    {
      id: "gate",
      name: "穿城入殿",
      eye: [8, 14, 133],
      target: [0, 30, 23],
      fov: 64,
      rect: [0.7, 0.67, 0.3, 0.33],
    },
  ],
  fills: {
    ...decor,
    base: {
      name: "须弥石座、白石栏板",
      preview: "slate",
      apply({ local, params: { x0, x1, z0, z1, top, entry }, random }) {
        const [x, y, z] = local.map(Math.floor)
        const edge = Math.min(x - x0, x1 - x, z - z0, z1 - z)
        const t = x === x0 || x === x1 ? z : x
        if (y > top) {
          if (edge || (z === z1 && Math.abs(x - entry) <= 10)) return
          if (t % 6 === 0) return y === top + 3 ? "step" : "limestone"
          if (y <= top + 2) return y === top + 1 ? "rail" : "step"
          return
        }
        if (y === top)
          return edge < 2
            ? "limestone"
            : edge === 2
              ? "graphite"
              : x % 11 === 0 || z % 11 === 0
                ? "marble"
                : "silver"
        if (y === top - 1 || y === 2) return "limestone"
        if (y === top - 2 || y === 3) return "graphite"
        if (t % 9 === 0 && !edge) return "granite"
        return random() < 0.18 ? "rock" : "slate"
      },
    },
    stairs: {
      name: "螭陛",
      preview: "limestone",
      apply({ local: [u, v, w], params: { top } }) {
        const x = Math.abs(Math.floor(u)),
          h = top - 1 - Math.floor(w),
          y = Math.floor(v)
        if (x >= 9) return y <= h + 2 ? "limestone" : undefined
        if (y > h) return
        if (y === h) return x === 7 || x === 8 ? "slate" : x === 5 ? "limestone" : "marble"
        return "slate"
      },
    },
    avenue: {
      name: "青石御路",
      preview: "marble",
      apply({ road, random }) {
        const a = Math.abs(road?.offset ?? 0)
        if (a > 7) return "limestone"
        if (a > 6) return "graphite"
        if (a < 0.6) return "tile"
        return random() < 0.2 ? "silver" : "marble"
      },
    },
    arch: {
      name: "三曲石桥",
      preview: "marble",
      apply({ local }) {
        const [x, y, z] = local.map(Math.floor)
        const a = Math.abs(z),
          edge = Math.abs(x)
        const top = Math.max(0, 6 - Math.floor(a / 4))
        if (y === top) return edge >= 6 ? "limestone" : Math.abs(x) === 4 ? "silver" : "marble"
        if (y > top) {
          if (edge > 5 && a % 4 === 0 && y <= top + 3) return y === top + 3 ? "step" : "limestone"
          return edge > 5 && y === top + 1 ? "rail" : undefined
        }
        if (a < 18 && y < Math.round(4 - 9 * (a / 18) ** 2)) return
        return edge === 6 && y === top - 1 ? "graphite" : "slate"
      },
    },
    lights: {
      name: "宫灯",
      preview: "lantern",
      apply({ local }) {
        const [x, y, z] = local.map(Math.floor),
          corner = x && z
        if (y === 0) return "slate"
        if (y <= 4) return !x && !z ? "ebony" : undefined
        if (y === 5 || y === 9) return "brass"
        return corner ? "clay" : "lantern"
      },
    },
    flower: {
      name: "水上芙蕖",
      preview: "blossom",
      apply({ local: [x, y, z], random }) {
        const r = Math.hypot(x, z),
          a = Math.atan2(z, x)
        if (y < 1) return r < 6 && Math.cos(a) < 0.94 ? (random() > 0.3 ? "moss" : "leaf") : undefined
        if (r < 1 && y < 3) return "gold"
        if (r < 2.8 + Math.cos(a * 5 + y) && y < 4 - r * 0.35) return y > 2 ? "blush" : "blossom"
      },
    },
  },
  build({ params: p, place, seedFor, random }) {
    const mirror = p.mirror < 0 ? +(random("mirror") > 0.5) : +!!p.mirror
    const gap = p.gap < 0 ? Math.floor(random("space") * 4) * 4 : Math.max(0, Math.min(12, Math.round(p.gap)))
    const peak = p.peak || 3 + Number(random("peak") < 0.7)
    const main = { gap, peak, mirror, tone: +(random("gold") > 0.72) },
      east = { form: 1, gap, peak: Math.max(3, peak - 1), mirror, tone: random("aspect") < 0.5 ? 0 : 2 }
    const group = ensemblePlan(seedFor("crown"), main),
      twins = ensemblePlan(seedFor("twins"), east)
    const turn = mirror ? -1 : 1
    const gateBays = p.gateBays || 5 + 2 * Math.floor(random("gates") * 3),
      g = ensemblePlan(seedFor("gate"), { form: 2, bays: gateBays })
    const ridge = (points: Point2[], height: number) =>
      mountain(
        points.map(([x, z]) => [x * turn, z]),
        { height, y: 1 },
      )
    const land = terrain(
      "island",
      [
        plain(
          [
            [-223, -65],
            [-221, -143],
            [-166, -203],
            [-53, -222],
            [92, -214],
            [162, -199],
            [215, -116],
            [220, -5],
            [207, 77],
            [223, 139],
            [184, 190],
            [65, 203],
            [-37, 199],
            [-170, 190],
            [-215, 155],
            [-227, 65],
            [-210, 8],
          ],
          { y: 1 },
        ),
        ridge(
          [
            [-204, -131],
            [-151, -196],
            [-11, -221],
            [119, -196],
            [64, -180],
            [-110, -176],
            [-161, -125],
          ],
          31,
        ),
        ridge(
          [
            [-202, -121],
            [-167, -188],
            [-86, -206],
            [-108, -142],
            [-148, -122],
          ],
          31,
        ),
        ridge(
          [
            [156, -166],
            [213, -107],
            [216, -13],
            [183, -21],
            [160, -67],
          ],
          30,
        ),
        river(
          [
            [-240, 115],
            [-156, 119],
            [-76, 111],
            [0, 118],
            [63, 119],
            [136, 112],
            [239, 134],
          ],
          { width: 34, y: -2, depth: 3 },
        ),
        lake(
          [
            [-219, 105],
            [-184, 90],
            [-146, 106],
            [-142, 145],
            [-201, 160],
          ],
          { y: -2, depth: 3 },
        ),
        lake(
          [
            [115, 111],
            [167, 92],
            [212, 103],
            [225, 141],
            [186, 164],
            [127, 141],
          ],
          { y: -2, depth: 3 },
        ),
      ],
      { base: -6 },
    )
    const nodes: Node[] = [land],
      field = terrainField(land)
    const plant = (id: string, x: number, z: number, h: number, bloom: boolean, y?: number) => {
      const c = field.column(x + 0.5, z + 0.5)
      if (!c || c.water != null) return
      nodes.push(
        place(id, tree, {
          seed: seedFor(id),
          params: { height: h, width: Math.round(h * 0.85), blossom: bloom ? p.spring : 0 },
          transform: face(x, y ?? Math.round(c.ground), z),
        }),
      )
    }
    function path(id: string, points: Point2[], width = 9) {
      nodes.push(
        road(
          id,
          points.map(([x, z]) => [x + 0.5, 1, z + 0.5]),
          { width, fill: "avenue" },
        ),
      )
    }
    path(
      "procession",
      [
        [0, -14],
        [0, 96],
      ],
      17,
    )
    path(
      "harbor",
      [
        [0, 142],
        [0, 192],
      ],
      17,
    )
    path(
      "market-street",
      [
        [-174, 72],
        [-136, 69],
        [-64, 61],
        [0, 46],
        [60, 54],
        [112, 65],
        [175, 72],
      ],
      8,
    )
    path(
      "stone-quay",
      [
        [-152, 81],
        [-62, 82],
        [0, 88],
        [98, 81],
        [167, 79],
      ],
      7,
    )
    path(
      "canal-street",
      [
        [-136, 150],
        [-80, 143],
        [0, 148],
        [118, 144],
      ],
      7,
    )
    path(
      "shops",
      [
        [-130, 184],
        [0, 188],
        [143, 183],
      ],
      8,
    )
    function terrace(id: string, x0: number, x1: number, z0: number, z1: number, top: number, entry: number) {
      nodes.push({
        id: id + "-base",
        kind: "box",
        fill: "base",
        params: { x0, x1, z0, z1, top, entry },
        size: [x1 - x0 + 1, top + 4, z1 - z0 + 1],
        center: [(x0 + x1 + 1) / 2, (top + 4) / 2, (z0 + z1 + 1) / 2],
      })
      nodes.push({
        id: id + "-steps",
        kind: "box",
        fill: "stairs",
        params: { top },
        size: [21, top + 3, top],
        center: [0.5, (top + 3) / 2, top / 2],
        transform: face(entry, 0, z1 + 1),
      })
    }
    const x0 = group.west - 12,
      x1 = group.east + 12,
      back = group.north - 47
    terrace("main", x0, x1, back, 0, 17, 0)
    nodes.push(
      place("crown", ensemble, { seed: seedFor("crown"), params: main, transform: face(0, 17, -43) }),
    )
    const side = turn * 114
    const south = twins.halls[1].x + side
    terrace("pagoda", side - 38, side + 38, twins.north - 97, twins.south - 88, 9, south)
    nodes.push(
      place("twins", ensemble, { seed: seedFor("twins"), params: east, transform: face(side, 9, -92) }),
    )
    const flank = group.halls[1].x
    for (const [i, x, z, y] of [
      [0, flank + 17 * turn, back + 55, 17],
      [1, flank - 26 * turn, -75, 17],
      [2, turn * 32, -88, 17],
      [3, side + 30 * turn, -98, 9],
      [4, side - 28 * turn, -68, 9],
    ]) {
      plant("court-tree-" + i, x, z, 24 + i * 2, i % 2 === 0, y + 1)
    }
    nodes.push(
      place("gate", ensemble, {
        seed: seedFor("gate"),
        params: { form: 2, bays: gateBays },
        transform: face(0, 0, 65),
      }),
    )
    for (const s of [-1, 1]) {
      const end = 172,
        start = g.east - 5
      const length = 2 * Math.floor((end - start) / 2) + 1
      nodes.push(
        place("wall-" + s, walk, {
          params: { kind: 2, gate: 1, length },
          transform: face(s * (start + Math.floor(length / 2)), 0, 67),
        }),
      )
      nodes.push(
        place("return-" + s, walk, {
          params: { kind: 2, gate: 1, length: 97 },
          transform: face(s * end, 0, 19, 90),
        }),
      )
      nodes.push({
        id: "tower-lip-" + s,
        kind: "box",
        fill: "base",
        params: { x0: s * end - 20, x1: s * end + 20, z0: 45, z1: 89, top: 16, entry: 999 },
        center: [s * end + 0.5, 10, 67.5],
        size: [41, 20, 45],
      })
      nodes.push(
        place("watch-" + s, palace, {
          seed: seedFor("watch-" + s),
          params: { bays: 3, floors: 1, style: s > 0 ? 0 : 2 },
          transform: face(s * end, 16, 67),
        }),
      )
    }
    // 院子的地块由平台、城墙和仪道夹出来。与主楼同时镜像，保留东侧双塔脚下的开敞地。
    // 保持靠外城墙的一边不动，内侧随门楼翼角后退。
    const retreat = (edge: number) => Math.max(0, Math.ceil((g.east + 5 - edge) / 2))
    const left = retreat(52),
      right = retreat(58)
    const yards = [
      ["library", -154, -71, 83, 97, 0, 2],
      ["kiln", -103 - left, 27, 103 - 2 * left, 61, 1, 3],
      ["east-bazaar", 106 + right, 27, 97 - 2 * right, 61, 1, 2],
    ] as const
    for (const [id, x, z, width, depth, market, peak] of yards) {
      nodes.push(
        place(id, court, {
          seed: seedFor(id),
          params: { width, depth, market, peak, spring: p.spring },
          transform: face(x * turn, 0, z),
        }),
      )
    }
    for (const s of [-1, 1]) {
      const west = s < 0
      const trade = 3 + (seedFor("quay/count/" + s) % 2)
      const spacing = Math.floor(130 / trade)
      for (let i = 0; i < trade; i++) {
        const id = "quay-" + s + "-" + i
        const w = 2 * Math.floor(spacing / 2) - 5 + 2 * (seedFor(id + "/w") % 3)
        const z = 163 + Math.round(random(id + "/z") * 5)
        nodes.push(
          place(id, house, {
            seed: seedFor(id),
            params: {
              width: w,
              depth: 23 + 2 * (i % 3),
              floors: 1 + (seedFor(id + "/peak") % (i === 2 ? 3 : 2)),
              kind: i === 2 ? 2 : 1,
            },
            transform: face(s * (Math.floor(spacing / 2) + 17 + spacing * i), 0, z),
          }),
        )
      }
      for (const [i, x, z] of [
        [1, Math.max(48, g.east + 7), west && g.east > 51 ? 91 : 94],
        [2, 114, west ? 94 : 86],
        [3, 140, 151],
        [4, 184, 43],
        [5, 39, 19],
        [6, 66, 155],
        [7, 66, -5],
        [8, 156, -15],
      ]) {
        plant("lane-" + s + "-" + i, s * x, z, 17 + Math.round(random(s * 100 + i) * 17), i % 3 !== 1)
      }
    }
    for (const [i, x, z] of [
      [0, 0, 118],
      [1, -106, 115],
      [2, 101, 115],
    ]) {
      nodes.push({
        kind: "box",
        id: "bridge-" + i,
        fill: "arch",
        center: [0.5, 2, 0.5],
        size: [13, 16, 57],
        transform: face(x, 0, z),
      })
    }
    for (const [i, x, z] of [
      [0, -148, 119],
      [1, -42, 115],
      [2, 65, 120],
      [3, 156, 112],
      [4, 191, 132],
    ]) {
      nodes.push(
        place("sampan-" + i, boat, {
          seed: seedFor("ship-" + i),
          transform: face(x, -2, z, i % 2 ? 180 : 0),
        }),
      )
    }
    for (const [i, x, z] of [
      [0, -62, 106],
      [1, -76, 118],
      [2, 23, 111],
      [3, -186, 125],
      [4, 165, 133],
      [5, 177, 126],
      [6, 135, 109],
      [7, 34, 123],
    ]) {
      nodes.push({
        id: "lily-" + i,
        kind: "box",
        fill: "flower",
        center: [0, 2, 0],
        size: [12, 4, 12],
        transform: face(x, -2, z),
      })
    }
    // 两侧小门有各自的石板支路。门洞和御道之间以灯柱标出仪仗范围。
    for (const s of [-1, 1]) {
      const sideGate = Math.floor(g.east * 0.56) * s
      path(
        "side-path-" + s,
        [
          [s * 8, 29],
          [sideGate, 43],
          [sideGate, 84],
          [s * 6, 89],
        ],
        6,
      )
    }
    for (const s of [-1, 1])
      for (const [i, z] of [
        24,
        Math.min(39, 62 - g.south),
        Math.max(91, 68 + g.south),
        149,
        168,
        182,
      ].entries()) {
        nodes.push({
          id: "lamp-" + s + "-" + i,
          kind: "box",
          fill: "lights",
          center: [0.5, 5, 0.5],
          size: [3, 10, 3],
          transform: face(s * 10, 1, z),
        })
      }
    // 西山塔与水榭。两岸用小尺度的檐和幡，衬出城楼的尺度。
    const summit = -140 * turn
    nodes.push({
      id: "peak-base",
      kind: "box",
      fill: "foot",
      center: [0.5, -18, 0.5],
      size: [43, 40, 43],
      transform: face(summit, 33, -150),
    })
    nodes.push(
      place("spire", pagoda, {
        seed: seedFor("spire"),
        params: { floors: 5, tone: 0 },
        transform: face(summit, 33, -150),
      }),
    )
    for (const s of [-1, 1]) {
      const x = s * 175
      nodes.push({
        id: "stage-" + s,
        kind: "box",
        fill: "bank",
        center: [0.5, -2, 0.5],
        size: [25, 8, 25],
        transform: face(x, 1, 122),
      })
      nodes.push(
        place("water-" + s, hall, {
          params: { bays: 1, rows: 1, open: 1, centerBay: 9 },
          transform: face(x, 1, 122),
        }),
      )
      nodes.push({ id: "planks-" + s, kind: "box", fill: "oak", size: [7, 2, 24], center: [x + 0.5, 1, 99] })
      for (const [i, at] of [
        [0, 10],
        [1, g.east - 9],
        [2, 164],
        [3, 180],
      ]) {
        const depth = i > 1 ? 89 : 65 + g.south - 4
        nodes.push({
          id: "banner-" + s + "-" + i,
          kind: "box",
          fill: "flags",
          size: [7, 14, 3],
          center: [0.5, 7, 1.5],
          transform: face(s * at, i > 1 ? 3 : 4, depth),
        })
      }
      for (const x of [52, 114]) {
        nodes.push({
          id: "lanterns-" + s + "-" + x,
          kind: "box",
          fill: "string",
          size: [49, 12, 3],
          center: [0.5, 6, 0.5],
          params: { w: 24 },
          transform: face(x * s, 1, 186),
        })
      }
      for (const [i, x, z, h] of [
        [0, 16, 159, 20],
        [1, 85, 146, 20],
        [2, 147, 170, 25],
        [3, 144, 82, 20],
        [4, 89, 89, 19],
        [5, Math.max(52, g.east + 11), 84, 27],
        [6, 24, 95, 15],
        [7, 158, -52, 23],
        [8, 64, -48, 26],
        [9, 57, -107, 22],
      ]) {
        plant("silk-" + s + "-" + i, x * s, z, h, i % 2 === 0 || i === 5)
      }
      for (const z of [-26, -116])
        nodes.push({
          id: "balcony-" + s + "-" + z,
          kind: "box",
          fill: "stairGarden",
          size: [18, 2, 18],
          center: [0, 1, 0],
          transform: face(side + 24 * s, 9, z),
        })
    }
    for (const z of [-60, -89, -115, -147])
      plant("gorge-" + z, 54 * turn, z, 22 + Math.round(8 * random(z)), random(z + 2) < 0.5)
    for (const [i, x, z] of [
      [0, -163, -132],
      [1, -135, -128],
      [2, -121, -129],
      [3, -170, -160],
      [4, -119, -160],
      [5, -125, -179],
    ]) {
      plant("peak-tree-" + i, x * turn, z, 24 + 3 * (i % 3), i % 3 === 0)
    }
    for (let i = 0; i < 275; i++) {
      const id = "grove-" + i
      const x = Math.floor(random(id + "x") * 438) - 219,
        z = Math.floor(random(id + "z") * 290) - 218
      if (z >= -170 && Math.abs(x) < 196 && !(x * turn < -120 && z < -132)) continue
      if (Math.abs(x) < 160 && z >= -181 && x * turn >= -106) continue
      if (Math.abs(x - summit) < 21 && Math.abs(z + 150) < 21) continue
      plant(id, x, z, 18 + Math.floor(random(id + "h") * 26), random(id + "b") < 0.26)
    }
    return nodes
  },
})
