import { defineBuilding, type Node, type Sample } from "astra-canvas"

// 方位与斜向各有四个平直面。比较两组支撑线，得到边心距和到最近翼角的距离。
function octant(X: number, Z: number) {
  const x = Math.abs(Math.floor(X)),
    z = Math.abs(Math.floor(Z))
  const side = Math.max(x, z),
    oblique = (x + z) * Math.SQRT1_2
  const axis = side >= oblique
  return {
    x,
    z,
    axis,
    r: Math.round(Math.max(side, oblique)),
    u: axis ? Math.min(x, z) : Math.abs(x - z) * Math.SQRT1_2,
    corner: Math.abs(side - oblique),
  }
}

function gallery({ local: [X, Y, Z], params: { R, upper, H, tone } }: Sample) {
  const { x, z, r, u, corner, axis } = octant(X, Z)
  const wall = R - 6,
    edge = wall + (upper ? 2 : 3),
    y = Math.floor(Y),
    high = H - y
  const post = corner < 0.7,
    door = !upper && x <= 1,
    gild = tone === 1 ? "coin" : "birch"
  if (y === 0) {
    if (r > edge) return
    if (r === edge) return upper ? (post ? "lacquer" : "cinnabar") : "marble"
    if (r === edge - 1) return upper ? "ink" : "slate"
    if (r === wall || u < 0.5) return "birch"
    return upper ? "wood" : "limestone"
  }
  if (door && high >= 3) return
  if (high === 1 && r <= R - 3)
    return r === R - 3 ? (post ? gild : "cinnabar") : r === R - 4 ? "azure" : "ink"
  if (high === 2 && r >= wall && r <= wall + 2)
    return post ? "lacquer" : r === wall ? "porcelain" : u < 0.6 ? "mint" : gild
  if (high === 3 && post && r === wall + 1) return "coin"
  if (r === edge && y <= (upper ? 1 : 2)) {
    if (post) return upper ? "birch" : y === 1 ? "lacquer" : gild
    return y === 1 ? "rail" : "lace"
  }
  if (r === wall + 1 && post) return y === 1 ? "base" : "lacquer"
  if (r === wall) {
    if (post) return y === 1 ? "marble" : "lacquer"
    if (y === 1) return "marble"
    if (high === 3) return u < 0.8 ? "coin" : axis ? "mist" : "porcelain"
    if (u < 1.1 && y >= 2) return u < 0.5 ? (axis ? "lamp" : "light") : "porcelain"
    if (u < 1.6 && y > 2 && high > 4) return "ink"
    return "porcelain"
  }
  if (r === wall - 1 && u < 1.3) return y === 1 ? "wood" : high === 3 ? "coin" : "lamp"
}

function canopy({ local: [X, Y, Z], params: { R, top, tone } }: Sample) {
  const { r, u, corner } = octant(X, Z),
    y = Math.floor(Y)
  if (r > R) return
  const edge = R - r,
    ridge = corner < 0.35
  const gold = tone === 1 ? "coin" : "birch",
    glaze = tone === 2 ? "blue" : "mint"
  if (!top && edge >= 5) {
    if (y === 0) return "wood"
    if (edge === 5 && y <= 5) return y === 5 ? "ink" : y === 4 ? gold : "porcelain"
    return
  }
  const t = top ? edge / R : edge / 5
  const kick = 2.5 * Math.max(0, 1 - corner / 2.7) ** 2 * Math.max(0, 1 - edge / 5)
  const height = 1.65 + (top ? 9.35 : 3.1) * t * (0.23 + 0.77 * t) + kick + (ridge ? 1 : 0)
  const steps = Math.round(height * 2),
    high = Math.ceil(steps / 2) - 1
  const depth = high - y
  if (depth < 0) {
    if (!edge && ridge && depth >= -2) return depth === -1 ? "coin" : "pin"
    if (top && ridge && edge === 3 && depth === -1) return "lace"
    return
  }
  if (!depth) {
    if (ridge) return r === 0 ? "coin" : glaze
    if (!edge) return tone === 1 ? gold : steps % 2 ? "edge" : "mint"
    return steps % 2 ? "half" : "tile"
  }
  if (!edge) {
    if (depth === 1) return "cinnabar"
    if (depth === 2) return ridge ? gold : Math.round(u) % 2 ? "ink" : "birch"
    if (ridge && depth === 3) return "lamp"
    if (ridge && depth === 4) return "tassel"
    return
  }
  if (depth === 1 && ridge) return tone === 1 ? "birch" : "azure"
  if (edge === 1 && depth === 2) return Math.round(u) % 2 ? "birch" : "lacquer"
  if (y === 0 && edge >= 2) return edge === 2 ? "cinnabar" : "wood"
  if (depth <= 2) return "tile"
}

