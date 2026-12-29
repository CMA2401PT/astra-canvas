import { defineBuilding, type Node, type Sample } from "astra-canvas"

// Western / building_6。前门朝 +Z。偶数跨度的脊线位于格缝，沿 Z 每八格加一道排架。
// span 12–24 取偶数，bays 1–6。silo 0–3 为筒仓箍层数，vents 0–bays 为气楼数。
// shed 切换耳房和马栏，tone 0 砖红、1 蓝绿、2 米白。
const defaults = { span: 12, bays: 2, silo: 2, vents: 1, shed: 1, tone: 0 }
const limit = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)))

// 从檐口向内量。外坡每进一格起两格，上坡每进两格起一格，中间用一道转角椽过渡。
function slope(d: number, knee: number) {
  return 9 + 2 * Math.min(d, knee) + (d > knee ? 1 + Math.floor((d - knee) / 2) : 0)
}
export function barnPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const h = limit(p.span / 2, 6, 12),
    bays = limit(p.bays, 1, 6),
    b = 4 * bays
  const knee = Math.round(h / 3)
  const ridge = slope(h + 1, knee),
    door = Math.round(h / 2)
  const silo = limit(p.silo, 0, 3),
    radius = limit(h / 2, 3, 5)
  const siloX = h + radius + 2,
    siloZ = -b + radius + 1
  const vents = limit(p.vents, 0, bays),
    shed = +!!p.shed,
    tone = limit(p.tone, 0, 2)
  const left = shed ? -h - 14 : -h - 2,
    right = silo ? siloX + radius + 1 : h + 9
  const back = -b - 1,
    front = Math.max(b + door + 1, b + 5, silo ? siloZ + radius + 1 : 0)
  const top = Math.max(ridge + (vents ? 4 : 0), silo ? silo * 6 + 4 + radius : 0)
  return {
    h,
    b,
    bays,
    knee,
    door,
    ridge,
    silo,
    radius,
    siloX,
    siloZ,
    vents,
    shed,
    tone,
    left,
    right,
    back,
    front,
    top,
    width: right - left + 1,
    height: top + 1,
    depth: front - back + 1,
  }
}
const walls = ["red", "teal", "cream"]

