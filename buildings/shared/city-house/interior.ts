import { seedFor, type Fill, type Fills, type Node, type Palette } from "astra-canvas"

interface Options {
  width: number
  depth: number
  seed: number
  kind: number
  floor: number
  pitch: number
  top: boolean
  inside(x: number, z: number): boolean
}

// 有朝向的方块随房间和整栋楼转动。无朝向的家具保留在 java.json 中，方便单独换材质。
const stairs = (wood: string, facing: string) =>
  `minecraft:${wood}_stairs[facing=${facing},half=bottom,shape=straight,waterlogged=false]`
const bed = (color: string, part: string) =>
  `minecraft:${color}_bed[facing=north,occupied=false,part=${part}]`

export const interiorPalette: Palette = {
  inUp: { name: "上行踏步", color: "#b67c4f", java: stairs("oak", "north") },
  inDown: { name: "回转踏步", color: "#cc925d", java: stairs("oak", "south") },
  inChairN: { name: "木椅北背", color: "#915039", java: stairs("acacia", "north") },
  inChairS: { name: "木椅南背", color: "#915039", java: stairs("acacia", "south") },
  inPillow: { name: "白枕", color: "#fff4dc", shape: "slab", java: bed("cyan", "head") },
  inQuilt: { name: "湖蓝被", color: "#339c9d", shape: "slab", java: bed("cyan", "foot") },
  inCloud: { name: "米白枕", color: "#fff4dc", shape: "slab", java: bed("red", "head") },
  inRed: { name: "胭脂被", color: "#ba4647", shape: "slab", java: bed("red", "foot") },
  inRegister: {
    name: "账台",
    color: "#ce9a55",
    java: "minecraft:lectern[facing=south,has_book=false,powered=false]",
  },
  inOven: { name: "烤炉", color: "#58585f", java: "minecraft:smoker[facing=south,lit=false]" },
  inWood: { name: "深木柜", color: "#614131", pattern: "plank" },
  inOak: { name: "浅木板", color: "#bb854c", pattern: "plank" },
  inRail: { name: "楼梯栏杆", color: "#835437", shape: "fence" },
  inScreen: { name: "窗纸", color: "#f9e2bf", pattern: "glass", opacity: 0.7 },
  inDeskTop: { name: "拼木台面", color: "#ae7645", shape: "slab" },
  inChest: { name: "橡木桶柜", color: "#96643d", pattern: "plank" },
  inLamp: { name: "铜灯", color: "#ffc067", glow: 0.85, shape: "slab" },
  inGlow: { name: "琥珀灯箱", color: "#ffb966", glow: 0.72 },
  inBooks: { name: "书格", color: "#874a3e", pattern: "brick" },
  inFoliage: { name: "盆竹", color: "#5ca461", shape: "flower" },
  inBlossom: { name: "花器", color: "#fd907c", shape: "flower" },
  inCrock: { name: "水缸", color: "#425568" },
  inCake: { name: "甜点", color: "#f8deb8", shape: "slab" },
  inGoods: { name: "果蔬", color: "#9ca33d" },
  inCloth: { name: "染布", color: "#279396" },
  inBraid: { name: "织毯镶边", color: "#d4913c", shape: "slab" },
  inBlueRug: { name: "青毯", color: "#2d747b", shape: "slab" },
  inRedRug: { name: "赤毯", color: "#ae4039", shape: "slab" },
}

type Draw = (
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  depth: number,
  variant: number,
) => string | undefined

function kit(name: string, preview: string, draw: Draw): Fill {
  return {
    name,
    preview,
    apply({ part, uvw, params }) {
      if (part.kind !== "box") return
      const [w, h, d] = part.size
      return draw(
        Math.floor(uvw[0] * w),
        Math.floor(uvw[1] * h),
        Math.floor(uvw[2] * d),
        w,
        h,
        d,
        params.variant,
      )
    },
  }
}

