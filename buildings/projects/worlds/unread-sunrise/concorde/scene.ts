import { defineBuilding, type Node, type Sample } from "astra-canvas"
import { box, enamel, line, orb, paint, path, section } from "../atelier.ts"

// The ogee curves forward at the root. The trailing edge stays straight
// across both pairs of Olympus nacelles.
const wing = [[0, 65, -81], [11, 25, -80], [21, -3, -79], [35, -33, -77], [45, -47, -74], [53, -61, -70], [56, -69, -69]]
function delta({ local: [x, y, z] }: Sample) {
  const d = Math.abs(z)
  if (d > 56) return
  const nose = section(wing, d, 1), rear = section(wing, d, 2)
  const u = (x - rear) / Math.max(1, nose - rear)
  const thickness = 1.32 + 1.12 * (1 - d / 56)
  const camber = 1.9 * Math.sin(u * Math.PI) - d * 0.036 - 1.4
  if (x < rear || x > nose || Math.abs(y - camber) > thickness * (0.72 + 0.31 * Math.sin(u * Math.PI))) return
  if (d > 51) return z > 0 ? "paint" : "lagoon"
  if (x < rear + 2 || x > nose - 2) return "silver"
  if (u < 0.16 && Math.floor(d) % 13 < 2) return "slate"
  if (Math.abs(d - 38) < 1.1) return "navy"
  return "porcelain"
}

const sections = [
  [-114, 1.8, 0.4], [-100, 1.1, 2.7], [-78, 0, 5.5], [-60, 0, 6.3], [49, 0, 6.3],
  [72, 0.1, 5.7], [85, -0.4, 4.8], [97, -1.5, 3.2], [110, -3.4, 1.5], [119, -4.7, 0.6],
]
function jet({ local: [x, y, z] }: Sample) {
  const u = y - section(sections, x, 1)
  const r = section(sections, x, 2)
  if (u * u * 0.89 + z * z > r * r) return
  if (x >= 74 && x < 90 && u > 0.8 && u < 5.4 - (x - 74) * 0.14 && Math.abs(z) > 1.2) return "soot"
  if (x > -71 && x < 69) {
    if (u > 0 && u < 2.4 && Math.floor(x + 82) % 4 < 2) return "navy"
    if (Math.abs(Math.abs(x) - 67) <= 1 && Math.abs(u) < 4) return "silver"
  }
  if (u < -3.5 && x < 85) return "navy"
  if (u < -2 && x < 85) return "paint"
  return "porcelain"
}

export default defineBuilding({
  name: "协和号 · 在钟表前面降落", namespace: "unread-sunrise-concorde", environment: "ink",
  palette: { ...enamel, navy: paint("皇家蓝", "173d77"), shell: paint("钛", "748699") },
  params: { wake: 1 },
  fills: {
    delta: { name: "双曲三角翼", preview: "ice", apply: delta },
    cabin: { name: "下垂机鼻与两排舷窗", preview: "porcelain", apply: jet },
    rudder: {
      name: "三色尾翼", preview: "paint", apply({ local: [x, y, z] }) {
        if (x < -103 + y * 0.17 || x > -52 - y * 1.02 || Math.abs(z) > 2.65 - 0.04 * y) return
        const w = y - 0.37 * (x + 100)
        if (w < 8) return "porcelain"
        return w < 18 ? "navy" : w < 23 ? "porcelain" : "paint"
      },
    },
  },
  build({ params }) {
    const nodes: Node[] = [
      box("wings", [-8, -2, 0], [154, 10, 114], "delta"),
      box("tail", [-78, 21, 0], [54, 40, 6], "rudder"),
      box("fuselage", [2.5, 0, 0], [233, 16, 14], "cabin"),
      line("pitot", [[116, -4, 0], [126, -5, 0]], 0.9, "silver"),
      orb("beacon", [-98, 39, 0], 1.45, "pearl"),
    ]
    for (const side of [-1, 1]) {
      for (const k of [0, 1]) {
        const id = "olympus" + side + "-" + k, z = side * (16 + 9 * k)
        nodes.push(box(id, [-52, -6, z], [54, 9, 9], "silver"),
          box(id + "-inlet", [-24, -6, z], [3, 8, 8], "navy"),
          box(id + "-fan", [-22.5, -6, z], [1, 6, 6], "soot"),
          box(id + "-burner", [-78, -6, z], [12, 9, 9], "shell"),
          box(id + "-nozzle", [-85, -6, z], [5, 7, 7], "soot"),
          orb(id + "-heat", [-88, -6, z], [1, 2.5, 2.5], "orange"))
        if (params.wake) {
          const points = path(60, t => [-90 - 258 * t, -6 + 58 * t * t - 13 * t, z * (1 + t * 0.63) - 99 * t * t])
          nodes.push(line(id + "-trail", points, k ? 0.97 : 1.56, k ? "ice" : "pearl"))
        }
      }
      nodes.push(orb("nav" + side, [-68, -2, 54 * side], 1.75, side > 0 ? "paint" : "aqua"))
    }
    return nodes
  },
})
