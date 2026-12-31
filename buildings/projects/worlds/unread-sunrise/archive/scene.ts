import { defineBuilding, type Node, type Point, type Sample } from "astra-canvas"
import orrery from "@/shared/props/decor/meridian-orbit"
import { box, cyl, enamel, group, hoop, line, orb, path, star, tau } from "../atelier.ts"
import { ink, letters } from "./print.ts"
import book, { surface } from "./book/scene.ts"

const spines = ["teal", "paint", "gilt", "indigo", "spruce", "ivory", "cedar", "orange"]
function stacks({ local: [x, y, z], params: { r, floors } }: Sample) {
  const a = Math.atan2(z, x) / tau + 0.5, d = Math.hypot(x, z)
  const h = Math.floor(y), row = h % 14
  if (h < 0 || h >= floors * 14 || d > r + 2) return
  if (row < 2) return row ? "sand" : "teal"
  if (d < r - 7) return
  const bay = (a * 12) % 1
  if (Math.min(bay, 1 - bay) < 0.121 && d > r - 2) return row >= 12 || row < 4 ? "gilt" : "porcelain"
  if (d > r - 2) {
    if (row === 6) return "brass"
    return
  }
  if (d > r - 4) return
  const i = Math.floor(a * 57) + Math.floor(h / 14) * 13
  if (row > 10 + i % 3) return "midnight"
  return row === 4 || row === 9 ? "lamp" : spines[i % 8]
}

function drum(id: string, x: number, z: number, floor: number, r: number, floors: number) {
  const h = floors * 14
  const nodes: Node[] = [
    cyl("foundation", [0, -floor / 2 + 2, 0], r + 2, floor + 4, "indigo"),
    cyl("step", [0, 1, 0], r + 5, 3, "ivory"),
    box("stacks", [0, h / 2, 0], [r * 2 + 5, h, r * 2 + 5], "stacks", { r, floors }),
    cyl("lintel", [0, h + 1, 0], r + 3, 3, "gilt"), cyl("eaves", [0, h + 4, 0], r + 5, 4, "teal"),
    cyl("terrace", [0, h + 6, 0], r + 3, 2, "ivory"), hoop("balcony", [0, h + 8, 0], r + 2, 1.1, "brass"),
  ]
  for (const side of [-1, 1]) nodes.push(cyl("copper" + side, [side * r, h / 2, 0], 2, h + 8, "brass"))
  return group(id, nodes, [x, floor, z])
}

function stream({ local: [x, y], params: { digit, tile } }: Sample) {
  const mark = ink(letters[digit], x + 12, 12 - y)
  if (tile) {
    if (mark) return "midnight"
    if (Math.abs(x) > 13 || Math.abs(y) > 14) return "gilt"
    return "ivory"
  }
  if (mark) return digit % 2 ? "aqua" : "lamp"
}

function arcade() {
  const nodes: Node[] = [
    box("transept", [0, 16, 0], [207, 9, 108], "indigo"), box("floor", [0, 21, 0], [210, 3, 110], "ivory"),
    box("frieze", [0, 19, 0], [211, 1, 112], "gilt"),
  ]
  for (let i = -5; i <= 5; i++) {
    const x = i * 19
    for (let j = -2; j <= 2; j++) {
      const z = j * 23, top = surface(x, z) - 13
      if (top < 24) continue
      const id = "col-" + i + "-" + j
      nodes.push(cyl(id, [x, (top + 22) / 2, z], 2.6, top - 22, "porcelain"),
        cyl(id + "-capital", [x, top - 1, z], 4.6, 4, "gilt"), cyl(id + "-base", [x, 24, z], 4, 4, "teal"))
      if (j === 0 || j === -2) nodes.push(orb(id + "-lamp", [x, 30, z + 3], 1.8, "lamp"))
    }
  }
  for (let i = 0; i < 6; i++) nodes.push(box("stair" + i, [0, 17 - i, 55 + i * 2], [155, 10, 3], i % 3 ? "sand" : "ivory"))
  for (const sign of [-1, 1]) {
    const id = "gate" + sign
    nodes.push(cyl(id, [75 * sign, 17, 70], 13, 10, "teal"), cyl(id + "-gold", [75 * sign, 23, 70], 14, 2, "gilt"),
      cyl(id + "-pedestal", [75 * sign, 26, 70], 9, 5, "ivory"), orb(id + "-planet", [75 * sign, 36, 70], 7, "lamp"),
      hoop(id + "-orbit", [75 * sign, 36, 70], 11, 1.12, "brass", [72, 0, sign * 29]))
  }
  return nodes
}

