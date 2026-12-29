import { defineBuilding, seedFor, type Node, type Transform } from "astra-canvas"
import house from "../jin-house/scene.ts"
import walk from "../../../parts/chinese/jin-walk/scene.ts"
import tree from "../../../nature/trees/cloud-tree/scene.ts"

// 围绕中心格而非格角旋转。建筑正面默认朝南。
export function face(x: number, y: number, z: number, rotate = 0): Transform {
  return {
    rotate,
    translate: [x + Number(rotate === -90 || rotate === 180), y, z + Number(rotate === 90 || rotate === 180)],
  }
}
const defaults = { width: 95, depth: 77, market: 0, spring: 1, peak: 3 }
const odd = (n: number, min: number, max: number) =>
  1 + 2 * Math.floor((Math.max(min, Math.min(max, n)) - 1) / 2)
export function courtPlan(seed: number, options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const width = odd(p.width, 79, 153),
    depth = odd(p.depth, 61, 115)
  const a = (width - 1) / 2,
    b = (depth - 1) / 2
  const peak = Math.max(1, Math.min(3, Math.round(p.peak)))
  const lots: {
    id: string
    x: number
    z: number
    rotate: number
    seed: number
    params: Record<string, number>
  }[] = []
  const add = (
    id: string,
    x: number,
    z: number,
    rotate: number,
    w: number,
    d: number,
    kind: number,
    floors: number,
  ) => {
    lots.push({ id, x, z, rotate, seed: seedFor(seed, id), params: { width: w, depth: d, floors, kind } })
  }
  const choose = (id: string, n: number) => seedFor(seed, id) % n
  // 后堂的面阔决定两旁余地。厢房转九十度，门朝内院，短院改为沿街双铺。
  const backDepth = odd(depth * 0.37, 19, 33)
  const w = odd(width * 0.42 + choose("bays", 5), 33, 43)
  add("hall", 0, -b + (backDepth - 1) / 2, 0, w, backDepth, p.market ? 2 : 0, peak)
  const side = odd((width - w) / 2 - 2, 17, 31)
  for (const s of [-1, 1]) {
    const id = s < 0 ? "west" : "east"
    const length = odd(depth - (p.market ? 28 : 12), 23, 43)
    const x = s * (a - (side - 1) / 2)
    add(id, x, -b + (length - 1) / 2, -90 * s, length, side, 0, Math.min(peak, 1 + choose(id + "/rise", 2)))
    if (p.market) {
      const shop = odd(a - 7, 25, 43)
      const d = odd(depth - length - 1, 17, 29)
      add(
        id + "-shop",
        s * (7 + (shop - 1) / 2),
        b - (d - 1) / 2,
        0,
        shop,
        d,
        1 + choose(id + "/trade", 2),
        Math.min(peak, 1 + choose(id + "/shop", 2)),
      )
    }
  }
  return { width, depth, a, b, backDepth, side, lots }
}

export default defineBuilding({
  name: "锦巷 · 合院与前店后宅",
  params: defaults,
  seed: 84,
  fills: {
    paving: {
      name: "院心石板与排水沟",
      preview: "marble",
      apply({ local, params: { a, b } }) {
        const x = Math.abs(Math.floor(local[0])),
          z = Math.abs(Math.floor(local[2]))
        if (x <= 3) return x === 3 ? "limestone" : "marble"
        if (x === a || z === b) return "slate"
        if (z % 6 === 0 || x % 7 === 0) return "silver"
        return "rock"
      },
    },
  },
  build({ place, seed, params: p, seedFor, random }) {
    const { a, b, backDepth, width, depth, lots, side } = courtPlan(seed, p)
    const parts: Node[] = [
      {
        id: "court",
        kind: "box",
        fill: "paving",
        size: [width, 1, depth],
        center: [0.5, 0.5, 0.5],
        params: { a, b },
      },
    ]
    if (!p.market) {
      parts.push(
        place("moon", walk, { params: { kind: 0, length: width, gate: 1 }, transform: face(0, 0, b - 3) }),
      )
      const start = -b + 43,
        end = b - 3
      for (const s of [-1, 1]) {
        const length = odd(end - start + 1, 11, 101)
        parts.push(
          place("screen-" + s, walk, {
            params: { kind: 0, length, gate: +(length >= 25) },
            transform: face((a - 3) * s, 0, end - (length - 1) / 2, 90),
          }),
        )
      }
    } else {
      parts.push(
        place("threshold", walk, { params: { length: 13, gate: 1, kind: 0 }, transform: face(0, 0, b - 7) }),
      )
    }
    for (const { id, x, z, rotate, seed, params } of lots)
      parts.push(place(id, house, { seed, params, transform: face(x, 0, z, rotate) }))
    for (const s of [-1, 1]) {
      const x = s * Math.min(17, a - side - 4)
      const z = -b + backDepth + (s < 0 ? 7 : 12)
      const h = 17 + Math.round(random(s) * 12)
      parts.push(
        place("garden-" + s, tree, {
          params: { width: Math.round(h * 0.72), height: h, blossom: s < 0 ? p.spring : 0 },
          seed: seedFor(s),
          transform: face(x, 1, z),
        }),
      )
    }
    return parts
  },
})
