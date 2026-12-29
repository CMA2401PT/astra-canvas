import { type BuildContext, type Node, type Sample } from "astra-canvas"
import roof from "../../../parts/chinese/jade-roof/scene.ts"
import source from "./profiles.ts"

// 两道重合的长屋脊支在同一组台基上。保持样本两脊间距与单片屋面深度的比，
// 把整条城门的长度量化为开间数，让两端垂脊落在边柱之外。
export function gatePlan(bays: number) {
  const [front, back] = source.building_5.strips
  const half = 5 * bays + 6
  const scale = (2 * half + 1) / front.width
  const run = Math.round(((back.z - front.z) * scale) / 2)
  const depth = 2 * run + 1
  const rise = Math.round((front.top - front.eave) * scale * 0.55)
  return { half, width: half * 2 + 1, depth, run, rise, span: Math.floor(half * 0.56) }
}

export function gatehouse({ local, params: { half, run, span }, random }: Sample) {
  const [u, y, v] = local.map(Math.floor)
  const x = Math.abs(u),
    z = Math.abs(v)
  const a = half - 6,
    b = 2 * run - 5
  const edge = Math.min(a - x, b - z)
  const side = x > span / 2
  const opening = side ? Math.abs(x - span) : x,
    r = side ? 4 : 6
  const arch = Math.hypot(opening, Math.max(0, y - (side ? 5 : 7)))
  if (y < 17) {
    if (edge < 0) {
      // 券脸逐层挑出，抱柱沿三道券的间隙排布，门宽改变时也不侵占通道。
      if (z > b && z <= b + 3 && x <= a && y > 0) {
        const relief = z - b
        const post = Math.min(Math.abs(x - Math.round(span / 2) - 1), Math.abs(a - x - 2))
        if (arch >= r && arch < r + 2 && relief === 1) return arch < r + 1 ? "brass" : "cedar"
        if (arch >= r + 1 && post <= 1) {
          if (y <= 2) return y === 1 ? "graphite" : "limestone"
          if (y <= 11) return y === 3 || y === 11 ? "brass" : "clay"
        }
        if (arch >= r + 1 && y >= 12) {
          if (y === 16) return "brass"
          if (y === 15) return "cedar"
          if (x % 5 <= y - 12 || relief === 1) return y === 12 ? "gold" : y === 13 ? "patina" : "wood"
        }
      }
      if (edge === -1 && y >= 2 && y <= 14 && arch >= r + 2) {
        if (y === 13 || y === 14) return "cedar"
        if (y === 12) return (x + z) % 4 ? "patina" : "brass"
        if ((x === a - 1 || x === a - 2 || x === a - 3) && z > b)
          return y === 2 || y === 11 ? "brass" : "clay"
      }
      return
    }
    if (arch < r && y > 0) return
    if (!y) return opening <= r ? "marble" : "slate"
    if (arch < r + 2) return edge < 3 ? "limestone" : "silver"
    if (edge > 3) return
    if (y <= 1 || y === 15) return "graphite"
    if (y === 16) return "limestone"
    if (y === 14) return "cedar"
    if (!edge && y > 2 && y < 11 && opening > r + 3) return x % 5 === 0 ? "granite" : "clay"
    if (!edge && x % 10 === 0) return "granite"
    return random() < 0.13 ? "rock" : "slate"
  }
  if (y === 17 && edge >= -2) return edge < 1 ? "limestone" : "wood"
  if (edge === -2 && y < 20) return (x + z) % 5 ? "rail" : "limestone"
  if (y >= 30) return
  if (z >= b - 1 && z <= b + 3 && x <= a && y >= 23) {
    const d = Math.abs((x % 10) - 5)
    if (y === 29) return "cedar"
    if (y === 28) return "brass"
    if (d >= 27 - y && z - b <= y - 24) return y % 2 ? "patina" : "cedar"
    if (!d && z === b && y >= 24) return y === 25 ? "light" : "clay"
  }
  const post = x % 10 <= 1 && (z === b - 2 || z === b - 3 || z < 2)
  if (post && x <= a) return y === 18 ? "silver" : y === 26 ? "gold" : "clay"
  if (y >= 26) {
    const reach = 29 - y
    if (edge < reach - 4) return
    if (y === 29) return "wood"
    if (y === 28) return edge === -3 ? "gold" : "clay"
    if (edge < 0) return x % 5 === 0 || z % 5 === 0 ? "brass" : undefined
    if (!edge) return "patina"
    if (y === 26 && z === b - 1 && x % 10 === 5) return "light"
    return
  }
  if (edge < 1) return
  if (edge === 6) {
    if (y === 18 || y === 25) return "clay"
    if (y === 19 || y === 24) return "ebony"
    if (x % 5 === 0 || z % 5 === 0) return "wood"
    return (x + z) % 2 ? "light" : "lattice"
  }
  if (edge === 5 && y === 23 && x % 3 === 0) return "brass"
}

// 脊上三组小阁，正中高，两侧收小。窗背伸入主坡，遮住檐间接缝。
export function dormer({ local, params: { a, h } }: Sample) {
  const x = Math.abs(Math.floor(local[0])),
    y = Math.floor(local[1]),
    z = Math.abs(Math.floor(local[2]))
  const edge = Math.min(a - x, 4 - z)
  if (edge < 0 && y < h - 2) return
  if (y === h - 1) return "cedar"
  if (y === h - 2) return (x + z) % 3 ? "patina" : "gold"
  if (edge > 0) return "wood"
  if (x === a || !x || x % 4 === 0) return "clay"
  if (y < h - 6) return "cedar"
  if (y === h - 6 || y === h - 3) return "brass"
  return x % 2 ? "lattice" : "light"
}

export function gate(ctx: BuildContext, bays: number) {
  const p = gatePlan(bays)
  const nodes: Node[] = [
    {
      id: "arches",
      kind: "box",
      fill: "gate",
      center: [0.5, 15, 0.5],
      size: [p.width, 30, p.run * 4 + 1],
      params: p,
    },
  ]
  for (const s of [-1, 1]) {
    nodes.push(
      ctx.place("ridge-" + s, roof, {
        params: { width: p.width, depth: p.depth, rise: p.rise, flare: 5, finial: 1 },
        transform: { translate: [0, 30, s * p.run] },
      }),
    )
    // 收在主檐投影内，扩展门楼时小阁仍对准券洞。
    for (const x of [-p.span, 0, p.span]) {
      const a = Math.min(x ? 6 : 8, Math.floor(p.span / 2) - 3)
      const z = s * (2 * p.run - 7)
      const h = Math.floor(p.rise * 0.55) + (x ? 1 : 4)
      const id = "gable-" + s + "-" + x
      nodes.push({
        id,
        kind: "box",
        fill: "dormer",
        params: { a, h },
        center: [0.5, h / 2, 0.5],
        size: [a * 2 + 3, h, 11],
        transform: { translate: [x, 31, z] },
      })
      nodes.push(
        ctx.place(id + "-roof", roof, {
          params: { width: a * 2 + 7, depth: 15, rise: x ? 6 : 8, flare: 3 },
          transform: { translate: [x, 31 + h, z] },
        }),
      )
    }
  }
  return nodes
}