export default defineBuilding({
  name: "东岸 · 读过千万行太阳", namespace: "unread-sunrise-library", environment: "ink", seed: 10001,
  palette: enamel,
  fills: {
    stacks: { name: "环形书架与外廊", preview: "teal", apply: stacks },
    stream: { name: "纸上拆下的字", preview: "aqua", apply: stream },
  },
  build({ random, place }) {
    const nodes: Node[] = [
      ...arcade(), place("book", book),
      drum("west", -134, 10, 12, 22, 4), drum("east", 137, -4, 24, 25, 6),
      drum("annex", 118, 54, 20, 15, 2),
      place("orrery", orrery, { params: { radius: 16, stars: 7, tilt: 27, tone: 0 }, transform: { translate: [-134, 75, 10] } }),
      orb("dome", [137, 115, -4], [23, 21, 23], "teal"),
      hoop("equator", [137, 117, -4], 24, 1.45, "gilt"),
      cyl("spire", [137, 147, -4], 4.1, 30, "brass", 0.92), ...star("tip", [137.5, 165.5, -3.5], 8, "lamp"),
      hoop("astrolabe", [137, 125, -4], 37, 1.35, "gilt", [85, 0, 8]),
      hoop("axis", [137, 125, -4], 32, 1.65, "gilt", [18, 0, 48]),
    ]
    for (let i = 0; i < 8; i++) {
      const a = tau * i / 8
      nodes.push(line("rib" + i, path(20, t => [137 + 23.5 * Math.cos(a) * Math.cos(1.57 * t),
        115 + 21.5 * Math.sin(t * 1.57), -4 + 23.5 * Math.sin(a) * Math.cos(1.57 * t)]), 0.93, "gilt"))
    }
    // Ink travels upstream, from the last page, past loose glyphs, into the tail.
    const river = (t: number, k: number): Point => {
      const a = t * 11 + k * 1.46, r = 12 + 21 * Math.sin(3.14 * t)
      return [61 + 144 * t + Math.cos(a) * r, 95 + 173 * t + Math.sin(a) * r * 0.61, -38 - 146 * t - Math.sin(a) * r]
    }
    for (let k = 0; k < 4; k++) {
      nodes.push(line("filament" + k, path(90, t => river(t, k)), k ? 0 : 1.05, k % 2 ? "teal" : "aqua"))
    }
    for (let i = 0; i < 275; i++) {
      const t = random("t" + i), p = river(t, i % 4)
      const x = p[0] + 49 * (random("x" + i) - 0.5), y = p[1] + 39 * (random("y" + i) - 0.5)
      const r = 1.2 + 4.2 * random("size" + i) ** 2
      nodes.push(box("bit" + i, [x, y, p[2]], [r, r, r], ["aqua", "lagoon", "gilt", "mist"][i % 4]))
    }
    for (let i = 0; i < letters.length; i++) {
      const [x, y, z] = river((i + 0.2) / letters.length, i % 4)
      const tile = +(i < 4)
      const metal = box("type", [0, 0, 0], [28, 30, 2], "stream", { digit: i, tile })
      nodes.push(group("page-" + i, [metal], [x + (i % 2 ? 24 : -17), y, z + 9], [-9, i % 2 ? -24 : 22, 25 * Math.sin(i * 1.6)], tile ? 0.76 : 0.56))
    }
    return nodes
  },
})
