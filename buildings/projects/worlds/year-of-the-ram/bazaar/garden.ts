import type { Node, Sample } from "astra-canvas"
import { cells } from "./joinery.ts"

function pot(p: Sample) {
  const [x, y, z] = cells(p)
  const a = p.params.a
  const u = Math.abs(x)
  if (u === a) return y === 1 ? "beam" : y === 2 ? "gold" : !z ? "lamp" : undefined
  if (y === 1) return z === 0 ? "grass" : "wood"
  if (y === 2) return !z ? (u % 2 ? "leaves" : "green") : "step"
  if (!z && !(x % 2)) return p.random() < 0.7 ? "floret" : "rhodo"
}

function post(p: Sample) {
  const [x, y, z] = cells(p)
  const r = Math.abs(x) + Math.abs(z)
  if (r > 1) return
  if (y === 1) return r ? "marble" : "ring"
  if (!r) return ["", "", "stone", "crimson", "beam", "flame", "light", "teal", "gold", "rattan"][y]
  if (y === 7) return "tealHalf"
  if (y === 4) return "ginger"
  if (y === 5 || y === 6) return "screen"
}

function tea(p: Sample) {
  const [x, y, z] = cells(p)
  if (!z) {
    if (y === 1) return x ? "wood" : "crimson"
    if (!x) return "cake"
    if (Math.abs(x) === 2) return "jug"
  }
  if (Math.abs(z) === 1 && Math.abs(x) === 1 && y === 1) return "seat"
}

function flower(p: Sample) {
  const [x, y, z] = cells(p)
  const r = Math.abs(x) + Math.abs(z)
  if (r <= 1) return !x && !z ? y === 1 ? "light" : "gilt" : y === 1 ? "petal" : "bud"
  if (r === 2 && !x !== !z) return y === 1 ? "bud" : undefined
  if (r === 2 && y === 1) return "leaves"
}

export const gardenFills = {
  gardenPot: { name: "花台", preview: "leaves", apply: pot },
  wayside: { name: "照街灯", preview: "flame", apply: post },
  cornerTea: { name: "路边茶摊", preview: "wood", apply: tea },
  waterlily: { name: "河灯", preview: "petal", apply: flower },
}

const sizes = {
  gardenPot: [2, 3, 1],
  wayside: [1, 9, 1],
  cornerTea: [2, 2, 1],
  waterlily: [2, 2, 2],
}

export function detail(id: string, type: keyof typeof sizes, x: number, z: number, turn = 0, r?: number): Node {
  const [radius, top, b] = sizes[type]
  const a = r ?? radius
  return {
    id, kind: "box", fill: type, size: [2 * a + 1, top, 2 * b + 1], center: [0.5, 1 + top / 2, 0.5],
    params: { a }, transform: { rotate: turn, translate: [x, 64, z + +(turn === 90)] },
  }
}