export const interiorFills: Fills = {
  // X=-4..-1，Z=-4..0。左梯从南侧上行，最北一排横向贯通，右梯直达楼板标高。
  inFlights: kit("折返木梯", "inOak", (x, y, z, _, pitch) => {
    const rise = Math.ceil(pitch / 2)
    const step = z < 5 - rise ? rise : x < 2 ? 5 - z : 2 * rise + z - 4
    const deck = Math.min(pitch, step)
    if (y + 2 === deck) return "inWood"
    if (y + 1 === deck) return z < 5 - rise || step > pitch ? "inOak" : x < 2 ? "inUp" : "inDown"
  }),
  inSleep: kit("床榻与床头柜", "inQuilt", (x, y, z, w, _h, _d, v) => {
    const edge = x === 0 || x === w - 1
    if (!z) {
      if (!y) return edge ? "inWood" : "inOak"
      if (y === 1 && !edge) return v % 3 === 0 ? "inBooks" : "inDeskTop"
    } else if (edge && z === 1) {
      return !y ? "inChest" : x === 0 ? "inLamp" : "inBlossom"
    } else if (!y && !edge && (w < 5 || x !== 2)) {
      return v % 2 ? (z === 1 ? "inPillow" : "inQuilt") : z === 1 ? "inCloud" : "inRed"
    }
  }),
  inTable: kit("对坐宴席", "inDeskTop", (x, y, z, w, _h, _d, v) => {
    const end = x === 0 || x === w - 1
    if (z === 1) {
      if (!y) return end ? "inWood" : "inDeskTop"
      if (x === 0) return "inLamp"
      if (x === w - 1) return v % 2 ? "inBlossom" : "inFoliage"
      if (x === Math.floor(w / 2)) return v % 5 === 0 ? "inFoliage" : "inCake"
    } else if (!y && !end && x % 2) return z === 0 ? "inChairN" : "inChairS"
  }),
  inWork: kit("书案", "inOak", (x, y, z, w, _h, _d, v) => {
    const end = x === 0 || x === w - 1
    if (!z) {
      if (!y) return end ? "inChest" : "inDeskTop"
      if (x === 0) return "inLamp"
      if (x === w - 1) return v % 2 ? "inBooks" : "inFoliage"
    } else if (!y && !end && x % 2) return "inChairS"
  }),
  inService: kit("接待柜台", "inChest", (x, y, _z, w, _h, _d, v) => {
    if (!y) return x === Math.floor(w / 2) ? "inRegister" : x % 2 ? "inOak" : "inChest"
    if (!x) return "inLamp"
    if (x === w - 1) return v % 2 ? "inFoliage" : "inBlossom"
  }),
  inKitchen: kit("炉台与水槽", "inOven", (x, y, _z, w) => {
    if (!y) return x === 1 ? "inOven" : x === w - 1 ? "inCrock" : x === 0 ? "inChest" : "inOak"
    if (!x) return "inLamp"
    if (x === 2 && w > 3) return "inCake"
  }),
  inIsland: kit("备餐岛台", "inChest", (x, y, z, w) => {
    if (z === 2) return !y && x % 2 ? "inChairS" : undefined
    if (!y) return z ? "inDeskTop" : !x ? "inCrock" : x === w - 1 ? "inChest" : "inWood"
    if (!z && x === w - 1) return "inLamp"
    if (z && x === 1) return "inCake"
    if (!z && x === 1) return "inFoliage"
  }),
  inDisplay: kit("双面陈列台", "inGoods", (x, y, z, w, _h, _d, v) => {
    if (z === 1) {
      const end = !x || x === w - 1
      if (!y) return end ? "inWood" : "inBooks"
      return end ? "inLamp" : (x + v) % 2 ? "inBlossom" : "inFoliage"
    }
    if (x && x < w - 1) return y ? ((x + z / 2 + v) % 2 ? "inGoods" : "inCloth") : "inChest"
  }),
  inOffice: kit("对坐工位", "inOak", (x, y, z, w) => {
    if (z !== 1) return !y && x % 2 ? (z ? "inChairS" : "inChairN") : undefined
    if (!y) return x % 2 ? "inDeskTop" : "inChest"
    if (x % 2 === 0) return !x ? "inLamp" : x === w - 1 ? "inFoliage" : "inBooks"
  }),
  inTea: kit("会客茶座", "inChairS", (x, y, z, w) => {
    if (z !== 1) return !y && x > 0 && x < w - 1 ? (z ? "inChairS" : "inChairN") : undefined
    if (!y) return x && x < w - 1 ? "inDeskTop" : "inOak"
    if (!x) return "inLamp"
    if (x === w - 1) return "inBlossom"
  }),
  inCase: kit("书橱", "inBooks", (x, y, _z, w) => {
    if (x === 0 || x === w - 1) return y === 2 ? "inGlow" : "inWood"
    return y ? "inBooks" : "inChest"
  }),
  inStock: kit("货架", "inChest", (x, y, _z, w, _h, _d, v) => {
    if (!y) return "inChest"
    if (!x) return y === 1 ? "inWood" : "inGlow"
    if (y === 2 && (x % 2 || x === w - 1)) return
    if (x === w - 1 && y === 1) return "inBlossom"
    return ["inGoods", "inCloth", "inBooks"][(v + x) % 3]
  }),
  inPartition: kit("书架隔断", "inOak", (_x, y, z, _w, h, d, v) => {
    if (y === h - 1 || !z) return "inWood"
    if (z === d - 1 || z % 5 === 0) return y === 2 ? "inGlow" : "inWood"
    if ((!y || y === 1) && v % 2) return "inBooks"
    return !y ? "inOak" : "inScreen"
  }),
  inScreenWall: kit("格扇隔间", "inScreen", (x, y, _z, w, h) => {
    const dist = Math.abs(x - (w - 1) / 2)
    if (y === h - 1) return dist < 1 ? "inGlow" : "inWood"
    if (dist < 1.5) return
    if (dist < 2.5 || !x || x === w - 1) return "inWood"
    return !y ? "inOak" : "inScreen"
  }),
  inMat: kit("镶边织毯", "inBlueRug", (x, _y, z, w, _h, d, v) => {
    if ((x === 0 || x === w - 1 || z === 0 || z === d - 1) && (x + z) % 2 === 0) return "inBraid"
    return v % 2 ? "inBlueRug" : "inRedRug"
  }),
}

