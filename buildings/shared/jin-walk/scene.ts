import { defineBuilding, type Node, type Sample } from "astra-canvas"

const defaults = { length: 41, kind: 0, gate: 1 }
// 0 月洞花墙、1 朱木游廊、2 城墙马道、3 架空廊桥。gate=1 在中段留五格横穿。
// 均沿 X 铺设，端部在 ±half。base、top 是最低、最高格下标，deck 是纵向通行地板。
export function walkPlan({ length = defaults.length, kind = defaults.kind, gate = defaults.gate } = {}) {
  if (!Number.isInteger(length) || !(length % 2) || length < 11 || length > 201)
    throw Error("廊墙长度须为 11 至 201 之间的奇数")
  if (!Number.isInteger(kind) || kind < 0 || kind > 3) throw Error("廊墙类型应为 0 至 3")
  return {
    length,
    kind,
    gate: +!!gate,
    half: (length - 1) / 2,
    depth: [7, 13, 15, 13][kind],
    base: kind === 3 ? -3 : 0,
    top: [13, 14, 18, 14][kind],
    deck: kind === 2 ? 16 : 0,
  }
}

// 让余数分散在各开间，门边、檐角和末端都有完整的柱位。
function bay(x: number, first: number, half: number, span: number) {
  const width = half - first
  if (x < first || !width) return { post: first - x, middle: x, width: 2 * first }
  const n = Math.max(1, Math.round(width / span))
  const i = Math.min(n - 1, Math.floor(((x - first) * n) / width))
  const left = first + Math.round((i * width) / n),
    right = first + Math.round(((i + 1) * width) / n)
  return {
    post: Math.min(x - left, right - x),
    middle: Math.abs(x - Math.round((left + right) / 2)),
    width: right - left,
  }
}

function garden(x: number, y: number, z: number, half: number, gate: number) {
  if (!y) return z <= 2 || (gate && x <= 4) ? "ashlar" : undefined
  if (gate && x <= 5) {
    const r2 = x * x + (y - 4) ** 2
    if (r2 <= 17) return
    if (r2 <= 27) {
      if (z <= 1) return "stone"
      if (z === 2) return !x && y === 9 ? "seal" : "ashlar"
    }
  }
  const { post, middle, width } = bay(x, gate ? Math.min(6, half) : 0, half, 9)
  if (y === 9) {
    if (z <= 1) return "beam"
    if (z === 2) return x % 2 ? "oak" : "soffit"
    if (!post) return "beam"
    return
  }
  if (y <= 2) {
    if (z <= 1) return y === 1 ? "stone" : "lime"
    if (z === 2) return y === 1 ? "ashlar" : !post ? "stoneCap" : undefined
  }
  if (z > 1) return x === half && z === 2 ? "lime" : undefined
  // 八角花窗。外圈黛瓦包木框，中层镂空十字棂，另一面也可透景。
  const v = Math.abs(y - 5)
  if ((!gate || x > 6) && width >= 6 && middle <= 2 && v <= 2 && middle + v <= 3) {
    if (v === 2 || middle === 2) return z ? "ink" : "beam"
    if (!z && (!middle || !v)) return "lattice"
    return
  }
  return "lime"
}

function arcade(x: number, y: number, z: number, half: number, gate: number, bridge: boolean) {
  const { post, middle } = bay(x, gate ? (half < 9 ? half : 4) : 0, half, 7)
  const cross = gate && x <= 2
  if (y < 0) {
    if (z > 3) return
    if (y === -1) return z === 3 ? "red" : !post || z === 2 ? "beam" : "plank"
    if (y === -2) return !post ? "beam" : z === 3 ? (post === 1 ? "oak" : "beam") : undefined
    if (!post && z <= 2) return "beam"
    if (z === 3 && post <= 1) return post ? "soffit" : "rubric"
    return
  }
  if (!y) {
    if (z > 3) return cross ? "plank" : undefined
    if (z === 3) return bridge ? "oak" : "ashlar"
    return z === 2 ? "beam" : bridge || x % 7 ? "plank" : "oak"
  }
  if (y <= 6) {
    if (cross) return
    if (z === 3) {
      if (!post) return y === 1 ? "seal" : y === 6 ? "oak" : "red"
      if (y === 1) return !middle ? "rubric" : "rail"
      if (y === 2) return "cap"
      if (y === 6 && post === 1) return "soffit"
    }
    if (!post && z === 5) {
      if (y === 6) return "hat"
      if (y === 5) return "glow"
      if (y === 4) return "tassel"
    }
    return
  }
  if (y === 7) {
    if (z === 3) return !post ? "beam" : post === 1 ? "oak" : "red"
    if (!post && z === 5) return "lattice"
    if (!post && (z === 2 || z === 4)) return "rubric"
  }
  if (y === 8) {
    if (z <= 3) return !post || z === 3 ? "beam" : !middle && !z ? "glow" : undefined
    if (z <= 5 && post < 2) return !post ? "oak" : "red"
    if (z === 4) return "jade"
  }
  if (y === 9) {
    if (z <= 3) return !post || z === 2 ? "red" : "plank"
    if (z <= 5) return !post ? "jade" : post === 1 ? "oak" : "beam"
    return x % 2 ? "soffit" : "rubric"
  }
}

