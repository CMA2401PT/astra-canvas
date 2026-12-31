import { defineBuilding, type Sample } from "astra-canvas"
import { box, enamel, line, path } from "../../atelier.ts"
import { ink, signed } from "../print.ts"

export function surface(x: number, z: number) {
  const t = Math.abs(x) / 104
  return 65 - z * 0.52 + 12 * (1 - Math.exp(-t * 9)) + 9 * Math.sin(t * Math.PI * 1.19) + 3.4 * Math.sin(z / 31 + t * 3.4)
}

function print(x: number, z: number) {
  // A definition on one page, a diagram made of binary digits on the other.
  const u = x + 54, v = z + 21
  if (x < 0) {
    if (ink("太", u + 26, v + 12) || ink("阳", u - 2, v + 12)) return "midnight"
    if (Math.abs(u) < 34 && Math.abs(z + 3) < 1.1) return "brass"
    if (z > 4 && z < 37 && Math.abs(u) < 32 && Math.floor(z) % 6 < 2 && (x - z * 4 + 320) % 13 < 10) return "slate"
    if (Math.abs(u) < 5 && Math.abs(z - 42) < 0.9) return "paint"
  } else {
    const r = Math.hypot(x - 53, z + 9), a = Math.atan2(z + 9, x - 53)
    if (Math.abs(r - 26) < 1.2 || Math.abs(r - 31) < 0.8) return "brass"
    if (r < 23) {
      const i = Math.floor(x + 0.5) % 5, j = Math.floor(z + 90) % 7
      const bit = Math.cos(3 * Math.floor(x / 5 + 0.1) + 1.6 * Math.floor((z + 90) / 7)) > 0.13
      if (j < 5 && (bit ? i === 1 : i === 0 || i === 2 || ((j === 0 || j === 4) && i === 1))) return "lamp"
      return "paint"
    }
    if (r >= 32 && r < 38 && Math.abs(Math.sin(12 * a)) < 0.31) return "gilt"
    if (signed((x - 32) * 0.5, (z - 33) * 0.5)) return "midnight"
  }
}

function page({ local: [x, y, z] }: Sample) {
  const u = Math.abs(x), v = Math.abs(z), d = surface(x, z) - y
  if (d < 0 && u <= 103 && v <= 55) return
  if (d > 16 || u > 110 || v > 59) return
  if (d > 11.6) {
    if (u > 107 || v > 56 || (d > 12.4 && d < 13.8)) return "gilt"
    return "teal"
  }
  if (u > 103 || v > 55 || d < 0) return
  if (u < 1.6) return "cedar"
  if (d > 2.1) {
    if (u < 99 && v < 52 && d < 10.4) return
    return Math.floor(d) % 3 === 0 ? "sand" : "ivory"
  }
  if (Math.abs(u - 96) < 0.9 || (Math.abs(v - 50) < 1 && u > 10 && u < 96)) return "gilt"
  if (Math.abs(u - 91) < 1.1 && v > 43) return "paint"
  return print(x, z) ?? (u < 6 || d > 1.7 ? "ivory" : "porcelain")
}

export default defineBuilding({
  name: "一部词典 · 太阳", namespace: "unread-sunrise-page", environment: "ink", palette: enamel,
  fills: { leaves: { name: "书页、铜印、二进制日轮", preview: "porcelain", apply: page } },
  build() {
    const nodes = []
    for (let i = -5; i < 5; i++) for (let j = -3; j < 3; j++) {
      const u = i * 22 + 11, v = 20 * j + 10
      nodes.push(box("folio" + i + "-" + j, [u, surface(u, v) - 9, v], [22, 54, 20], "leaves"))
    }
    nodes.push(line("spine", path(40, t => [0, surface(0, t * 118 - 59) - 11, t * 118 - 59]), 5, "teal"),
      line("marker", path(48, t => [1, surface(1, t * 111 - 54) + 1, t * 111 - 54]), 2.5, "paint"),
      line("tassel", [[1, surface(1, 57) + 1, 57], [1, 31, 63], [3, 18, 66]], 2.5, "paint", true),
      box("end", [3, 18, 66], [6, 5, 3], "gilt"))
    return nodes
  },
})
