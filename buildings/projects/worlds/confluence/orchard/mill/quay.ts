import type { Node, Sample } from "astra-canvas"
import { box, beam } from "../carpentry.ts"

// 作坊的基础顺着轮坑向南逐次收进，东侧接桥，在北门留运麦入口。
export function wharf({ local, random }: Sample) {
  const [x, y, z] = local.map(Math.floor)
  const radius = Math.hypot(x, z)
  const block = x >= 18 && x <= 54 && z >= -8 && z <= 44
  const edge = Math.min(x - 18, 54 - x, z + 8, 44 - z)
  const mill = radius <= 19.4 && (z <= 12 || x <= 7)
  const link = x >= 11 && x <= 20 && z >= -5 && z <= 9
  if (!block && !mill && !link) return
  if (y === 0) {
    if (edge === 0 && block && !link) return "pale"
    if (z >= 32 && x >= 21 && x < 49) return !(z % 6) ? "wall" : "pale"
    if (link || (x >= 49 && z < 30)) return "shingle"
    return random() < 0.12 ? "pale" : "wall"
  }
  if (y === -1) return "basalt"
  if (y === -4) return "wall"
  return (x + z) % 5 === 0 ? "basalt" : random(1) < 0.26 ? "wall" : "pale"
}

export function moorings(): Node[] {
  const nodes: Node[] = [
    box("apron", "wharf", [-20, -5, -20], [54, 0, 44]),
    box("quay", "weather", [26, -2, 44], [48, -1, 60]),
    box("bottom-step", "maple", [29, -1, 44], [45, 0, 45]),
    box("span-link", "shingle", [15, 7, -3], [23, 7, 2]),
    box("span-trim", "sill", [15, 8, -4], [23, 8, 3]),
    box("grain-basket", "grain", [19, 1, 29], [21, 2, 30]),
    box("grain-basket-two", "grain", [22, 1, 28], [23, 1, 30]),
    box("store", "cask", [48, 1, 34], [49, 2, 36]),
    box("store-pair", "cask", [50, 1, 34], [51, 1, 34]),
    box("bag", "cask", [28, 0, 53], [30, 1, 55]),
    box("bag-top", "tallow", [28, 2, 53], [29, 2, 54]),
  ]
  for (let z = 47; z <= 60; z += 3) nodes.push(box("board-" + z, "shingle", [26, -1, z], [48, -1, z]))
  for (const x of [26, 48]) {
    for (const z of [45, 52, 60]) {
      const k = x + "-" + z
      nodes.push(
        box("bollard-" + k, "sill", [x, -5, z], [x + 1, 1, z + 1]),
        box("clasp-" + k, "iron", [x, 1, z], [x + 1, 1, z + 1]),
        box("bollard-top-" + k, "maple", [x, 2, z], [x + 1, 2, z + 1]),
      )
    }
    nodes.push(
      beam("cord-" + x, "weather", [
        [x, 1, 52],
        [x, 0, 56],
        [x, 1, 60],
      ]),
    )
  }
  for (const x of [23, 51]) {
    nodes.push(box("lamp-foot-" + x, "basalt", [x - 1, 1, 40], [x + 1, 2, 42]))
    nodes.push(box("lamp-post-" + x, "sill", [x, 3, 41], [x, 11, 41]))
    nodes.push(box("crook-" + x, "sill", [x - 3, 10, 41], [x + 3, 10, 41]))
    nodes.push(box("brass-" + x, "brass", [x, 12, 41]))
    for (const side of [-1, 1]) {
      const u = x + side * 3
      nodes.push(
        box("lamp-roof-" + u, "iron", [u - 1, 9, 40], [u + 1, 9, 42]),
        box("lamp-glow-" + u, "lit", [u, 6, 41], [u, 8, 41]),
        box("lamp-cup-" + u, "brass", [u, 5, 41]),
      )
    }
  }
  return nodes
}