// 两坡屋面按半砖起伏。檐角随端部抬升，长廊增加开间时保持原来的坡度。
function roof(x: number, y: number, z: number, half: number, wall: boolean) {
  const edge = half - x,
    verge = (wall ? 3 : 6) - z
  const height = wall ? [13, 12, 11, 10][z] : [14, 13, 12, 11, 11, 10, 10][z]
  const lift = Math.max(0, 2 - Math.max(edge, verge))
  const top = height + lift
  if (y > top) return
  if (y === top) {
    if (!z) return edge === 0 || !x ? "seal" : wall ? "inkCap" : "ridge"
    if (!edge || !verge) return edge === verge ? "seal" : "stoneCap"
    if (wall) return edge === 1 || x % 4 === 0 ? "ink" : "inkCap"
    if (edge === 1) return "jade"
    return x % 4 === 0 || z % 2 ? "tile" : "tileCap"
  }
  if (y === top - 1) {
    if (wall) return verge ? "ink" : "beam"
    if (!z) return "jade"
    if (!verge) return "red"
    return "tile"
  }
  if (edge === 0 || y === 10 || y === top - 2) return wall || x % 2 ? "beam" : "rubric"
}

// 新天堂 B56 的 13 格马道两侧为二实一虚的垛口，墙身有红陶与磨制花岗岩回纹。
// 高度压到 16 格，保留砖带、层层外挑的木枋与石质门券。
function fort(x: number, y: number, z: number, half: number, gate: number) {
  if (y >= 16) {
    if (y === 16) return z >= 6 ? "seal" : z === 5 ? "stone" : "ashlar"
    if (z !== 6) return
    if (x % 3 === 0 && x !== half) return y === 17 ? "lattice" : undefined
    return y === 17 ? "cedar" : "stoneCap"
  }
  const { post, middle, width } = bay(x, gate ? Math.min(6, half) : 0, half, 8)
  if (y === 15) return z <= 5 ? "brick" : z === 6 ? "soffit" : undefined
  if (y === 14) return z <= 5 ? "beam" : z === 6 ? (!post ? "oak" : "rubric") : undefined
  if (y === 13) return z <= 4 ? "oak" : z === 5 && post <= 1 ? "red" : undefined
  if (y === 12) return z <= 4 ? "stone" : z === 5 ? "stoneCap" : undefined
  if (!y) return z <= 5 || (gate && x <= 6) ? "stone" : undefined
  if (gate && x <= 6) {
    const r2 = x * x + Math.max(0, y - 7) ** 2
    if (r2 <= 10) return
    if (y === 11) return z <= 6 ? "ashlar" : !x ? "seal" : "stoneCap"
    if (x >= 5 && z >= 4) {
      if (y === 1 || y === 9) return "seal"
      if (z < 7) return x === 5 ? "ashlar" : "beam"
      if (x === 5 && y === 8) return "hat"
      if (x === 5 && y === 7) return "glow"
      if (x === 5 && y === 6) return "tassel"
      return
    }
    if (z <= 5) return r2 <= 18 ? "stone" : "ashlar"
    if (z === 6 && y === 10) return "stone"
    return
  }
  if (y <= 2) {
    if (z === 5) return !post ? "oak" : y === 1 ? "plank" : "cap"
    if (z <= 4) return y === 1 ? "plank" : "oak"
    return
  }
  if (z <= 3) return y === 11 || !post ? "granite" : "red"
  if (z === 4) {
    if (y === 11) return "brick"
    if (!post) return "red"
    if (width < 6) return
    const h = Math.abs(y - 7)
    if ((h === 3 && post >= 2) || (post === 1 && h <= 2) || (!middle && h <= 1)) return "red"
  }
}