function frame({ local: [X, Y, Z], params: { h, b, door, knee, shed, tone, ridge } }: Sample) {
  const u = Math.floor(Math.abs(X)),
    y = Math.floor(Y),
    v = Math.floor(Z),
    z = Math.abs(v)
  const wall = walls[tone],
    side = u === h - 1,
    end = z === b
  const pitch = (v + b) % 8
  if (!y) {
    if (u >= h || z > b) return z > b && v > 0 && u < door ? "stone" : undefined
    return side || end ? "stone" : u < door ? "plank" : "oak"
  }
  // 伸出山墙的木挑台，圈梁下压一层细栅。折门收在门洞两侧。
  if (u >= h || z > b) {
    // 吊草口的悬梁与吊钩。加宽谷仓时，在山墙上留出一对斜撑。
    if (v > b && v <= b + 3 && Math.floor(X) === 0) {
      if (y === 11) return "beam"
      if (v === b + 3 && y === 10) return "chain"
      if (v === b + 3 && y === 9) return "lamp"
    }
    if (z === b + 1 && h >= 8 && y >= 12 && y <= ridge - 3) {
      if (y === ridge - 4 && u <= 1) return "oakCap"
      if (u === y - 11 && y < slope(h - u, knee)) return "oak"
      if (y === 12 && u <= door) return "beam"
    }
    if (u <= h && z <= b + 1) {
      if (y === 7) return z > b && u < door ? "plank" : "cap"
      if (y === 6) return z > b && (u === door - 1 || u === door + 1) ? "beam" : "rail"
    }
    if (v > b && u === door - 1 && y <= 4) {
      if (v === b + 1 && (y === 1 || y === 4)) return "hinge"
      if (v === b + door + 1 || v === b + 1) return "post"
      return "plank"
    }
    if (v === b + 1 && u === door + 1 && y === 5) return "lamp"
    return
  }
  if (u === h - 2 && X > 0 && v === -b + 2 && y <= 8) return "ladder"
  if (y === 7) {
    if (end || side || pitch === 0) return "beam"
    if (u >= door - 1 || v <= -b + 3) return "plank"
    return
  }
  if (end) {
    if (y <= 6) {
      if (side) return "post"
      if ((y === 5 && u <= door) || (y < 5 && u === door)) return "stone"
      if (y < 5 && u < door) return v > 0 ? undefined : y === 1 || y === 4 ? "beam" : "plank"
      return wall
    }
    // 露出排架的轮廓正好跟随屋面下沿。二层吊草口比车门窄两格。
    const beam = slope(h - u, knee) - 1
    if (y > beam) return
    if (y === beam) return "post"
    if (h >= 8 && u <= 1 && y >= ridge - 6 && y <= ridge - 5) return u === 0 ? "bars" : "beam"
    if (y <= 11 && u < door) {
      if (y === 11) return u === door - 1 ? "hinge" : "beam"
      return u === door - 1 ? "post" : undefined
    }
    return side ? "post" : wall
  }
  if (side) {
    if (y > 10) return
    if (shed && X < 0 && v >= 0 && v <= 1 && y <= 4) return
    if (!pitch) return "post"
    if (y === 5 || (y < 5 && (pitch === 2 || pitch === 6))) return "stone"
    if (y < 5 && pitch > 2 && pitch < 6) return y === 3 ? "bars" : y === 1 ? "beam" : "plank"
    return wall
  }
  // 谷仓夹层和两侧厩位。后端有连通两侧的横廊，梯口留至二层地板上方。
  if (u === door - 1 && z === b - 3 && y <= slope(h - u, knee) - 2) return "post"
  if (y === 6 && pitch === 0) return u === 0 ? "light" : "beam"
  if (pitch === 4 && u === door && (y === 5 || y === 6)) return y === 5 ? "lamp" : "beam"
  if (y <= 2 && u >= door && pitch === 0) return "rail"
  if (u === door - 1 && y === 1 && pitch >= 2 && pitch <= 4) return "rail"
  if (u >= door && u < h - 1) {
    if (y === 1 && pitch === 5) return "barrel"
    if (y === 8 && pitch >= 4 && pitch <= 6) return u === door && pitch === 4 ? "barrel" : "hay"
    if (y === 9 && pitch === 5 && u > door) return "hay"
  }
}

function tiles({ local: [X, Y, Z], params: { h, b, knee, vents } }: Sample) {
  const u = Math.floor(Math.abs(X)),
    z = Math.floor(Z),
    y = Math.floor(Y)
  const d = h + 1 - u,
    top = slope(d, knee),
    inward = X > 0 ? "west" : "east"
  // 各气楼的中线还控制两坡的老虎窗，窗顶比邻近的瓦面外挑一格。
  if (vents && u >= h - 1 && u <= h && Math.abs(z) < b) {
    const spacing = (2 * b) / vents
    const pos = Math.round((z + b) / spacing - 0.5)
    const dist = Math.abs(z - Math.round((pos + 0.5) * spacing - b))
    if (dist <= 2 && y >= 12) {
      if (y === 12 && dist <= 1) return u === h ? "bars" : !dist ? "light" : "beam"
      if (y === 13 && dist <= 1) return "plank"
      if (y === 14 && dist <= 1) return "cap"
      if (y === 13 && dist === 2 && u === h) return "cap"
    }
  }
  if (y > top || y < slope(d - 1, knee)) return
  if (y === top) {
    if (d <= knee + 1) return inward
    if (d === h + 1) return "plank"
    return (d - knee) % 2 ? "plank" : u === 1 ? inward : "cap"
  }
  if (d === 1 && y === 9) return X > 0 ? "eastSoffit" : "westSoffit"
  return "plank"
}

function vent({ local: [X, Y, Z], params: { axis, ridge } }: Sample) {
  const u = Math.floor(Math.abs(X)),
    z = Math.abs(Math.floor(Z) - axis),
    y = Math.floor(Y) - ridge
  if (y >= 3) {
    if (y === 4) return u === 0 ? "plank" : u === 1 ? "cap" : undefined
    return u === 2 ? (X > 0 ? "west" : "east") : "plank"
  }
  if (u === 1 && z === 1) return "post"
  if (y === 1 && ((z === 1 && u === 0) || (u === 1 && !z))) return "rail"
  if (y === 2 && !u && !z) return "lamp"
}