// 覆钵、相轮、宝盖与宝珠。相轮逐层收小，中心刹杆连续贯通。
function finial({ local: [X, Y, Z] }: Sample) {
  const { r, corner } = octant(X, Z),
    y = Math.floor(Y)
  if (y <= 3) {
    if (r > [2, 3, 2, 1][y]) return
    if (y === 1 && r === 3) return corner < 0.6 ? "coin" : undefined
    return y === 2 ? "azure" : "coin"
  }
  if (y <= 11) {
    if (!r) return y % 2 ? "coin" : "azure"
    if (y % 2 === 0 && r <= (y === 4 ? 2 : 1)) return "lace"
    return
  }
  if (!r) return y === 12 ? "lamp" : y === 13 ? "coin" : "pin"
}

export function pagodaPlan({ floors = 5 } = {}) {
  const count = floors >= 6 ? 7 : 5
  const floorY = Array.from({ length: count }, (_, i) => (i ? 4 + 12 * i : 0))
  return { width: 33, depth: 33, height: floorY.at(-1)! + 34, floorY }
}

export default defineBuilding({
  name: "栖霞 · 八角密檐塔",
  params: { floors: 5, tone: 0 },
  cameras: [
    {
      id: "hill",
      name: "隔林望塔",
      eye: [55, 72, 130],
      target: [0.5, 42, 0.5],
      ortho: 98,
      fov: 35,
      rect: [0, 0, 0.55, 1],
    },
    {
      id: "cloud",
      name: "云上",
      eye: [85, 106, 104],
      target: [0.5, 53, 0.5],
      ortho: 120,
      fov: 35,
      rect: [0.55, 0, 0.45, 1],
    },
  ],
  palette: {
    lacquer: { name: "丹漆", color: "#ad3727" },
    cinnabar: { name: "朱色檐木", color: "#bb5534", pattern: "plank" },
    ink: { name: "乌木", color: "#352126", pattern: "plank" },
    coin: { name: "鎏金", color: "#ffce4b", pattern: "metal", glow: 0.24 },
    pin: { name: "金簪", color: "#f7bd33", shape: "fence" },
    lace: { name: "鎏金压边", color: "#edd08b", shape: "slab" },
    tile: { name: "青黛瓦", color: "#20534d", pattern: "tile" },
    half: { name: "瓦面", color: "#275953", shape: "slab", pattern: "tile" },
    mint: { name: "水绿", color: "#65af98", pattern: "tile" },
    blue: { name: "蓝釉", color: "#375880", pattern: "tile" },
    azure: { name: "翠玉", color: "#237c76", pattern: "tile" },
    edge: { name: "滴水绿釉", color: "#59a791", shape: "slab" },
    rail: { name: "朱栏", color: "#b54e37", shape: "fence" },
    lamp: { name: "灯芯", color: "#ffb357", glow: 0.85 },
    tassel: { name: "穗子", color: "#ba4232", shape: "fence" },
    mist: { name: "白石", color: "#eee9db" },
    base: { name: "青石", color: "#958e87", pattern: "brick" },
  },
  fills: {
    tower: { name: "八面塔室与朱栏", preview: "porcelain", apply: gallery },
    canopy: { name: "八角攒尖与风铎", preview: "tile", apply: canopy },
    finial: { name: "相轮宝刹", preview: "coin", apply: finial },
  },
  build({ params }) {
    const { floorY, height } = pagodaPlan(params)
    const nodes: Node[] = []
    const tone = Math.round(params.tone)
    for (const [i, y] of floorY.entries()) {
      const R = 16 - i,
        top = +(i === floorY.length - 1),
        H = i ? (top ? 6 : 7) : 10
      nodes.push({
        id: "hall-" + i,
        kind: "box",
        fill: "tower",
        center: [0.5, H / 2, 0.5],
        size: [R * 2 - 5, H, R * 2 - 5],
        transform: { translate: [0, y, 0] },
        params: { R, upper: +!!i, H, tone },
      })
      const h = top ? 13 : 8
      nodes.push({
        id: "roof-" + i,
        kind: "box",
        fill: "canopy",
        center: [0.5, h / 2 - 1, 0.5],
        size: [R * 2 + 1, h, R * 2 + 1],
        transform: { translate: [0, y + H, 0] },
        params: { R, top, tone },
      })
    }
    nodes.push({
      id: "spire",
      kind: "box",
      fill: "finial",
      center: [0.5, 8, 0.5],
      size: [7, 16, 7],
      transform: { translate: [0, height - 16, 0] },
    })
    return nodes
  },
})
