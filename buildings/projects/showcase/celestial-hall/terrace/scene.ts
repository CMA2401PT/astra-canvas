import { defineBuilding, type Node, type Sample } from "astra-canvas"
import { finish, stone } from "../stone.ts"

// 标高均为铺地顶面。莲岛的两层石底嵌入外池，池面比步道低两格。
export const lower = 8, pool = 134, pondRadius = 46, islandRadius = 35
export const hallX = -118, hallZ = 34, hallLevel = 12, wingLevel = 10
// 西台南沿与圆厅翼台北沿的切角之间，完整相交的一段是 X = -145..-111。
const forumAxis = -128, forumHalf = 17

function dial(x: number, z: number, night: number) {
  const { tile, shade, lamp, ashlar } = finish(night)
  const r = Math.round(Math.hypot(x, z))
  const theta = Math.atan2(x, z)
  const spoke = Math.abs(Math.sin(4 * theta)) * r / 4
  const tick = Math.abs(Math.sin(24 * theta)) * r / 24
  if (r === 12 || r === 16 || r === 29 || r === 36) return "gold"
  if (r < 12) return tile
  if (r < 29) {
    if (spoke < 0.8) return r % 6 ? "gold" : lamp
    if (spoke * 3 + r < 32) return shade
    if (r === 27 && tick < 0.5) return lamp
    return r < 16 ? "lapis" : ashlar
  }
  if (r < 36) return tick < 0.45 && r <= 32 ? "brass" : "lapis"
  return spoke < 1 ? "gold" : spoke < 5 ? tile : ashlar
}

// 负值在轮廓之内。外沿砌筑三层厚实封闭裙边，内腹纵横地梁承托台面。
function ashlarWall(x: number, y: number, z: number, edge: number, top: number, night: number) {
  if (y > top || edge > (y < 2 ? 2 : 0)) return
  const { ashlar, bevel, shade, tile, lamp } = finish(night)
  const course = Math.abs(x + z) % 12
  if (y < top) {
    if (edge < -3) {
      if (y >= top - 2 || y <= -5) return y <= -5 ? "basalt" : "slate"
      if (x % 20 && z % 20) return
      return "basalt"
    }
    if (y < 1) return y < -2 || course < 4 ? "basalt" : "cliff"
    if (y === 1 || y === top - 1) return "brass"
    if (y === 2 || y === top - 2) return ashlar
    if (course < 2) return y === top - 3 ? lamp : bevel
    return shade
  }
  if (edge === 0) return !course ? lamp : tile
  if (edge === -1 || edge === -5) return "gold"
  return ashlar
}

function clipped(x: number, z: number, a: number, b: number, cut: number) {
  return Math.max(x - a, z - b, x + z - (a + b - cut))
}

function peninsula({ local, params: { night } }: Sample) {
  const x = Math.floor(local[0]) - hallX, y = Math.floor(local[1]), z = Math.floor(local[2]) - hallZ
  const u = Math.abs(x), v = Math.abs(z)
  const edge = Math.min(
    clipped(u, v, 64, 64, 37),
    clipped(Math.abs(x + 73), v, 18, 22, 9),
  )
  if (y < hallLevel - 1 || edge >= -5) return ashlarWall(x, y, z, edge, hallLevel - 1, night)
  return dial(x < -56 ? x + 76 : x, z, night)
}

function wing({ local, params: { night, east } }: Sample) {
  const x = Math.floor(local[0]), y = Math.floor(local[1]), z = Math.floor(local[2])
  const dx = x - (east ? 146 : -152), dz = z - (east ? 153 : 162)
  const edge = clipped(Math.abs(dx), Math.abs(dz), east ? 40 : 54, east ? 41 : 50, 13)
  if (y < wingLevel - 1 || edge >= -5) return ashlarWall(dx, y, dz, edge, wingLevel - 1, night)
  if (east) return dial(dx, z - 154, night)
  if (x > -131 && z > 152) return dial(x + 112, z - 174, night)
  return dial(x + 158, z - 148, night)
}

