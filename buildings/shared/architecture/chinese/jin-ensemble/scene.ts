import { defineBuilding, seedFor, type Node } from "astra-canvas"
import palace, { palacePlan } from "../jin-palace/scene.ts"
import house from "../jin-house/scene.ts"
import walk from "../../../parts/chinese/jin-walk/scene.ts"
import roof from "../../../parts/chinese/jade-roof/scene.ts"
import { gate, gatehouse, gatePlan, dormer } from "./gate.ts"
import profiles from "./profiles.ts"

const defaults = { form: 0, gap: 0, mirror: 0, peak: 0, bays: 7, tone: 0 }
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, Math.round(n)))

function ensembleParams(options: Partial<typeof defaults>) {
  const p = { ...defaults, ...options }
  return {
    form: clamp(p.form, 0, 2),
    mirror: +!!p.mirror,
    gap: clamp(p.gap, 0, 36),
    peak: p.peak ? clamp(p.peak, 3, 4) : 0,
    tone: clamp(p.tone, 0, 2),
    bays: 5 + 2 * clamp((p.bays - 5) / 2, 0, 3),
  }
}

// 只拿高处瓦面的中心和层序。尺寸、柱网和门洞由本次生成的楼重新决定。
// 第一式以折角为原点，第二式以两塔间的转折台为原点。
export function ensemblePlan(seed: number, options: Partial<typeof defaults> = {}) {
  const p = ensembleParams(options)
  const { form, gap, bays } = p
  const turn = p.mirror ? -1 : 1
  const peak = p.peak || (form === 0 ? 3 : 4)
  const halls: {
    id: string
    x: number
    z: number
    seed: number
    params: Record<string, number>
    width: number
    depth: number
    height: number
  }[] = []
  function hall(id: string, x: number, z: number, bays: number, floors: number, cross = 0) {
    const local = seedFor(seed, id)
    const style = id === "pivot" ? 2 : id === "rear" ? 0 : -1
    const params = { bays, floors, tone: p.tone, links: +(form === 1), cross, style }
    const { width, depth, height } = palacePlan(local, params)
    halls.push({ id, x: turn * x, z, seed: local, params, width, depth, height })
  }
  if (form === 0) {
    const [high, rear, corner] = profiles.building_1.stacks
    hall("pivot", 0, 0, 5, 2, 1)
    hall("throne", high.x - corner.x - gap, high.z - corner.z, 5, peak, 1)
    hall("rear", rear.x - corner.x, rear.z - corner.z - gap, 3, peak - 1)
  } else if (form === 1) {
    const [rear, front] = profiles.building_8.stacks
    const span = front.z - rear.z + gap,
      skew = front.x - rear.x
    hall("north", -Math.floor(skew / 2), -Math.floor(span / 2), 3, peak)
    hall("south", Math.ceil(skew / 2), Math.ceil(span / 2), 3, peak - 1)
  }
  const g = gatePlan(bays)
  const west = form === 2 ? -g.half : Math.min(...halls.map((h) => h.x - Math.floor(h.width / 2)))
  const east = form === 2 ? g.half : Math.max(...halls.map((h) => h.x + Math.floor(h.width / 2)))
  const north = form === 2 ? -g.run * 2 : Math.min(...halls.map((h) => h.z - Math.floor(h.depth / 2)))
  const south = form === 2 ? g.run * 2 : Math.max(...halls.map((h) => h.z + Math.floor(h.depth / 2)))
  return { form, halls, gap, west, east, north, south, bays }
}

