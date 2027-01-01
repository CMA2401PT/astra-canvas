import { occupied } from "./waterway.ts"
import type { Palette, Sample } from "astra-canvas"
import {
  banks,
  bed,
  crossing,
  deck,
  east,
  edge,
  flowerSpan,
  house,
  quay,
  sill,
  south,
  stage,
  stageX,
  stageZ,
  stairFoot,
  west,
  wharfX,
  wharfZ,
} from "./plan.ts"

export const stone: Palette = {
  bed: { name: "沉碧", color: "#16363e" },
  pool: { name: "深潭", color: "#16616a", pattern: "water", opacity: 0.75 },
  jade: { name: "青江", color: "#329393", pattern: "water", opacity: 0.84 },
  glint: { name: "浮光", color: "#6dc4b8", pattern: "water", opacity: 0.78 },
  ripple: { name: "涟漪", color: "#4aaaa6", pattern: "water", opacity: 0.82 },
  moss: { name: "青苔", color: "#517356", pattern: "leaf" },
  turf: { name: "芳草", color: "#749653", pattern: "leaf" },
  ink: { name: "墨玉", color: "#293b46", pattern: "tile" },
  ledge: { name: "山石", color: "#526473", pattern: "brick", texture: 0.22 },
  crag: { name: "峰岩", color: "#748187", texture: 0.5 },
  dark: { name: "板岩", color: "#48565d", pattern: "brick" },
  granite: { name: "花岗石", color: "#797f82", pattern: "brick" },
  pale: { name: "月白", color: "#dfdbce", pattern: "tile" },
  kerb: { name: "栏石", color: "#bec3bb", pattern: "brick" },
  grey: { name: "青石板", color: "#989e9d", pattern: "tile" },
  paper: { name: "米砖", color: "#cdc6b5", pattern: "tile" },
  tile: { name: "暖砖", color: "#beb5a7", pattern: "tile" },
  copper: { name: "铜绿嵌线", color: "#4a827d", pattern: "metal" },
  gilt: { name: "铜嵌线", color: "#dfa452", pattern: "metal" },
  cinnabar: { name: "朱砂砖", color: "#9b3b2b" },
  wood: { name: "缆桩", color: "#583729", pattern: "grain" },
  cap: { name: "抱石", color: "#dad2bb", shape: "slab" },
  lamp: { name: "灯火", color: "#ffce73", glow: 0.8 },
  mist: { name: "碎银", color: "#b9ebe3", pattern: "water", opacity: 0.88 },
}

// 切角的底座，侧立面一道金丝；远山在此边界内落地。
function margin(x: number, z: number, north: number) {
  const a = edge - Math.abs(x)
  return Math.min(a, south - z, z - north, a + south - z - 10, a + z - north - 18)
}

// 舞台下为挑入河里的石矶，北岸内挖一湾。桥头台阶、闸槛和台脚分别留槽。
function shore(x: number, north: boolean) {
  if (Math.abs(x) <= (crossing.depth - 1) / 2) return crossing.half + 1
  if (north && Math.abs(x - wharfX) < house.a + 1) return -wharfZ + house.b
  if (!north) {
    const s = Math.abs(x - stageX) - stage.a
    if (s <= 2) return stageZ - stage.b - 2 + Math.max(0, s)
  }
  if (Math.abs(x - west) <= 3) return sill.r + 4
  if (Math.abs(x - east) <= 7 || Math.abs(x - west) <= 7) return banks
  if (north && x < -68) return banks + Math.min(2, Math.max(0, 82 + x))
  if (!north && x > 72) return banks + Math.min(2, x - 72)
  return banks
}

// 两边错开下船阶，每级两格，最后两格为齐水石埠。
const northSteps = [-50, 19, 76],
  southSteps = [-73, 23, 44, 89]
function landing(x: number, north: boolean) {
  return (north ? northSteps : southSteps).some((c) => Math.abs(x - c) <= 4)
}

function water(x: number, y: number, z: number) {
  if (y === bed) return "bed"
  if (y < 0) return "pool"
  if (y > 0) return
  const wave = x + 2 * Math.floor(Math.sin(z * 0.8) * 3) + 13 * z + 6 * Math.floor(z / 4)
  if (Math.abs(wave % 31) <= 1) return Math.abs(z % 3) === 0 ? "glint" : "ripple"
  return (x + 3 * z) % 17 === 0 ? "ripple" : "jade"
}

function paving(x: number, z: number, edge: number, roll: number) {
  const a = Math.abs(x),
    v = Math.abs(z)
  if (!edge || edge === 3) return "ink"
  if (edge === 1) return "gilt"
  if (edge === 2) return "pale"
  // 广场的重瓣团花与山门台前遥相呼应。
  const r = Math.round(Math.hypot(x, z - 42))
  if (r <= 8) {
    if (r === 8 || r < 2) return "gilt"
    if (r === 7) return "ink"
    const petal = Math.cos(8 * Math.atan2(x, z - 42))
    return r <= 4.6 + 1.9 * petal ? (r < 3 ? "cinnabar" : "copper") : "pale"
  }
  const lane = z > 0 ? 28 : 24
  const t = Math.min(a, Math.abs(v - lane))
  if (t === 5) return "pale"
  if (t === 6) return (x + z) % 5 === 0 ? "gilt" : "copper"
  if (t < 5) return (x - z) % 6 === 0 || roll < 0.12 ? "paper" : "pale"
  if (x % 9 === 0 && z % 9 === 0) return "copper"
  if (!(x % 9) || !(z % 9)) return "grey"
  return roll < 0.23 ? "tile" : "paper"
}

