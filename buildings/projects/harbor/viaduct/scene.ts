import { defineBuilding, type Node, type Fills } from "astra-canvas"
import { colors, box, TAU, limit } from "@/shared/lib/harbor-style.ts"

const fills: Fills = {
  boardwalk: {
    name: "弧桥与白栏杆",
    preview: "bayIvory",
    apply({ local: [x, y, z], params: p }) {
      const d = Math.abs(Math.hypot(x, z) - p.radius)
      if (x < 0 || d > p.width / 2) return
      if (y < 4) return d > p.width / 2 - 1 ? "bayIvory" : "bayLead"
      if (d > p.width / 2 - 1) return "porcelain"
      return y < 5 ? "bayOak" : undefined
    },
  },
}
export default defineBuilding({
  name: "月牙栈桥",
  palette: colors("bayIvory", "bayOak", "bayLead", "bayLight"),
  fills,
  params: { span: 82, width: 6 },
  build({ params: p }) {
    const r = limit(p.span, 24, 160) / 2,
      w = limit(p.width, 4, 12)
    const parts: Node[] = [
      box("deck", [(r + w / 2) / 2, 4.5, 0], [r + w / 2, 3, 2 * r + w], "boardwalk", { radius: r, width: w }),
    ]
    const count = Math.round(r / 4)
    for (let i = 0; i <= count; i++) {
      const t = (TAU * i) / count / 2
      const x = Math.sin(t) * r,
        z = Math.cos(t) * r
      parts.push({ kind: "cylinder", id: "leg-" + i, center: [x, 2, z], radius: 1.65, height: 4, fill: "bayLead" })
      for (const side of [-1, 1]) {
        const id = "lamp-" + i + "-" + side
        const ax = Math.sin(t) * (r + (side * (w - 1)) / 2),
          az = Math.cos(t) * (r + (side * (w - 1)) / 2)
        parts.push(
          box(id, [ax, 6, az], [1.2, 2, 1.2], "bayLead"),
          box(id + "-glass", [ax, 7.5, az], [1.2, 1, 1.2], "bayLight"),
        )
      }
    }
    return parts
  },
})