// 每个象限挑一块完整空地。用连续空列的高度求最大内接矩形，避免把一张床截成两半。
function room(o: Options, east: boolean, south: boolean) {
  const halfX = Math.floor(o.width / 2),
    halfZ = Math.floor(o.depth / 2)
  const left = east ? 3 : -halfX,
    right = east ? halfX : -2
  const front = south ? halfZ : 0,
    back = south ? (o.floor === 1 ? 5 : 3) : -halfZ
  let best: { x: number; z: number; w: number; d: number } | undefined
  const heights = Array<number>(right - left + 2).fill(0)
  for (let z = back; z <= front; z++) {
    const stack: number[] = []
    for (let i = 0; i < heights.length; i++) {
      const x = left + i
      const stair = x >= -5 && x < 0 && z >= -5 && z <= 0
      heights[i] = x <= right && !stair && o.inside(x, z) ? heights[i] + 1 : 0
      while (stack.length && heights[stack.at(-1)!] > heights[i]) {
        const d = heights[stack.pop()!]
        const start = (stack.at(-1) ?? -1) + 1
        const w = i - start
        if (w >= 3 && d >= 3 && (!best || w * d > best.w * best.d))
          best = { x: left + start, z: z - d + 1, w, d }
      }
      stack.push(i)
    }
  }
  return best
}

// 后左、后右、前左、前右。房间朝南北或朝内街开口，前场优先接待，后勤留在后场。
const programs = [
  ["inSleep", "inCase", "inTable", "inService"],
  ["inKitchen", "inTable", "inTable", "inService"],
  ["inStock", "inStock", "inStock", "inService"],
  ["inCase", "inWork", "inWork", "inService"],
  ["inSleep", "inWork", "inTable", "inKitchen"],
]
const upstairs = [
  ["inSleep", "inSleep", "inSleep", "inSleep"],
  ["inKitchen", "inTable", "inTable", "inTable"],
  ["inStock", "inWork", "inStock", "inService"],
  ["inWork", "inCase", "inWork", "inTable"],
  ["inSleep", "inCase", "inWork", "inSleep"],
]

