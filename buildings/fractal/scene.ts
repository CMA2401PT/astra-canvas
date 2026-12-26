import { defineBuilding, loft, patch, type Building, type Node, type Point } from "astra-canvas"

const shrink = 0.52
const gates = [0, 120, 240]
const radians = (degrees: number) => (degrees * Math.PI) / 180
function around(degrees: number, h: number, r: number): Point {
  return [r * Math.sin(radians(degrees)), h, r * Math.cos(radians(degrees))]
}

// 四张曲面拼成一层飞檐。上层的灯室坐在下层檐心，金铃悬在四角。
function roof(nodes: Node[], floor: number, h: number, r: number, detailed: boolean) {
  const id = "roof" + floor
  const top = h + 0.54 * r
  const tile = patch(
    [
      [
        [0, top, 0],
        [0, top, 0],
        [0, top, 0],
      ],
      [
        [-0.28 * r, h + 2, 0.28 * r],
        [0, h + 0.14 * r, 0.28 * r],
        [0.28 * r, h + 2, 0.28 * r],
      ],
      [
        [-0.8 * r, h, 0.8 * r],
        [0, h - 1, 0.8 * r],
        [0.8 * r, h, 0.8 * r],
      ],
      [
        [-r, h + 0.18 * r, r],
        [0, h - 0.21 * r, r],
        [r, h + 0.18 * r, r],
      ],
    ],
    { steps: [6, 5] },
  )
  const rim = tile.points.filter((_, i) => i % 6 === 5)
  const ridge = tile.points.slice(0, 6)
  for (let side = 0; side < 4; side++) {
    const transform = { rotate: 90 * side }
    const key = id + "-" + side
    nodes.push({ id: key, ...tile, transform, fill: "tiles" })
    if (!detailed) continue
    const [x, y, z] = rim[0]
    nodes.push(
      { id: key + "-rim", kind: "line", points: rim, radius: 0, fill: "trim", transform },
      { id: key + "-ridge", kind: "line", points: ridge, radius: 0, fill: "turquoise", transform },
      {
        id: key + "-bell",
        kind: "line",
        points: [
          [x, y, z],
          [x, y - 2, z],
        ],
        radius: 0,
        fill: "trim",
        transform,
      },
    )
  }
}

function pavilion(nodes: Node[], depth: number) {
  const stories = depth === 0 ? 1 : depth === 1 ? 2 : 3
  nodes.push(
    {
      id: "terrace",
      kind: "cylinder",
      center: [0, 1, 0],
      radius: 16,
      height: 2,
      fill: "cloud",
      sampling: "touch",
    },
    {
      id: "stairs",
      kind: "cylinder",
      center: [0, 2, 0],
      radius: 14,
      height: 2,
      fill: "masonry",
      sampling: "touch",
    },
  )
  for (let i = 0; i < stories; i++) {
    const y = 3 + 9 * i,
      r = 8 - 1.6 * i
    nodes.push({
      id: "hall" + i,
      kind: "box",
      center: [0, y + 3.85, 0],
      size: [2 * r, 7.7, 2 * r],
      fill: "screens",
      params: { base: y },
    })
    if (depth > 0) {
      for (const x of [-r, r])
        for (const z of [-r, r]) {
          nodes.push({
            id: "pillar" + i + "-" + x + "-" + z,
            kind: "cylinder",
            center: [x, y + 4, z],
            radius: 1.25,
            height: 8,
            fill: "lacquer",
            sampling: "touch",
          })
        }
      nodes.push(
        {
          id: "balcony" + i,
          kind: "box",
          center: [0, y + 0.5, 0],
          size: [2 * r + 4, 1, 2 * r + 4],
          fill: "lacquer",
          sampling: "touch",
        },
        {
          id: "beam" + i,
          kind: "box",
          center: [0, y + 7, 0],
          size: [2 * r + 4, 2, 2 * r + 4],
          fill: "lacquer",
          sampling: "touch",
        },
      )
    }
    roof(nodes, i, y + 8, r + 4, depth > 0)
  }
  const top = 3 + stories * 9
  nodes.push(
    {
      id: "finial",
      kind: "cylinder",
      center: [0, top + 6, 0],
      radius: 1.3,
      topRadius: 0.2,
      height: 10,
      fill: "trim",
      sampling: "touch",
    },
    { id: "pearl", kind: "point", center: [0, top + 7, 0], radius: 1.8, fill: "lantern", sampling: "touch" },
  )
}

