import { defineBuilding, type Node, type Point, type Sample } from "astra-canvas"
import { box, clamp, enamel, line, noise, orb, paint, path, star, tau } from "../atelier.ts"

export const sunX = -94, sunZ = -399
export const sunY = (hour: number) => 63 + 82 * hour

const heat = ["ember", "apricot", "marigold", "honey", "noon", "glare"]
function photosphere({ local: [x, y, z], random }: Sample) {
  const r = Math.hypot(x, y)
  if (r > 145.2) return
  const shell = 25 * Math.sqrt(1 - (r / 145.2) ** 2)
  if (Math.abs(z) > shell + 0.2 || (Math.abs(z) < shell - 2.6 && r < 143)) return
  if (r > 142.5) return "glare"
  const bands = Math.sin(y * 0.23 + 0.24 * Math.sin(x / 22)) * 0.16 + noise(x / 43, y / 3.2) * 0.49
  const light = 3.56 + 0.013 * y - 2.4 * (r / 145) ** 3 + bands + random() * 0.14
  return heat[clamp(Math.floor(light), 0, 5)]
}

function sun() {
  const nodes: Node[] = [box("under-the-lid", [0, 0, 0], [292, 292, 52], "photosphere")]
  for (const [k, r] of [149, 154, 171, 191].entries()) {
    const arc = path(200, t => [r * Math.cos(tau * t), r * Math.sin(tau * t), -5])
    nodes.push(line("corona" + k, arc, [1.6, 0, 0.95, 0][k], ["lamp", "gilt", "apricot", "brass"][k]))
  }
  // One notch for each day of 2027. Longer points mark the beginning of each month.
  const months = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334]
  const rays: Point[] = [], small: Point[] = []
  for (let i = 0; i < 365; i++) {
    const a = tau * i / 365, at = (r: number): Point => [r * Math.sin(a), r * Math.cos(a), -6]
    if (months.includes(i)) {
      const reach = i % 3 ? 211 : 228
      nodes.push(line("month-" + i, [at(152), at(reach)], 1.25, "lamp"))
      const [x, y, z] = at(reach + 4)
      nodes.push(...star("month-star-" + i, [x, y, z], 5.5, "pearl"))
    } else {
      const list = i % 5 === 0 ? rays : small
      list.push(at(162), at(i % 5 === 0 ? 185 : 168), at(162))
    }
  }
  nodes.push(line("days", small, 0, "marigold"), line("fifths", rays, 0, "gilt"))
  // Bow-shaped luminous cloud banks cutting into the disc.
  for (const [k, [x, y, r, h]] of [[-120, -26, 76, 2], [113, -49, 97, 3], [105, -59, 62, 1.4],
    [-106, -82, 112, 4], [-87, -91, 83, 1.5], [39, -106, 112, 2], [100, -114, 126, 5], [-125, -124, 115, 3]].entries()) {
    nodes.push(orb("wisp" + k, [x, y, 31], [r, h, 2.5], k % 3 ? "salmon" : "ember"))
    nodes.push(orb("wisp-lit" + k, [x, y + h - 0.4, 32], [r * 0.82, 1, 2], "honey"))
  }
  return nodes
}

export default defineBuilding({
  name: "恒星 · 三百六十五天", namespace: "unread-sunrise-dawn", environment: "ink", seed: 365,
  palette: { ...enamel, ember: paint("日珥", "ff512c", 0.62), apricot: paint("杏红", "ff8125", 0.84),
    marigold: paint("金盏", "ffac29", 0.85), honey: paint("蜜金", "ffd448", 0.84),
    noon: paint("熔金", "ffed8e", 0.88), glare: paint("灼白", "fff9ce", 0.98),
    salmon: paint("火烧云", "fa6655", 0.4) },
  fills: { photosphere: { name: "光球层", preview: "noon", apply: photosphere } },
  build: sun,
})