export function interior(o: Options): Node[] {
  const { floor, pitch, seed, kind, top, inside } = o
  if (!Number.isInteger(pitch) || pitch < 5 || pitch > 8) throw Error("室内层高应为 5–8 格")
  const nodes: Node[] = []
  const prefix = "in" + floor + "-"
  if (!top) {
    for (let x = -4; x < 0; x++)
      for (let z = -4; z <= 0; z++) {
        if (!inside(x, z)) throw Error("楼梯需要 X=-4..-1，Z=-4..0 的核心净空")
      }
    nodes.push({
      id: prefix + "stairs",
      name: "折返梯",
      kind: "box",
      center: [-2, 1 + pitch / 2, -1.5],
      size: [4, pitch, 5],
      fill: "inFlights",
    })
  }
  function rail(name: string, x: number, z: number, w: number, d: number) {
    for (let i = x; i < x + w; i++) for (let j = z; j < z + d; j++) if (!inside(i, j)) return
    nodes.push({
      id: prefix + name,
      kind: "box",
      center: [x + w / 2, 1.5, z + d / 2],
      size: [w, 1, d],
      fill: "inRail",
    })
  }
  if (floor || !top) {
    rail("back", -4, -5, 4, 1)
    rail("side", -5, -5, 1, 6)
    if (top) rail("guard", -4, 1, 2, 1)
  }

  const uses = (floor ? upstairs : programs)[kind]
  for (let i = 0; i < 4; i++) {
    const east = i % 2 === 1,
      south = i >= 2
    const box = room(o, east, south)
    if (!box) continue
    const v = seedFor(seed, floor + "/" + i)
    const use = uses[seedFor(seed, "entry") % 2 ? i ^ 1 : i]
    const across = box.d < 5 || (box.w >= 5 && v % 2 === 0)
    const turn = across ? (east ? 3 : 1) : south ? 2 : 0
    const w = across ? box.d : box.w,
      d = across ? box.w : box.d
    const originX = box.x + (turn >= 2 ? box.w : 0)
    const originZ = box.z + (turn === 1 || turn === 2 ? box.d : 0)
    const children: Node[] = []
    function add(slot: string, fill: string, x: number, z: number, a: number, h: number, b: number) {
      children.push({
        id: prefix + i + "-" + slot,
        name: interiorFills[fill].name,
        kind: "box",
        fill,
        center: [x + a / 2, 1 + h / 2, z + b / 2],
        size: [a, h, b],
        params: { variant: v },
      })
    }
    const privacy = w >= 5 && d >= 6 && (use === "inSleep" || (floor > 0 && v % 3 === 0))
    const depth = d - (privacy ? 2 : 0)
    // 一侧接入走廊，另一侧安装带透光格的隔断，留出门口两格以上的进深。
    const sideLeft = across ? east === south : east !== south
    const offset = privacy && sideLeft ? 1 : 0
    const available = privacy ? w - 1 : w
    const length = Math.min(9, available)
    const start = offset + Math.floor((available - length) / 2)
    const body = use === "inSleep" || use === "inTable" ? 3 : use === "inWork" ? 2 : 1
    if (depth >= 5 && w >= 5) add("rug", "inMat", start + 1, 1, length - 2, 1, depth - 2)
    if (privacy) {
      add("screen", "inScreenWall", 0, d - 1, w, pitch - 1, 1)
      add("side", "inPartition", sideLeft ? 0 : w - 1, 0, 1, pitch - 1, d - 1)
    }
    const extra = !privacy && depth >= body + 4
    if (extra) {
      const storage = kind === 2 || use === "inKitchen" ? "inStock" : "inCase"
      add("storage", storage, start, 0, length, 3, 1)
    }
    const rear = extra ? 2 : 0
    const width = use === "inSleep" ? (available >= 5 && v % 3 !== 1 ? 5 : 3) : Math.min(length, 7)
    // 先在中央留出双面可用的陈设和一圈过道。大房间还能在入口一侧加一组桌椅。
    const space = depth - rear - body
    const island = space >= 5 && available >= 5
    const second = use === "inSleep" || kind === 3 ? "inWork" : kind === 2 ? "inStock" : "inTable"
    const size = second === "inTable" ? 3 : second === "inWork" ? 2 : 1
    const front = space >= size + 7 && (!privacy || i < 2)
    const at = island ? rear : rear + Math.floor(space / 2)
    const side = Math.floor((available - width) / 2) + offset
    add("main", use, side, at, width, use === "inCase" || use === "inStock" ? 3 : 2, body)
    if (island) {
      const middle =
        use === "inKitchen"
          ? "inIsland"
          : kind === 2
            ? "inDisplay"
            : kind === 3 || use === "inWork"
              ? "inOffice"
              : kind === 1 || use === "inTable"
                ? "inTable"
                : "inTea"
      const span = Math.min(middle === "inTea" ? 5 : 7, 2 * Math.floor((available - 3) / 2) + 1)
      const gap = front ? space - size - 1 : space
      const z = at + body + Math.floor((gap - 3) / 2)
      add("island", middle, offset + Math.floor((available - span) / 2), z, span, 2, 3)
    }
    if (front) {
      const span = privacy ? Math.min(4, available - 1) : length
      add(
        "front",
        second,
        privacy && !sideLeft ? w - 1 - span : start,
        depth - size - 1,
        span,
        second === "inStock" ? 3 : 2,
        size,
      )
    }
    nodes.push({
      kind: "group",
      id: prefix + "room-" + i,
      name: interiorFills[use].name,
      transform: { translate: [originX, 0, originZ], rotate: turn * 90 },
      children,
    })
  }
  return nodes
}