function sample({ local, params: { half, kind, gate } }: Sample) {
  const x = Math.abs(Math.floor(local[0])),
    y = Math.floor(local[1]),
    z = Math.abs(Math.floor(local[2]))
  if (kind === 2) return fort(x, y, z, half, gate)
  if (y >= 10) return roof(x, y, z, half, kind === 0)
  if (kind === 0) return garden(x, y, z, half, gate)
  return arcade(x, y, z, half, gate, kind === 3)
}

export default defineBuilding({
  name: "锦苑 · 廊墙与飞桥",
  params: defaults,
  palette: {
    ink: { name: "黛瓦", color: "#484449", pattern: "tile" },
    inkCap: { name: "半片黛瓦", color: "#484449", shape: "slab" },
    lime: { name: "粉壁", color: "#f9f3e1" },
    stone: { name: "青砖", color: "#767378", pattern: "brick" },
    ashlar: { name: "磨石", color: "#99999c", pattern: "tile" },
    seal: { name: "雕花石", color: "#747274", pattern: "brick" },
    stoneCap: { name: "灰瓦脊", color: "#85828a", shape: "slab" },
    beam: { name: "深木枋", color: "#492b1b", pattern: "plank" },
    cedar: { name: "檐柱", color: "#725343", pattern: "grain" },
    plank: { name: "杉木", color: "#996c42", pattern: "plank" },
    oak: { name: "斗栱", color: "#dba963", pattern: "plank" },
    soffit: { name: "挑头", color: "#c58d52", shape: "slab" },
    red: { name: "朱砂", color: "#a53728" },
    rubric: { name: "丹木", color: "#cb5735", pattern: "plank" },
    granite: { name: "磨制花岗岩", color: "#a67365", pattern: "tile" },
    brick: { name: "砖带", color: "#a04e45", pattern: "brick" },
    cap: { name: "扶手", color: "#dfb971", shape: "slab" },
    rail: { name: "美人靠", color: "#a03e27", shape: "fence" },
    lattice: { name: "棂花", color: "#522e1e", shape: "fence" },
    jade: { name: "碧玉", color: "#4d9681", pattern: "tile" },
    tile: { name: "青釉", color: "#24564b", pattern: "tile" },
    tileCap: { name: "半叠瓦", color: "#2b655b", shape: "slab" },
    ridge: { name: "正脊", color: "#77aea2", shape: "slab" },
    hat: { name: "灯罩", color: "#ce4c2f", shape: "slab" },
    glow: { name: "宫灯", color: "#ffbb58", glow: 0.9 },
    tassel: { name: "流苏", color: "#f04027", shape: "slab" },
  },
  fills: {
    wall: { name: "粉墙漏窗", preview: "lime", apply: sample },
    arcade: { name: "朱廊", preview: "red", apply: sample },
    fort: { name: "红墙石券", preview: "red", apply: sample },
    roof: { name: "青瓦与正脊", preview: "tile", apply: sample },
    deck: { name: "马道与垛口", preview: "ashlar", apply: sample },
    bridge: { name: "悬挑梁", preview: "beam", apply: sample },
  },
  build({ params }) {
    const plan = walkPlan(params)
    const { length, kind, base, top, depth } = plan
    function section(fill: string, y: number, end: number): Node {
      return {
        kind: "box",
        id: fill,
        fill,
        params: plan,
        center: [0.5, (y + end + 1) / 2, 0.5],
        size: [length, end - y + 1, depth],
      }
    }
    if (kind === 2) return [section("fort", 0, 15), section("deck", 16, top)]
    const parts = [section(kind ? "arcade" : "wall", 0, 9), section("roof", 10, top)]
    if (kind === 3) parts.unshift(section("bridge", base, -1))
    return parts
  },
})
