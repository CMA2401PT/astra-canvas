import { defineBuilding, type Node } from "astra-canvas"
import { box } from "../../plan.ts"

// 深度优先生成一棵连通树。有两个入口，任意两个房间之间只有一条简单路径。
export default defineBuilding({
  name: "黄杨迷宫",
  namespace: "boxwood",
  params: { cols: 13, rows: 8 },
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
    const w = Math.round(params.cols),
      d = Math.round(params.rows)
    if (w < 1 || d < 1 || w * d > 4096) throw Error("迷宫须包含 1 至 4096 个房间")
    const width = w * 4 + 1,
      depth = d * 4 + 1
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
    for (let i = 1; i < 4; i++) {
      grid[0][i] = 0
      grid[depth - 1][width - i - 1] = 0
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
