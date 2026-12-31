import { defineBuilding, type Node, type Point } from "astra-canvas"
import { box, enamel, line, orb, paint, path, star, tau } from "../atelier.ts"
import { curtain, curtainPalette, twilight } from "./curtain.ts"

export default defineBuilding({
  name: "万有引力 · 自由落体的远方", namespace: "unread-sunrise-sky", environment: "ink", seed: 1687,
  params: { curtain: 1, hour: 1 },
  palette: { ...enamel, ...curtainPalette, dusk: paint("暮云", "74527c"), peach: paint("云边", "ffae72", 0.34),
    violet: paint("霞光", "ab526a"), ochre: paint("暮红", "e57565", 0.27), weak: paint("遥远的星", "6999c1", 0.22) },
  fills: { twilight: { name: "晨曦天幕", preview: "indigo", apply: twilight } },
  build({ random, params }) {
    const nodes: Node[] = params.curtain ? curtain(params.hour) : []
    for (let i = 0; i < 660; i++) {
      const x = Math.floor(random("x" + i) * 1272) - 635 + 0.5
      const y = Math.floor(140 + 382 * random("y" + i)) + 0.5
      const z = -474 + Math.floor(random("z" + i) * 145) + 0.5
      if (Math.hypot(x + 94, y - 145) < 209) continue
      const r = random(i) ** 4
      const color = ["lamp", "ice", "weak", "aqua", "weak", "pearl"][i % 6]
      const c: Point = [x, y, z]
      if (r > 0.885) nodes.push(...star("lucida-" + i, c, 3 + 8 * (r - 0.88) * 6, color))
      else {
        const side = 1 + r * 2.6
        nodes.push(box("star-" + i, c, [side, side, side], color))
      }
    }
    for (const [bank, [cx, cy, cz, width]] of [
      [-433, 145, -349, 164], [301, 95, -338, 207], [504, 172, -292, 157],
      [120, 65, -365, 136], [-286, 73, -366, 111], [-544, 249, -398, 104],
    ].entries()) {
      const id = "cloud-" + bank
      for (let i = 0; i < 13; i++) {
        const r = 16 + width * (0.12 + random(id + i) * 0.29)
        const x = cx + (random(id + "x" + i) - 0.5) * width * 1.8
        const y = cy + Math.sin(i * 2.2) * 15 + 7 * Math.cos(x / 37)
        const z = cz + 2 * i
        const h = (1 + (1 - Math.abs(x - cx) / width) * random(id + "h" + i) * 10)
        nodes.push(orb(id + "-body-" + i, [x, y, z], [r, h, 6], ["dusk", "violet", "ochre"][i % 3]))
        nodes.push(orb(id + "-line-" + i, [x - Math.sign(cx) * r * 0.25, y + h * 0.77, z + 1], [r * 0.8, 1.2, 4], "peach"))
      }
    }
    // The ecliptic recedes behind the sun. A second trajectory cuts the first.
    const ecliptic = (t: number): Point => [-81 + 660 * Math.cos(t), 135 + 212 * Math.sin(t) + 137 * Math.cos(t), -342 - 93 * Math.sin(t)]
    const orbit = (t: number): Point => [-112 + 545 * Math.cos(t), 144 + 247 * Math.sin(t) - 100 * Math.cos(t), -383 - 50 * Math.sin(t)]
    nodes.push(line("ecliptic", path(180, t => ecliptic(0.02 + t * 2.47)), 0, "brass"))
    nodes.push(line("orbit", path(148, t => orbit(0.11 + t * 2.81)), 0, "weak"))
    for (let i = 0; i < 11; i++) {
      const t = 0.39 + i * 0.218, p = i % 2 ? ecliptic(t) : orbit(t)
      nodes.push(orb("planet-" + i, p, i % 3 ? 2.2 : 5.4, i % 3 ? "gilt" : "ice"))
      if (i % 3 === 0) {
        const r = 11 + i * 0.4
        nodes.push(line("satellite-" + i, path(48, u => [p[0] + r * Math.cos(u * tau), p[1] + 0.45 * r * Math.cos(u * tau) + r * 0.27 * Math.sin(u * tau), p[2] + r * Math.sin(u * tau)]), 0, "lamp"))
      }
    }
    return nodes
  },
})
