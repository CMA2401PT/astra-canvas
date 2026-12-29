import {
  defineBuilding,
  lake,
  mountain,
  plain,
  river,
  road,
  terrain,
  terrainField,
  type Node,
  type Point2,
} from "astra-canvas"
import bridge, { bridgePlan } from "@/shared/parts/chinese/jade-bridge"
import hall, { hallPlan } from "@/shared/architecture/chinese/jade-hall"
import tree from "@/shared/nature/trees/cloud-tree"

// 桥决定水面宽度和两座山门间的距离。以下一切位置相对桥头或各自院落的中轴表示。
export default defineBuilding({
  name: "两岸书院",
  environment: "ink",
  seed: 314,
  params: { bridgeBays: 7, towerFloors: 3, spring: 1 },
  catalog: { hall, bridge, tree },
  cameras: [
    {
      id: "river",
      name: "过溪",
      eye: [102, 192, 320],
      target: [0, 30, -7],
      ortho: 195,
      fitAspect: 1.38,
      fov: 35,
      avoidPanels: true,
      rect: [0, 0, 1, 1],
    },
  ],
  fills: {
    lily: {
      name: "旋瓣睡莲",
      preview: "blossom",
      apply({ local: [x, y, z], params: { radius, phase }, random }) {
        const t = Math.atan2(z, x) + phase,
          r = Math.hypot(x, z) / radius
        if (y < 1) {
          if (r > 1 || (Math.cos(t) > 0.89 && r > 0.4)) return
          return random() < 0.25 ? "leaf" : "moss"
        }
        if (r < 0.19 && y < 3) return "gold"
        const edge = 0.48 + 0.18 * Math.cos(5 * t + y * 0.76)
        if (y < radius * 0.65 && r <= edge && (y < 2 || r > 0.21)) return y > radius * 0.36 ? "blush" : "blossom"
      },
    },
    parapet: {
      name: "石栏与柱帽",
      preview: "limestone",
      apply({ local: [x, y, z], params: { w, d } }) {
        x = Math.abs(Math.floor(x))
        z = Math.floor(z)
        if (z === d && x <= 7) return
        if (x < w && Math.abs(z) < d) return
        const post = (x === w ? Math.abs(z) : x) % 5 === 0 || (x === w && Math.abs(z) === d)
        if (post) return y < 2 ? "marble" : "limestone"
        if (y < 2) return y < 1 ? "baluster" : "ebony"
      },
    },
    paving: {
      name: "沿溪石路",
      preview: "marble",
      apply({ road, random }) {
        if (Math.abs(road?.offset ?? 0) > 3) return "rock"
        return random() < 0.76 ? "marble" : "silver"
      },
    },
    masonry: {
      name: "台基与垂带",
      preview: "slate",
      apply({ local, uvw, params: { width, depth, top }, random }) {
        const e = Math.min(Math.min(uvw[0], 1 - uvw[0]) * width, Math.min(uvw[2], 1 - uvw[2]) * depth)
        if (e <= 1 && local[1] > top - 2) return "limestone"
        if (local[1] > top - 1) return random() < 0.7 ? "marble" : "silver"
        if (e <= 1 && local[1] > top - 3) return "ebony"
        return random() < 0.17 ? "rock" : "slate"
      },
    },
    steps: {
      name: "石阶与两侧扶手",
      preview: "marble",
      apply({ local, params: { height } }) {
        const t = height - 1 - Math.floor(local[2] / 2),
          y = Math.floor(local[1])
        const side = Math.abs(Math.floor(local[0])) > 5
        if (side && y === t + 1) return "limestone"
        if (y > t) return
        return side ? "slate" : y === t ? "marble" : "rock"
      },
    },
    lantern: {
      name: "小石灯笼",
      preview: "light",
      apply({ local: [x, y, z] }) {
        const middle = Math.floor(x) === 0 && Math.floor(z) === 0
        if (y < 1 || Math.floor(y) === 4) return "slate"
        if (y < 3 || y > 5) return middle ? "silver" : undefined
        return middle ? "light" : Math.floor(x) && Math.floor(z) ? "baluster" : undefined
      },
    },
  },
  build({ params, place, random, seedFor }) {
    const { landing, riverWidth, half } = bridgePlan(params.bridgeBays)
    const bank = landing + 22,
      west = -bank,
      east = bank
    const edge = bank + 55
    const ground = terrain(
      "land",
      [
        plain([
          [-edge, -68],
          [west - 32, -100],
          [-15, -97],
          [37, -105],
          [east + 35, -91],
          [edge, -57],
          [edge, 37],
          [east + 36, 72],
          [east, 85],
          [16, 79],
          [-36, 88],
          [west - 26, 78],
          [-edge, 48],
        ]),
        mountain(
          [
            [-edge, -68],
            [west - 32, -100],
            [-21, -96],
            [west + 30, -36],
            [west, -29],
            [west - 23, -12],
            [west - 48, 4],
          ],
          { height: 16 },
        ),
        mountain(
          [
            [west - 41, -79],
            [west - 32, -100],
            [-21, -96],
            [west + 28, -74],
            [west - 32, -71],
          ],
          { height: 23 },
        ),
        mountain(
          [
            [east - 26, -96],
            [east + 35, -91],
            [edge, -57],
            [edge - 5, -18],
            [east + 24, -25],
            [east - 25, -66],
          ],
          { height: 9 },
        ),
        mountain(
          [
            [-edge, 7],
            [west - 35, -16],
            [west - 35, 49],
            [west - 48, 55],
          ],
          { height: 11 },
        ),
        mountain(
          [
            [edge - 9, -20],
            [edge, 37],
            [east + 34, 68],
            [east + 34, 14],
          ],
          { height: 12 },
        ),
        river(
          [
            [-8, -118],
            [8, -77],
            [-2, -35],
            [0, 21],
            [3, 50],
            [-9, 100],
          ],
          { width: riverWidth, y: -3, depth: 4 },
        ),
        lake(
          [
            [-half - 6, 42],
            [-half + 6, 31],
            [half - 11, 37],
            [half + 12, 57],
            [half + 6, 71],
            [4, 78],
            [-half - 8, 72],
          ],
          { y: -3, depth: 4 },
        ),
      ],
      { base: -8 },
    )
    const field = terrainField(ground)
    const parts: Node[] = [ground]
    for (const [i, [x, z, radius]] of [
      [-half + 12, 51, 7],
      [half - 9, 60, 6],
      [5, 71, 4],
      [-9, 64, 3],
      [half - 11, -5, 5],
      [-half + 12, -41, 6],
      [9, -54, 4],
      [3, -61, 3],
    ].entries()) {
      parts.push({
        id: "lily-" + i,
        kind: "box",
        fill: "lily",
        center: [0, 2.5, 0],
        size: [2 * radius, 5, 2 * radius],
        params: { radius, phase: random(-237 + i) * 6 },
        transform: { translate: [x, -3, z] },
      })
    }
    function path(id: string, points: Point2[], width = 8) {
      parts.push(
        road(
          id,
          points.map(([x, z]) => [x, 0, z]),
          { fill: "paving", width },
        ),
      )
    }
    function lantern(id: string, x: number, y: number, z: number) {
      parts.push({
        id,
        kind: "box",
        center: [0.5, 3, 0.5],
        size: [3, 6, 3],
        fill: "lantern",
        transform: { translate: [x, y, z] },
      })
    }
    // 每座楼只指定开间、进深和层数，石台、阶高、灯柱由柱网外包尺寸推算。
    function court(id: string, x: number, z: number, top: number, design: Parameters<typeof hallPlan>[0]) {
      const [{ width, depth }] = hallPlan(design)
      const front = z + (depth + 7) / 2
      if (top) {
        const w = width + 6,
          d = depth + 6
        parts.push(
          {
            id: id + "-base",
            kind: "box",
            center: [x + 0.5, top / 2, z + 0.5],
            size: [w, top, d],
            fill: "masonry",
            params: { width: w, depth: d, top },
          },
          {
            id: id + "-rail",
            kind: "box",
            center: [0.5, 1.5, 0.5],
            size: [w, 3, d],
            fill: "parapet",
            params: { w: (w - 1) / 2, d: (d - 1) / 2 },
            transform: { translate: [x, top, z] },
          },
          {
            id: id + "-stairs",
            kind: "box",
            center: [0.5, (top + 1) / 2, top],
            size: [15, top + 1, 2 * top],
            fill: "steps",
            params: { height: top },
            transform: { translate: [x, 0, front] },
          },
        )
        for (const dir of [-1, 1]) {
          lantern(id + "-beacon-" + dir, x + dir * 10, top, front - 3)
          lantern(id + "-foot-" + dir, x + dir * 10, 0, front + 2 * top)
        }
      }
      parts.push(place(id, hall, { params: design, transform: { translate: [x, top, z] } }))
    }

    path("west-landing", [
      [west - 24, 22],
      [west, 22],
      [-landing, 22],
    ])
    path("east-landing", [
      [landing, 22],
      [east, 22],
      [east + 27, 25],
    ])
    path("west-road", [
      [west, 79],
      [west, 46],
      [west, 22],
      [west, 4],
    ])
    path("east-road", [
      [east - 13, 74],
      [east - 12, 56],
      [east, 22],
      [east + 3, 4],
      [east + 10, -19],
    ])
    path(
      "pond-path",
      [
        [east - 13, 51],
        [east + 3, 56],
        [east + 18, 51],
        [east + 30, 34],
      ],
      5,
    )
    path(
      "west-bank",
      [
        [west, 26],
        [west + 16, 33],
        [west + 18, 59],
        [west, 72],
      ],
      5,
    )
    parts.push(
      place("crossing", bridge, { params: { bays: params.bridgeBays }, transform: { translate: [0, 0, 22] } }),
    )

    court("library", west, -43, 16, { bays: 5, rows: 3, floors: 2 })
    court("pagoda", east + 10, -58, 9, { bays: 3, rows: 3, floors: params.towerFloors })
    court("west-gate", west, 51, 0, { bays: 3, rows: 1, gate: 1, spacing: 5, centerBay: 9 })
    court("tea", east + 20, 42, 0, { bays: 1, rows: 1 })
    court("reading-room", east - 9, 1, 0, { bays: 3, rows: 1, spacing: 5, centerBay: 9 })
    court("water-stage", east - 8, 67, 0, { bays: 3, rows: 1, open: 1 })
    parts.push(
      place("west-gallery", hall, {
        params: { bays: 5, rows: 1, open: 1 },
        transform: { translate: [west - 24, 0, 7], rotate: 90 },
      }),
    )

    // 树根逐一落到实测地面。远景按山坡密植，院内让出主通道和台阶。
    function plant(id: string, x: number, z: number, h: number, bloom = true) {
      const c = field.column(x + 0.5, z + 0.5)
      if (!c || c.water !== undefined) return
      const width = Math.max(9, Math.round(h * 0.87))
      parts.push(
        place(id, tree, {
          params: { height: h, width, blossom: bloom ? params.spring : 0 },
          seed: seedFor(id),
          transform: { translate: [x, Math.round(c.ground), z] },
        }),
      )
    }
    for (const s of [-1, 1]) {
      const x = bank * s
      for (let i = 0; i < 12; i++) {
        const u = x + ((i % 6) - 2) * 13,
          v = -88 + Math.floor(i / 6) * 9
        if (s < 0 || v < -85)
          plant("ridge-" + s + "-" + i, u, v, 14 + Math.floor(random(i + s) * 13), random(i + 32 * s) < 0.42)
      }
      for (let i = 0; i < 12; i++) {
        plant(
          "edge-" + s + "-" + i,
          s * (bank + 40 + Math.round(5 * random(i))),
          -65 + 11 * i,
          14 + Math.floor(random(i * 3) * 11),
          i % 3 === 0,
        )
      }
      for (const dz of [-1, 1]) lantern("entry-" + s + "-" + dz, s * (landing + 2), 0, 22 + dz * 8)
    }
    for (const [i, [x, z, h, green]] of [
      [west - 16, -10, 22],
      [west + 17, -10, 24],
      [west + 25, 8, 17, 1],
      [west + 13, 7, 16],
      [west - 20, 35, 18],
      [west + 25, 41, 21],
      [west - 26, 53, 22, 1],
      [west + 23, 66, 17],
      [west - 14, 72, 14],
      [east - 22, -36, 22, 1],
      [east - 17, -27, 19],
      [east - 8, -20, 21],
      [east + 27, -16, 23],
      [east + 18, 1, 18, 1],
      [east + 27, 14, 17],
      [east - 15, 15, 14],
      [east - 23, 34, 20],
      [east - 5, 37, 17, 1],
      [east + 6, 48, 15],
      [east + 27, 60, 21],
      [east + 16, 69, 13],
    ].entries())
      plant("court-tree-" + i, x, z, h, !green)
    return parts
  },
})
