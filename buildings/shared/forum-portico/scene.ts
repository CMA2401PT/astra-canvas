import { defineBuilding, type Sample } from "astra-canvas"
import { stone, finish, clamp } from "./stone.ts"
// Roman City B3 旋转到 +Z。原作沿长边的柱轴每 5 格一组，短边中门加宽。
// bays 是正面柱数，rows 是纵深模数。短廊自动省去内殿。
const defaults = { bays: 6, rows: 8, height: 12, tone: 0, cell: 1 }
export function porticoPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const bays = 2 * clamp(p.bays / 2, 2, 5),
    rows = 2 * clamp(p.rows / 2, 1, 6)
  const a = 2 * bays + 1,
    b = 2 * rows,
    h = clamp(p.height, 8, 22)
  const top = h + 5 + Math.floor((a + 3) / 2) + 3
  return {
    a,
    b,
    h,
    bays,
    rows,
    tone: +!!p.tone,
    cell: +(!!p.cell && b >= 12),
    width: 2 * a + 9,
    depth: 2 * b + 9,
    height: top + 1,
  }
}

function temple({ local, params: p }: Sample) {
  const [u, y, v] = local.map(Math.floor)
  const x = Math.abs(u),
    z = Math.abs(v),
    { a, b, h } = p
  const rim = Math.min(a + 4 - x, b + 4 - z)
  if (!y) {
    if (x <= 2) return x === 2 ? "ocean" : "iris"
    if (!rim || x === 3) return "cut"
    if (x === a - 3 || z === b - 3) return "gold"
    return (x + z) % 5 ? "wall" : "cut"
  }
  if (y <= h) {
    // 正面两端均留五格通路。中央开间到角柱等分，侧向柱距向五格靠拢。
    const step = (a - 3) / (p.bays / 2 - 1)
    const end = 3 + Math.round(clamp((x - 3) / step, 0, p.bays / 2 - 1) * step)
    const count = Math.round((b * 2) / 5),
      side = -b + Math.round((clamp(((v + b) * count) / (2 * b), 0, count) * 2 * b) / count)
    const face = Math.max(Math.abs(x - end - 0.5), Math.abs(z - b - 0.5))
    // 中柱也用两格宽。两翼各偏半格，绕大厅中心旋转 180° 后相互重合。
    const flank = Math.max(
      Math.abs(x - a - 0.5),
      Math.abs(v - side - (Math.sign(side) || Math.sign(u)) * 0.5),
    )
    const offset = Math.min(face, flank)
    if (offset < 1) {
      if (y === 1) return "bevel"
      if (y === h - 3) return "band"
      if (y === h - 2 || y === h - 1) return "ocean"
      if (y === h) return "iris"
      return "wall"
    }
    if (offset < 2 && (y === h || y === 1)) {
      if (x <= 2 || (z < b - 1 && x < a - 1)) return
      if (y === 1) return "cut"
      return (x + z) % 2 ? "cream" : "gold"
    }
    if (!p.cell) return
    const wall = Math.min(a - 4 - x, b - 6 - z)
    if (wall === 0) {
      if (x <= 2 && y <= h - 3) return
      if (y === 1 || y === h - 1) return "bevel"
      if (y === 2 || y === h - 2) return "red"
      if (y > 3 && y < h - 3 && x === a - 4 && z % 5 <= 1) return y === 4 ? "gold" : "glass"
      if (x === 3 || (x === a - 4 && z % 5 === 2)) return "cream"
      return "cut"
    }
    if (wall === 1 && y === h - 1 && z % 5 === 2) return "light"
    if (wall > 0 && y === h) return x % 5 && z % 5 ? "wood" : "beam"
    return
  }
  const t = y - h
  if (t <= 5) {
    if (rim < 1) return
    if (t === 1) return rim >= 2 && (rim <= 5 || x % 5 === 3) ? "cut" : undefined
    if (t === 2) return rim === 1 ? "band" : rim <= 5 ? ((x + z) % 4 ? "bevel" : "cream") : undefined
    if (t === 3)
      return rim === 1
        ? (x + z) % 3
          ? "cream"
          : "gold"
        : rim <= 4
          ? "cut"
          : x % 5 === 3 || z % 5 === 0
            ? "beam"
            : "wood"
    if (t === 4) return rim === 2 ? "iris" : rim === 1 && (x + z) % 2 === 0 ? "cream" : undefined
    return rim === 1 ? "cut" : x <= a + 2 ? "wood" : undefined
  }
  if (!rim) return
  // 正脊到两坡一进两格降一级。山花窗口用一面太阳纹和两道嵌线。
  const slope = 5 + Math.floor((a + 3 - x) / 2)
  const front = b + 3 - z
  if (front === 0 && (!x || x === a + 2) && t > slope && t <= slope + 3)
    return t === slope + 3 ? "honey" : "bevel"
  if (front === 0 && x <= 2 && t === slope + 2) return "cream"
  if (front === 0 && x === 2 && t === slope + 3) return "bevel"
  if (front === 0 && x <= 2 && t === slope + 1) return "gold"
  if (t > slope) return
  if (t === slope) return !x || !front ? "red" : (a + 3 - x) % 2 ? "brick" : "brickHalf"
  if (t === slope - 1) return front === 0 ? "gold" : "red"
  if (front === 1) {
    const gem = x + Math.abs(t - 8)
    if (gem <= 1) return "light"
    if (gem === 2) return "honey"
    return x % 4 === 0 ? "cream" : x >= a - 4 ? "cut" : "glass"
  }
  if (t === slope - 2 && z % 5 === 0) return "beam"
}

export default defineBuilding({
  namespace: "shared-forum-portico",
  name: "日晷 · 山花柱廊",
  environment: "ink",
  params: defaults,
  palette: stone,
  fills: {
    stonework: {
      name: "柱式、双檐与日轮山花",
      preview: "wall",
      apply(s) {
        return finish(s.params.tone, temple(s))
      },
    },
  },
  cameras: [
    {
      id: "temple",
      name: "正殿",
      eye: [-64, 56, 89],
      target: [0, 12, 0],
      ortho: 49,
      fov: 42,
      rect: [0, 0, 0.68, 1],
    },
    {
      id: "porch",
      name: "门廊",
      eye: [-44, 45, 87],
      target: [0, 10, 0],
      ortho: 32,
      fov: 42,
      rect: [0.68, 0, 0.32, 1],
    },
  ],
  build({ params }) {
    const p = porticoPlan(params)
    return [
      {
        id: "colonnade",
        kind: "box",
        fill: "stonework",
        params: p,
        size: [p.width, p.height, p.depth],
        center: [0.5, p.height / 2, 0.5],
      },
    ]
  },
})