// 吊桥由较大的岛负责。局部 Z 轴对准下一座岛，桥面跟随子岛高度。
function bridge(nodes: Node[], turn: number, reach: number, drop: number) {
  const a = 19,
    b = reach - 19 * shrink
  const transform = { rotate: turn }
  const rows = [0, 0.22, 0.5, 0.78, 1].map((t) => {
    const z = a + (b - a) * t
    const y = 1 - drop * t - 2.2 * Math.sin(t * Math.PI)
    return [
      [-2.4, y, z],
      [2.4, y, z],
    ] as const
  })
  const deck = patch(rows, { steps: [1, 8] })
  nodes.push({ id: "bridge" + turn, ...deck, transform, fill: "cypress" })
  for (const side of [0, 1]) {
    const points = deck.points.slice(side * 9, side * 9 + 9).map(([x, y, z]): Point => [x, y + 1, z])
    nodes.push({ id: "rail" + turn + "-" + side, kind: "line", points, transform, fill: "lacquer" })
  }
}

const sanctuary: Building = defineBuilding({
  name: "云上丹阙",
  namespace: "sky",
  environment: "coast",
  seed: 413,
  params: { depth: 2, reach: 60, drop: -3 },
  palette: {
    ink: { name: "墨青岩", color: "#30304d", texture: 0.35, pattern: "grain" },
    cliff: { name: "黛石", color: "#51516e", texture: 0.32, pattern: "grain" },
    stone: { name: "苍岩", color: "#858399", texture: 0.27, pattern: "grain" },
    meadow: { name: "苔毯", color: "#91b954", texture: 0.48, pattern: "leaf" },
    fern: { name: "蕨绿", color: "#417753", texture: 0.37, pattern: "leaf" },
    mist: { name: "飞沫", color: "#d1fbff", glow: 0.17 },
    blue: { name: "天河", color: "#3fc5dd", pattern: "water", texture: 0.14 },
    lake: { name: "深碧瓦", color: "#105064", texture: 0.21, pattern: "tile" },
    turquoise: { name: "孔雀釉", color: "#43c7b1", texture: 0.23, pattern: "tile" },
    lacquer: { name: "朱漆", color: "#cf3f31", texture: 0.16, pattern: "plank" },
    cypress: { name: "檀木", color: "#7a3832", texture: 0.26, pattern: "plank" },
    lantern: { name: "暖灯", color: "#ffe698", glow: 0.47 },
    trim: { name: "赤金", color: "#ffba47", texture: 0.14, pattern: "metal" },
    cloud: { name: "云白石", color: "#fff3df", texture: 0.22, pattern: "brick" },
    masonry: { name: "月灰砖", color: "#adadba", texture: 0.22, pattern: "brick" },
    cherry: { name: "落樱", color: "#f37994", texture: 0.32, pattern: "leaf" },
    blossom: { name: "浅樱", color: "#ffb5b0", texture: 0.27, pattern: "leaf" },
  },
  fills: {
    spring: {
      name: "流泉",
      preview: "blue",
      apply({ random }) {
        return random() > 0.78 ? "mist" : "blue"
      },
    },
    strata: {
      name: "烟岚山石",
      preview: "cliff",
      apply({ local: [x, y, z], random }) {
        if (y > -0.8) return random() < 0.58 ? "meadow" : "fern"
        const vein = Math.sin(x * 0.47 + z * 0.14) + Math.cos(z * 0.46 - x * 0.32) + y * 0.036 + random() * 0.7
        return vein < -0.42 ? "ink" : vein > 0.76 ? "stone" : "cliff"
      },
    },
    screens: {
      name: "灯笼窗格",
      preview: "lantern",
      apply({ local: [x, y, z], params }) {
        const p = Math.min(Math.abs(x), Math.abs(z))
        if (y - params.base < 2 || y - params.base > 6) return "lacquer"
        return Math.floor(p) % 3 === 2 ? "cypress" : "lantern"
      },
    },
    tiles: {
      name: "山青琉璃",
      preview: "lake",
      apply({ random }) {
        return random() > 0.86 ? "turquoise" : "lake"
      },
    },
    sakura: {
      name: "层樱",
      preview: "cherry",
      apply({ uvw: [, height], random }) {
        return random() + 0.8 * height > 1.07 ? "blossom" : "cherry"
      },
    },
  },
  build({ params: { depth, reach, drop }, random, seedFor, place }) {
    if (!Number.isInteger(depth) || depth < 0 || depth > 3) throw Error("云岛递归深度 depth 取 0 至 3 的整数")
    if (reach < 43) throw Error("云岛间距 reach 至少为 43 格")
    const nodes: Node[] = []
    const contour = Array.from({ length: 18 }, (_, i) => 1 + 0.1 * random(i + "-crag"))
    const rock = loft(
      [
        [-28, 2],
        [-19, 9],
        [-12, 17],
        [-5, 21],
        [-2, 24],
        [1, 24],
      ].map(([y, r]) => ({
        y,
        profile: contour.map((scale, i) => {
          const [x, , z] = around(i * 20, y, r * scale)
          return [x, z] as const
        }),
      })),
    )
    nodes.push({ id: "mountain", ...rock, fill: "strata" })
    pavilion(nodes, depth)
    for (const turn of gates) {
      const angle = turn + 60
      const h = 6 + random(turn + "-height") * 4
      const center = around(angle, h, 20)
      nodes.push(
        {
          id: "trunk" + turn,
          kind: "line",
          points: [around(angle, 0, 19), around(angle + 5, h * 0.47, 19), center],
          radius: 0.68,
          sampling: "touch",
          fill: "cypress",
        },
        { id: "bloom" + turn, kind: "ellipsoid", center, radii: [5, 4, 5], fill: "sakura", sampling: "touch" },
        {
          id: "bud" + turn,
          kind: "ellipsoid",
          center: around(angle - 12, h - 2, 20),
          radii: [4, 3, 4],
          fill: "sakura",
          sampling: "touch",
        },
      )
      if (depth === 0) continue
      // 悬瀑和水珠处在桥外侧的负空间，按每座岛自己的种子错开高度。
      const fall = turn + 30
      const bottom = -23 - 18 * random(turn + "-stream")
      const stream = around(fall, bottom, 24)
      nodes.push(
        {
          id: "water" + turn,
          kind: "line",
          points: [around(fall, 1, 18), around(fall, 1, 23), around(fall, -2, 24), stream],
          radius: 1.1,
          fill: "spring",
          sampling: "touch",
        },
        {
          id: "spray" + turn,
          kind: "point",
          center: around(fall, bottom - 4, 24),
          radius: 0.8,
          fill: "mist",
          sampling: "touch",
        },
      )
      for (const delta of [16, 21, 24, 72, 80, 93]) {
        const a = turn + delta
        nodes.push({
          id: "vine" + a,
          kind: "line",
          points: [around(a, 0, 23), around(a, -3, 24), around(a, -7 - random("leaf" + a) * 9, 24)],
          radius: 0.31,
          sampling: "touch",
          fill: "fern",
        })
      }
      bridge(nodes, turn, reach, drop)
      // 嵌套同一个建筑定义。每代缩至 52%，depth 每次都少一层，直到末端小亭。
      nodes.push(
        place("isle" + turn, sanctuary, {
          seed: seedFor("isle" + turn),
          params: { depth: depth - 1, reach, drop },
          transform: { translate: around(turn, -drop, reach), scale: shrink },
        }),
      )
    }
    return nodes
  },
  cameras: [
    {
      id: "sky",
      name: "浮山",
      eye: [47, 191, 211],
      target: [6, 4, 10],
      ortho: 186,
      fov: 36,
      rect: [0, 0, 0.7, 1],
    },
    {
      id: "plan",
      name: "三重岔",
      eye: [0, 199, 22.001],
      target: [0, 0, 22],
      ortho: 235,
      fov: 40,
      rect: [0.7, 0, 0.3, 0.5],
    },
    { id: "court", name: "云台", eye: [29, 17, 62], target: [0, 18, 0], fov: 40, rect: [0.7, 0.5, 0.3, 0.5] },
  ],
})
export default sanctuary