function leanTo({ local: [X, Y, Z], params: { h } }: Sample) {
  const x = -Math.floor(X) - h,
    z = Math.floor(Z),
    y = Math.floor(Y)
  // 耳房后墙在 Z=-2，面向前院开门。
  if (y >= 6) {
    const top = 8 - Math.floor((x - 1) / 2)
    if (y === top) return z === -2 || z === 4 ? "oakCap" : x % 2 ? "cap" : "plank"
    if (y === top - 1 && x <= 4 && (z === -2 || z === 4)) return "beam"
    if (y >= top) return
  }
  if (x > 4 || z < -2 || z > 4) return
  if (!y) return "stone"
  if (z === 4 && x <= 2 && y < 4) return
  if (x === 4 && (z === 4 || z === -2)) return "post"
  if (x === 4 || z === -2 || z === 4) {
    if (y === 1 || y === 5) return "beam"
    if (x === 4 && y === 3 && z % 2 === 0) return "bars"
    return "oak"
  }
  if (!z && x === 3 && y === 1) return "barrel"
  if (z === -1 && x === 2 && (y === 4 || y === 5 || y === 6)) return y === 4 ? "lamp" : "beam"
}

function bin({ local: [X, Y, Z], params: { siloX, siloZ, radius: r, silo } }: Sample) {
  const a = Math.abs(Math.floor(X) - siloX),
    b = Math.abs(Math.floor(Z) - siloZ),
    y = Math.floor(Y)
  const side = Math.max(a, b),
    corner = Math.min(a, b),
    bevel = Math.floor(r / 2)
  const top = 6 * silo + 4
  // 八角截面沿着筒壁上收，最顶端用半砖封穹顶。
  if (y >= top) {
    if (side > r || a + b > r + bevel) return
    const cap = Math.sqrt((r + 0.5) ** 2 - a * a - b * b)
    if (y > top + cap) return
    return y === top + Math.floor(cap) && cap % 1 <= 0.55 ? "stoneCap" : "stone"
  }
  const ledge = y <= 6 * silo - 4 && y % 6 === 2
  const outer = side > r || a + b > r + bevel
  if (outer) {
    if (ledge && a + b <= r + bevel + 2) return "beam"
    if (y < 6 * silo - 4 && side === r + 1 && corner === bevel + 1) return "rail"
    return
  }
  if (!y) return "stone"
  if (side === r || a + b === r + bevel) {
    if (y === top - 2 || (y < top - 3 && y % 6 === 3)) return "carved"
    if (y === top - 3 || y % 6 === 1) return "rubble"
    return "stone"
  }
  if (y < top - 4) return "hay"
}

function yard({ local: [X, Y, Z], params: { h, b, shed, silo, siloZ, radius } }: Sample) {
  const x = Math.floor(X),
    y = Math.floor(Y),
    z = Math.floor(Z)
  const i = x >= 0 ? x - h : -x - h - 1
  if (i < 0) return
  if (x >= 0) {
    // 单开间时，栏杆直接接到筒仓下栈台，不穿过仓壁。
    if (silo && i > 0 && z <= siloZ + radius + 1) return
    if (!((i <= 4 && z === b) || (i === 4 && z >= b) || (z === b + 5 && i >= 4))) return
  } else {
    if (!shed || (b === 4 && z === 4 && i < 2)) return
    if (!(z === b || (i === 13 && z <= b) || (z === 0 && i >= 4))) return
  }
  const post =
    x >= 0
      ? (i === 4 && (z === b || z === b + 5)) || i === 9
      : (i === 13 && (z === 0 || z === b || z % 6 === 0)) || i === 7 || i === 0
  if (!y) return post ? "rubble" : undefined
  if (post) return y <= 2 ? "post" : "cap"
  return y === 1 ? "rail" : y === 2 ? "cap" : undefined
}

