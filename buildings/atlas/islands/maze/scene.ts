import { defineBuilding, type Node } from "astra-canvas"
import { box } from "../../shapes.ts"

const defaults = { cols: 13, rows: 8, entrance: 0, third: 0, loops: 0 }

// 入口坐标为门洞中心格。0 保留乐园原来的两个角，1 南北居中，2 东西居中。
export function mazePlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const cols = Math.round(p.cols),
    rows = Math.round(p.rows)
  if (cols < 1 || rows < 1 || cols * rows > 4096) throw Error("迷宫须包含 1 至 4096 个房间")
  const entrance = Math.max(0, Math.min(2, Math.round(p.entrance)))
  const third = Number(p.third > 0)
  const loops = Math.max(0, Math.min((cols - 1) * (rows - 1), Math.round(p.loops)))
  const x = cols * 4,
    z = rows * 4
  const doors =
    entrance === 2
      ? [
          [0, z / 2],
          [x, z / 2],
        ]
      : entrance === 1
        ? [
            [x / 2, 0],
            [x / 2, z],
          ]
        : [
            [2, 0],
            [x - 2, z],
          ]
  if (third) doors.push(entrance === 2 ? [x / 2, 0] : [entrance === 0 ? 0 : x, z / 2])
  return { params: { cols, rows, entrance, third, loops }, width: x + 1, depth: z + 1, doors }
}

export default defineBuilding({
  name: "黄杨迷宫",
  namespace: "boxwood",
  params: defaults,
  normalize: (params) => mazePlan(params).params,
  seed: 31,
  palette: {
    chalk: { name: "浅砂砾", color: "#d6c69c", pattern: "grain", texture: 0.19 },
    top: { name: "嫩黄杨", color: "#909e54", pattern: "leaf", texture: 0.19 },
    side: { name: "老黄杨", color: "#596330", pattern: "leaf", texture: 0.23 },
  },
  fills: {
    hedge: {
      name: "修剪的树篱",
      preview: "top",
      apply({ uvw: [, v] }) {
        return v > 0.61 ? "top" : "side"
      },
    },
  },
  build({ params, random }) {
    const { cols: w, rows: d, loops } = params
    const { width, depth, doors } = mazePlan(params)
    const grid = Array.from({ length: depth }, (_, z) =>
      Uint8Array.from({ length: width }, (_, x) => Number(x % 4 === 0 || z % 4 === 0)),
    )
    const stack = [0],
      seen = new Set(stack)
    while (stack.length) {
      const cell = stack.at(-1)!,
        x = cell % w,
        z = Math.floor(cell / w)
      const options = [
        [0, 1],
        [1, 0],
        [0, -1],
        [-1, 0],
      ].filter(([a, b]) => x + a >= 0 && x + a < w && z + b >= 0 && z + b < d && !seen.has(cell + a + b * w))
      if (!options.length) {
        stack.pop()
        continue
      }
      const [a, b] = options[Math.floor(random(cell + "-" + options.length) * options.length)]
      const next = cell + a + b * w
      seen.add(next)
      stack.push(next)
      for (let i = -1; i <= 1; i++) grid[z * 4 + 2 + 2 * b + i * a][x * 4 + 2 + 2 * a + i * b] = 0
    }
    // 每打通一道尚未连接的内墙，就在原来的生成树上增加一个独立回路。
    if (loops) {
      const walls = []
      for (let z = 2; z < depth - 1; z += 2)
        for (let x = 2; x < width - 1; x += 2)
          if (x % 4 !== z % 4 && grid[z][x]) walls.push({ x, z, order: random("wall-" + x + "-" + z) })
      walls.sort((a, b) => a.order - b.order)
      for (const { x, z } of walls.slice(0, loops)) {
        for (let i = -1; i <= 1; i++) grid[z + (x % 4 ? 0 : i)][x + (x % 4 ? i : 0)] = 0
      }
    }
    for (const [x, z] of doors) {
      const side = x === 0 || x === width - 1
      for (let i = -1; i <= 1; i++) grid[z + (side ? i : 0)][x + (side ? 0 : i)] = 0
      // 偶数间时中线恰好对着墙柱，开一个门斗接上两侧走廊。
      if (side) grid[z][x ? x - 1 : 1] = 0
      else grid[z ? z - 1 : 1][x] = 0
    }
    const nodes: Node[] = [box("gravel", [width / 2, 0.5, depth / 2], [width, 1, depth], "chalk")]
    // 共线的连续树篱合并为长条，保留每块墙的拾取与编辑能力。
    for (let z = 0; z < depth; z++)
      for (let x = 0; x < width; ) {
        if (!grid[z][x]) {
          x++
          continue
        }
        const start = x
        while (x < width && grid[z][x]) x++
        nodes.push(box("row-" + z + "-" + start, [(start + x) / 2, 2.5, z + 0.5], [x - start, 3, 1], "hedge"))
      }
    return nodes
  },
})