function steps({ local, params: { night, dock } }: Sample) {
  const x = Math.abs(Math.floor(local[0]) - (dock ? 0 : forumAxis)), y = Math.floor(local[1]), z = Math.floor(local[2])
  const margin = (dock ? 36 : forumHalf) - x
  const top = dock ? Math.max(0, Math.floor((239 - z) / 2)) : z < 103 ? 11 : z < 107 ? 10 : 9
  if (y > top) return
  const { ashlar, tile, lamp, shade } = finish(night)
  if (y < top - 1) {
    // 两侧垂带与底边封实裙墙，消除斜向观察时的镂空梁肋穿帮
    if (margin > 2 && y > -4 && x % 12 && z < 238 && z > 99) return
    return y < 1 ? "basalt" : "slate"
  }
  if (margin === 0) return y === top && z % 4 === 1 ? lamp : shade
  if (margin === 1 || margin === 5 || x === 5) return "gold"
  return margin < 5 ? tile : x < 5 ? "lapis" : ashlar
}

function court({ local, params: { night } }: Sample) {
  const x = Math.abs(Math.floor(local[0])), y = Math.floor(local[1]), z = Math.floor(local[2])
  const edge = clipped(x, Math.abs(z - 150), 88, 74, 20)
  if (edge >= -5) return ashlarWall(x, y, z, edge, lower - 1, night)
  const v = Math.abs(z - pool), r = Math.hypot(x, v), ring = Math.round(r)
  if (r <= pondRadius) {
    if (y < 3) return y === 2 || ring >= pondRadius - 2 || !(x % 16) || !(v % 16) ? "slate" : undefined
    if (y === 3) return "azure"
    if (r <= islandRadius) return
    if (y === 4) return ring === 38 || ring === 44 ? "moon" : (x + v) % 9 ? "azure" : "jade"
    if (y === 5) return ring === 45 || (ring === 36 && (x + v) % 5 === 0) ? "foam" : "sea"
    return
  }
  if (y < lower - 1) return ashlarWall(x, y, z, Math.max(edge, pondRadius - ring), lower - 1, night)
  const { tile, shade, lamp, ashlar, bevel } = finish(night)
  if (ring <= 57) {
    const a = Math.atan2(x, v)
    const point = Math.abs(Math.sin(8 * a)) * r / 8
    const mark = Math.abs(Math.sin(32 * a)) * r / 32
    if (ring === 47 || ring === 54 || ring === 57) return "gold"
    if (ring === 48) return tile
    if (ring < 54) return mark < 0.5 ? (point < 1 ? lamp : "brass") : "lapis"
    return ashlar
  }
  const meridian = Math.min(Math.abs(x - 6), Math.abs(x - 21), Math.abs(x - 78), Math.abs(v - 38))
  if (!meridian) return (x + v) % 16 ? "gold" : lamp
  if (meridian === 1) return shade
  if (x < 6) return "lapis"
  const u = Math.abs((x % 24) - 12), w = Math.abs((v % 24) - 12)
  const star = Math.max(u, w) + 2 * Math.min(u, w)
  if (star < 2) return "gold"
  if (star < 7) return ashlar
  if (u + w === 12) return bevel
  if (u + w === 11) return tile
  return u + w < 11 ? "slate" : "ink"
}

export default defineBuilding({
  name: "天衡 · 水镜与子午台",
  environment: "ink",
  params: { night: 0 },
  palette: stone,
  fills: {
    paving: { name: "镜池与星盘", preview: "slate", apply: court },
    headland: { name: "西岬与八角护岸", preview: "pearl", apply: peninsula },
    wing: { name: "观测庭与星台", preview: "pearl", apply: wing },
    steps: { name: "临水仪阶", preview: "jade", apply: steps },
  },
  build({ params: { night } }) {
    const nodes: Node[] = []
    function deck(id: string, fill: string, x: number, z: number, w: number, d: number, level: number, params = {}) {
      nodes.push({
        id, kind: "box", fill, params: { night, ...params },
        center: [x + 0.5, (level - 7) / 2, z + 0.5], size: [w, level + 7, d],
      })
    }
    deck("west", "headland", hallX - 13.5, hallZ, 160, 133, hallLevel)
    deck("forum", "wing", -152, 162, 113, 105, wingLevel, { east: 0 })
    deck("observatory", "wing", 146, 153, 85, 87, wingLevel, { east: 1 })
    deck("south", "paving", 0, 150, 181, 153, lower)
    deck("forum-stairs", "steps", forumAxis, 105, 2 * forumHalf + 1, 13, hallLevel, { dock: 0 })
    deck("pier", "steps", 0, 232.5, 73, 16, lower, { dock: 1 })
    return nodes
  },
})