export function basin({ local, params, random }: Sample) {
  const { north, rail, run } = params
  const [x, y, z] = local.map(Math.floor)
  const edge = margin(x, z, north)
  if (edge < 0) return
  const a = Math.abs(x),
    v = Math.abs(z),
    n = z < 0
  if (occupied(params, x, y, z)) return
  if (v === flowerSpan.l && Math.abs(x - east) <= flowerSpan.w && y < quay) return y === bed ? "bed" : "dark"
  if (a <= rail && z <= stairFoot && z >= stairFoot - run && y >= quay) return
  const lockX = Math.abs(x - west)
  if (x < -60 && z < -48 && y >= 1) {
    const r = pond(x, z)
    if (r < 1) return water(x, y - quay, z)
    if (r < 1.18 && y === quay) return random() < 0.56 ? "moss" : "ledge"
  }
  const d = v - shore(x, n)
  const stepped = landing(x, n) && d >= -5
  if (d < 0 && !stepped) return water(x, y, z)
  const top = stepped ? Math.min(quay, Math.floor((d + 5) / 2)) : quay
  if (y > top) {
    if (stepped || d || a <= 10 || Math.abs(x - east) < 7 || lockX <= 7) return
    if ((n && Math.abs(x - wharfX) <= deck.a + 1) || (!n && Math.abs(x - stageX) <= stage.a + 3)) return
    if (x % 6 === 0) return y === quay + 1 ? "wood" : y === quay + 2 ? "lamp" : "cap"
    return y === quay + 1 ? "cap" : undefined
  }
  if (y === top) {
    if (stepped && d <= 1) return d % 2 === 0 ? "kerb" : "pale"
    if (d <= 1) return d === 1 ? "copper" : "pale"
    return paving(x, z, edge, random())
  }
  if (!edge) return y === bed || y === 1 ? "ink" : y === -3 ? "gilt" : "dark"
  if (d === 0 && x % 6 === 0) return y === 1 ? "gilt" : "dark"
  return y === top - 1 ? "dark" : y === bed ? "bed" : y <= 0 ? "ledge" : "granite"
}

// 西北叠石用多个有棱的山头叠合。瀑口从两峰之间出水，山脚围出莲池。
export const grove = [
  [-94, -86, 18, 0],
  [-85, -95, 16, 0],
  [-93, -70, 22, 1],
  [-99, -58, 12, 0],
  [-65, -90, 22, 1],
  [-61, -75, 18, 0],
  [-54, -98, 15, 0],
  [-52, -62, 14, 1],
  [54, -98, 17, 1],
  [69, -99, 20, 0],
  [82, -99, 17, 1],
  [97, -82, 18, 0],
]
function pond(x: number, z: number) {
  return Math.hypot((x + 77) / 13, (z + 59) / 10) + Math.sin(x * 0.55 + z * 0.31) * 0.06
}

const hills = [
  [-91, -88, 14, 19, 36],
  [-80, -95, 17, 17, 49],
  [-68, -85, 18, 21, 32],
  [-56, -94, 10, 16, 24],
  [-96, -72, 10, 19, 18],
  [-54, -70, 10, 17, 13],
  [57, -100, 12, 12, 16],
  [81, -101, 18, 12, 23],
  [99, -80, 8, 16, 13],
]
export function summit(x: number, z: number, north: number) {
  const outerEdge = margin(x, z, north)
  const innerMargin = Math.min(Math.abs(x) - 45, 105 - Math.abs(x), -50 - z)
  const boxEdge = Math.min(outerEdge, innerMargin)
  if (boxEdge < 1) return quay
  if (x < -60 && z > -70 && pond(x, z) < 1.04) return quay
  // 每株老树根下削一方平石，三格见方，不让斜坡穿过树干。
  for (const [cx, cz] of grove) {
    if (Math.abs(cx - x) <= 1 && Math.abs(cz - z) <= 1) {
      x = cx
      z = cz
      break
    }
  }
  if (x >= -83 && x <= -78 && z >= -92 && z <= -68) return falls(z) - 1
  let height = 0
  for (const [cx, cz, rx, rz, h] of hills) {
    const u = Math.abs(x - cx) / rx,
      v = Math.abs(z - cz) / rz
    if (u >= 1 || v >= 1) continue
    const d = Math.max(u, v, (u + v) * 0.69)
    height = Math.max(height, h * (1 - d ** 2))
  }
  if (!height) return quay
  const ridge = Math.sin(0.46 * x + z * 0.13) + Math.cos(z * 0.52)
  const taper = Math.min(outerEdge * 4, Math.max(1, innerMargin * 2.6))
  return quay + Math.min(Math.round(taper), Math.max(0, Math.round(height + 1.7 * ridge)))
}

// 三叠瀑布。台阶间以整列水补齐落差，最下一叠接入池面。
const falls = (z: number) => (z < -86 ? 39 : z < -83 ? 38 : z < -78 ? 19 : z < -75 ? 17 : z < -70 ? 8 : 4)

export function peaks({ local, params: { north }, random }: Sample) {
  const [x, y, z] = local.map(Math.floor)
  const h = summit(x, z, north)
  if (x >= -83 && x <= -78 && z >= -92 && z <= -68 && y > h && y <= falls(Math.max(z - 1, -92))) {
    if (x === -81 && z > -85 && z < -71 && y > h + 1) return
    if (y <= h + 2 && random() > 0.4) return "mist"
    return (x + 84) % 4 === 0 || random(1) > 0.85 ? "glint" : "ripple"
  }
  if (y > h) return
  const m = Math.max(0, 1 + Math.sin(0.6 * x - z * 0.26))
  if (y === h) return random() < 0.72 ? "moss" : "turf"
  if (h - y < 3 && m > 1.1) return "moss"
  if ((y + Math.floor(m * 2)) % 9 < 2) return "dark"
  return m > 0.6 ? "ledge" : "crag"
}