export default defineBuilding({
  name: "锦阙 · 连殿与双塔",
  seed: 23,
  params: defaults,
  normalize(params): Record<string, number> {
    const { form, gap, bays, peak, mirror, tone } = ensembleParams(params)
    // 城门不用楼间距，折殿和双塔也不按城门柱距排布。
    return form === 2 ? { form, bays } : { form, gap, peak, mirror, tone }
  },
  fills: {
    court: {
      name: "海棠花心铺地",
      preview: "silver",
      apply({ local, params: { cx, cz, west, east, north, south } }) {
        const [x, , z] = local.map(Math.floor)
        const edge = Math.min(x - west, east - x, z - north, south - z)
        if (edge === 5 || edge === 9) return "graphite"
        if (edge < 9) return "limestone"
        const dx = Math.abs(x - cx),
          dz = Math.abs(z - cz)
        const r = Math.round(Math.hypot(dx, dz))
        if (r === 14 || r === 11) return "slate"
        if (r === 13 || r <= 2) return "brass"
        if (r < 11) {
          const petal = Math.round(7 + 2.5 * Math.cos(8 * Math.atan2(dx, dz)))
          return r > petal ? "marble" : r === petal ? "graphite" : "patina"
        }
        return dx % 9 && dz % 9 ? "silver" : "marble"
      },
    },
    dormer: { name: "脊上小阁", preview: "clay", apply: dormer },
    gate: { name: "三券城门与长楼", preview: "clay", apply: gatehouse },
    turn: {
      name: "转折台",
      preview: "ebony",
      apply({ local, params: { half, offset } }) {
        const [x, y, z] = local.map(Math.floor)
        const edge = Math.abs(x) === half || Math.abs(z) === 5
        if (y < 0) return edge && y === -1 ? "gold" : y === -1 || x % 4 === 0 ? "wood" : undefined
        if (!y) return edge ? "ebony" : "oak"
        if (Math.abs(x) === half && Math.abs(z) === 5) return y >= 9 ? "gold" : "clay"
        if (y === 10) return "wood"
        if (edge && y <= 2 && Math.abs(x) > offset + 2) return y === 2 ? "brass" : "rail"
      },
    },
  },
  build(ctx) {
    const { place, seed, params: p } = ctx
    const { form, halls, bays, west, east, north, south } = ensemblePlan(seed, p)
    if (form === 2) return gate(ctx, bays)
    const nodes: Node[] = halls.map(({ id, x, z, seed, params }) =>
      place(id, palace, { seed, params, transform: { translate: [x, 0, z] } }),
    )
    function deck(id: string, x: number, y: number, a: number, b: number, width: number) {
      if (a > b) return
      nodes.push({
        id,
        kind: "box",
        fill: "oak",
        size: [width, 1, b - a + 1],
        center: [x + 0.5, y + 0.5, (a + b + 1) / 2],
      })
    }
    // 两端分开接楼，中间用一座小亭吸收原图的错轴，避免整条桥斜穿墙面。
    if (form === 1) {
      const upper = palacePlan(halls[0].seed, halls[0].params).floorY[1]
      const offset = Math.max(...halls.map((h) => Math.abs(h.x))),
        half = offset + 5
      for (const y of [0, upper]) {
        const prefix = y ? "" : "lower-"
        for (const { x, z, id } of halls) {
          const s = Math.sign(z),
            length = 2 * Math.floor((Math.abs(z) - 29) / 2) + 1
          const a = s * 6,
            b = s * (length + 5)
          nodes.push(
            place(prefix + "arm-" + id, walk, {
              seed: seedFor(seed, id + "/bridge"),
              params: { kind: y ? 3 : 1, gate: y ? 0 : 1, length },
              transform: { translate: [x, y, (a + b) / 2 + 1], rotate: 90 },
            }),
          )
          const c = z - s * 16
          deck(prefix + "landing-" + id, x, y, Math.min(b, c), Math.max(b, c), 7)
        }
        nodes.push({
          id: prefix + "landing",
          kind: "box",
          fill: "turn",
          size: [2 * half + 1, y ? 14 : 11, 11],
          center: [0.5, y ? 4 : 5.5, 0.5],
          params: { half, offset },
          transform: { translate: [0, y, 0] },
        })
        nodes.push(
          place(prefix + "lantern-roof", roof, {
            params: { width: 2 * half + 7, depth: 17, rise: 8 },
            transform: { translate: [0, y + 11, 0] },
          }),
        )
      }
    } else {
      const [pivot, high, rear] = halls
      nodes.unshift({
        id: "court",
        kind: "box",
        fill: "court",
        params: { west, east, north, south, cx: Math.round(high.x / 2), cz: Math.round(rear.z / 2) },
        size: [east - west - 9, 1, south - north - 9],
        center: [(west + east + 1) / 2, 0.5, (north + south + 1) / 2],
      })
      const length = 2 * Math.floor((pivot.z - rear.z - 49) / 2) + 1
      nodes.push(
        place("spine", walk, {
          params: { kind: 1, length, gate: 1 },
          transform: { translate: [0, 0, Math.floor(rear.z / 2) + 1], rotate: 90 },
        }),
      )
      deck("front-link", 0, 0, -25, -10, 7)
      deck("back-link", 0, 0, rear.z + 10, rear.z + 25, 7)
      // 两门不正对。折成三段铺地，各自先走到柱廊之外。
      const right = Math.max(pivot.x, high.x)
      const left = Math.min(pivot.x, high.x)
      const middle = (left + right) / 2
      for (const { x, z, id } of [pivot, high]) {
        const a = x === left ? x + 18 : middle - 3,
          b = x === left ? middle + 3 : x - 18
        nodes.push({
          id: "path-" + id,
          kind: "box",
          fill: "marble",
          size: [b - a + 1, 1, 7],
          center: [(a + b + 1) / 2, 0.5, z + 0.5],
        })
      }
      deck("elbow", Math.round(middle), 0, 0, high.z, 7)
      // 屋面围出一方小天井。侧屋取 B1 西北低檐的前后关系，横向收进台基。
      const low = profiles.building_1.stacks[4]
      const wing = high.x + Math.sign(high.x) * 7
      const z0 = rear.z + Math.round(low.z - profiles.building_1.stacks[1].z)
      nodes.push(
        place("annex", house, {
          seed: seedFor(seed, "annex"),
          params: { width: 41, depth: 33, kind: 0, floors: 2, form: 2, tone: 0 },
          transform: { translate: [wing, 0, z0] },
        }),
      )
      const from = z0 + 16,
        to = high.z - 24
      const westLength = 2 * Math.floor((to - from) / 2) + 1
      nodes.push(
        place("return", walk, {
          params: { kind: 1, length: westLength, gate: 1 },
          transform: { translate: [wing, 0, from + (westLength - 1) / 2 + 1], rotate: 90 },
        }),
      )
      const width = 2 * Math.floor((Math.abs(high.x) - 23) / 2) + 1
      nodes.push(
        place("forecourt", walk, {
          params: { kind: 1, length: width, gate: 1 },
          transform: { translate: [Math.round(middle), 0, 26] },
        }),
      )
    }
    return nodes
  },
})