const step = (facing: string, half = "bottom") => ({
  name: "坡面杉木阶",
  color: "#805438",
  java: "minecraft:spruce_stairs[facing=" + facing + ",half=" + half + ",shape=straight,waterlogged=false]",
})
export default defineBuilding({
  name: "西部 · 折坡红谷仓",
  params: defaults,
  environment: "ink",
  cameras: [
    { id: "yard", name: "马场", eye: [42, 36, 85], target: [-2, 10, 0], ortho: 34, fov: 40, rect: [0, 0, 1, 1] },
    { id: "wide", name: "长仓", eye: [47, 44, 82], target: [-1, 12, 0], ortho: 53, fov: 40, rect: [0, 0, 1, 1] },
    { id: "west", name: "耳房", eye: [-51, 32, 80], target: [0, 10, 0], ortho: 36, fov: 40, rect: [0, 0, 1, 1] },
  ],
  palette: {
    red: { name: "砖红山墙", color: "#a8231f" },
    teal: { name: "孔雀蓝挂板", color: "#2a8795" },
    cream: { name: "象牙白挂板", color: "#eae1cb" },
    stone: { name: "砌石", color: "#8e8a8b", pattern: "brick" },
    rubble: { name: "毛石", color: "#727271", pattern: "brick" },
    carved: { name: "石箍", color: "#777679", pattern: "brick" },
    stoneCap: { name: "灰顶", color: "#999999", shape: "slab" },
    post: { name: "橡木排架", color: "#684830", pattern: "grain" },
    beam: { name: "横梁", color: "#56412e", pattern: "grain" },
    plank: { name: "杉木板", color: "#845d3e", pattern: "plank" },
    cap: { name: "杉木压边", color: "#916e44", shape: "slab" },
    oak: { name: "浅木板", color: "#c59b60", pattern: "plank" },
    oakCap: { name: "浅色压边", color: "#d3ab72", shape: "slab" },
    hinge: { name: "铁箍", color: "#dddddd", pattern: "metal" },
    rail: { name: "木栏", color: "#ccab7a", shape: "fence" },
    bars: { name: "通风格", color: "#979798", shape: "fence" },
    chain: { name: "吊链", color: "#666773", shape: "fence" },
    lamp: { name: "吊灯", color: "#ffb343", glow: 0.8, shape: "fence" },
    light: { name: "灯箱", color: "#fed490", glow: 0.87 },
    barrel: { name: "木桶", color: "#935834", pattern: "plank" },
    hay: { name: "干草垛", color: "#e0b735", pattern: "grain" },
    ladder: {
      name: "上料梯",
      color: "#b28a55",
      shape: "fence",
      java: "minecraft:ladder[facing=west,waterlogged=false]",
    },
    west: step("west"),
    east: step("east"),
    westSoffit: step("west", "top"),
    eastSoffit: step("east", "top"),
  },
  fills: {
    frame: { name: "山墙、厩位与夹层", preview: "red", apply: frame },
    tiles: { name: "双折坡与老虎窗", preview: "plank", apply: tiles },
    vent: { name: "脊上气楼", preview: "oak", apply: vent },
    shed: { name: "木耳房", preview: "oak", apply: leanTo },
    silo: { name: "筒仓与木栈台", preview: "stone", apply: bin },
    yard: { name: "马场围栏", preview: "post", apply: yard },
  },
  build({ params }) {
    const p = barnPlan(params),
      { h, b, door, ridge, silo, siloX, siloZ, radius: r, vents, left, right } = p
    const parts: Node[] = []
    function box(
      fill: string,
      x0: number,
      x1: number,
      y0: number,
      y1: number,
      z0: number,
      z1: number,
      id = fill,
      axis = 0,
    ) {
      parts.push({
        id,
        fill,
        kind: "box",
        params: { ...p, axis },
        center: [(x0 + x1 + 1) / 2, (y0 + y1 + 1) / 2, (z0 + z1 + 1) / 2],
        size: [x1 - x0 + 1, y1 - y0 + 1, z1 - z0 + 1],
      })
    }
    box("frame", -h - 1, h, 0, ridge - 1, -b - 1, b + door + 1)
    box("tiles", -h - 2, h + 1, 9, ridge, -b - 1, b + 1)
    for (let i = 0; i < vents; i++) {
      const z = Math.round(((i + 0.5) * 2 * b) / vents - b)
      box("vent", -3, 2, ridge + 1, ridge + 4, z - 2, z + 2, "vent-" + i, z)
    }
    if (p.shed) box("shed", -h - 6, -h - 1, 0, 8, -3, 5)
    if (silo) box("silo", siloX - r - 1, siloX + r + 1, 0, 6 * silo + 4 + r, siloZ - r - 1, siloZ + r + 1)
    box("yard", left, Math.min(h + 9, right), 0, 3, 0, b + 5)
    return parts
  },
})
