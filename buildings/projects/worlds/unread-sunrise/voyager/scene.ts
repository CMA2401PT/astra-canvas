import { defineBuilding, type Node, type Point } from "astra-canvas"
import { box, cyl, enamel, group, hoop, line, orb, path, star, tau } from "../atelier.ts"

export default defineBuilding({
  name: "旅行者 1 号 · 回头听", namespace: "unread-sunrise-probe", environment: "ink", seed: 1977,
  palette: enamel,
  fills: {
    dish: {
      name: "高增益抛物面天线", preview: "porcelain",
      apply({ local: [x, y, z] }) {
        const r2 = x * x + y * y
        if (r2 > 30.3 ** 2 || Math.abs(z - r2 / 99) > 1.3) return
        if (r2 < 60) return "soot"
        if (r2 > 28.8 ** 2) return "gilt"
        const seam = Math.abs(Math.sin(8 * Math.atan2(y, x))) * Math.sqrt(r2)
        return seam < 2.7 || r2 < 144 ? "silver" : "porcelain"
      },
    },
  },
  build() {
    const nodes: Node[] = [
      box("dish-bowl", [0, 0, 5], [62, 62, 14], "dish"),
      hoop("rim", [0, 0, 9], 30.3, 1.24, "ice", [90, 0, 0]),
      orb("feed", [0, 0, 22], [4.4, 4.4, 6], "midnight"),
      orb("feed-cap", [0, 0, 27], [3.1, 3.1, 2.6], "gilt"),
      group("bus", [cyl("bay", [0, -11, 0], 18, 15, "midnight"), cyl("foil", [0, -19, 0], 17, 3, "brass"),
        cyl("record", [0, -22, 0], 11, 2, "gilt"), hoop("groove", [0, -23, 0], 8.4, 0.91, "brass"),
        cyl("spindle", [0, -23.5, 0], 1.4, 1, "pearl")], [0, 0, 0], [90, 0, 0]),
    ]
    for (let k = 0; k < 12; k++) {
      const a = tau * k / 12
      const at = (r: number, z: number): Point => [r * Math.cos(a), r * Math.sin(a), z]
      nodes.push(line("rib" + k, [at(11, -5), at(29, 8)], 1.12, "slate"),
        box("module" + k, at(17, -13), [6, 6, 10], k % 2 ? "slate" : "gilt"))
      if (k % 4 === 0) nodes.push(line("strut" + k, [at(26, 7), [0, 0, 22]], 0.95, "midnight"))
    }
    // Two shrouded cameras, three thermoelectric cylinders and the triangular magnetometer truss.
    for (const y of [-1, 1]) nodes.push(line("beam" + y, [[-9, 5 * y, -13], [-48, 3 * y, -13]], 1.05, "silver"))
    nodes.push(line("camera-rail", path(11, t => [-12 - 37 * t, 4 * Math.cos(Math.PI * t * 11), -13]), 0.98, "gilt"))
    nodes.push(box("platform", [-51, 0, -15], [11, 16, 15], "midnight"))
    for (let i = 0; i < 2; i++) {
      nodes.push(orb("camera" + i, [-52, 4 - i * 9, -6], [5.6, 4.4, 9], "gilt"),
        orb("lens" + i, [-52, 4 - i * 9, 1], [4.1, 3.8, 3.8], "soot"))
    }
    nodes.push(line("boom", [[12, 0, -14], [68, 0, -14]], 2.4, "brass"))
    for (let i = 0; i < 3; i++) {
      const x = 39 + i * 12
      nodes.push(box("rtg" + i, [x, 0, -14], [10, 10, 10], "soot"))
      for (let j = 0; j < 4; j++) nodes.push(box("radiator" + i + "-" + j, [x - 4 + j * 2.6, 0, -14], [1.12, 13, 13], "slate"))
    }
    const boom = (t: number, s: number): Point => [15 + 112 * t, 9 + 60 * t + s * (3.2 - 1.8 * t), -16]
    for (const s of [-1, 1]) nodes.push(line("coil" + s, [boom(0, s), boom(1, s)], 0.9, "gilt"),
      line("plasma" + s, [[0, 0, -17], [78 * s, -35, -112]], 0, "ice"))
    nodes.push(line("lattice", path(31, (t, i) => boom(t, i % 2 ? -1 : 1)), 0, "silver"),
      box("magnetometer", boom(1, 0), [5, 5, 6], "gilt"), ...star("contact", boom(1, 0), 6.4, "pearl"))
    return nodes
  },
})
