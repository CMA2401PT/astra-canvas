import { defineBuilding, type Node, type Point } from "astra-canvas"
import { box, cyl, enamel, line, orb } from "../atelier.ts"

export const deck: Point = [-61, 7, 343]

function chair(x: number, id: string, cloth: string) {
  const parts: Node[] = []
  for (const side of [-1, 1]) {
    const p = x + 5 * side
    parts.push(line(id + "-fold" + side, [[p, 0, -3], [p, 7, 5], [p, 14, 6]], 0.88, "cedar"),
      line(id + "-foot" + side, [[p, 0, 5], [p, 7, -4]], 0.91, "cedar"),
      box(id + "-arm" + side, [p, 7.5, 0.5], [1.75, 1.2, 11], "sand"))
  }
  for (let i = -4; i <= 4; i++) {
    parts.push(line(id + "-cloth" + i, [[x + i, 5, -4], [x + i, 4, 3], [x + i, 13, 6]], 0.78, i % 3 ? cloth : "ivory"))
  }
  return parts
}

export default defineBuilding({
  name: "两个座位 · 靠海的那个给你", namespace: "unread-sunrise-pier", environment: "ink",
  palette: enamel,
  build() {
    const parts: Node[] = [
      ...chair(-12, "mine", "paint"), ...chair(12, "yours", "teal"),
      cyl("leg", [0, 3, 0], 1.4, 6, "walnut"), cyl("table", [0, 6, 0], 5.2, 1.5, "sand"),
      box("book", [0, 7.3, 2], [5, 1.2, 3], "porcelain"), box("bookmark", [1, 8, 2.4], [1, 1, 4], "paint"),
      cyl("pot", [0, 9, -3], 1.25, 5, "teal"), cyl("lid", [0, 12, -3], 1.25, 1.1, "gilt"),
      box("floor", [0, -1.6, 3], [59, 2, 41], "walnut"),
    ]
    for (let k = 0; k < 21; k++) parts.push(box("board" + k, [0, -0.5, -17 + 2 * k], [60, 1, 2], k % 3 ? "cedar" : "sand"))
    for (const side of [-1, 1]) {
      parts.push(cyl("cup" + side, [side * 3, 8, -1], 1.41, 2.8, side < 0 ? "paint" : "aqua"),
        cyl("tea" + side, [side * 3, 9.5, -1], 1.1, 1, "walnut"))
      for (let k = 0; k < 4; k++) {
        const p: Point = [side * 28, 0, -16 + k * 12]
        parts.push(cyl("post" + side + "-" + k, p, 1.7, 16, "walnut"),
          cyl("cap" + side + "-" + k, [p[0], 8, p[2]], 2, 2, "gilt"))
        if (k !== 3) parts.push(line("rope" + side + "-" + k, [[p[0], 6, p[2]], [p[0], 4, p[2] + 6], [p[0], 6, p[2] + 12]], 0, "ivory", true))
      }
      parts.push(cyl("spire" + side, [side * 28, 12, -16], 2, 6, "lamp"), cyl("shingle" + side, [side * 28, 16, -16], 3.2, 3, "teal", 0.4))
    }
    // The stair comes down behind the bench so there is no railing in the view.
    for (let k = 0; k < 79; k++) {
      const x = -k * 1.65, top = Math.min(36, Math.max(0, k - 13))
      parts.push(box("stair" + k, [x, top - 1.5, 23 + Math.min(k, 6)], [2.7, 3, 10], k % 3 ? "cedar" : "sand"))
      if (k % 6 === 0) for (const s of [-1, 1]) {
        const h = top + 13, z = 23 + Math.min(k, 6) + s * 4
        parts.push(cyl("piling" + k + "-" + s, [x, h / 2 - 7, z], 1.05, h, "walnut"),
          orb("torch" + k + "-" + s, [x, top + 6, z], 1.43, "lamp"))
      }
    }
    return parts
  },
})
