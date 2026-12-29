import { defineBuilding, type Fills, type Node } from "astra-canvas"
import { box, colors, limit } from "@/shared/lib/harbor-style.ts"

// 直段加两段半圆，跑道、看台和挑顶共用一个场芯轮廓。
const fills: Fills = {
  field: {
    name: "西岬竞技场",
    preview: "bayMint",
    apply({ local: [x, y, z], params: p }) {
      const d = Math.hypot(x, Math.max(Math.abs(z) - p.straight, 0))
      const level = Math.floor(y)
      if (d < 18) {
        if (level !== 0) return
        const u = Math.abs(x),
          v = Math.abs(z)
        if (u < 13 && v < p.straight + 10) {
          if ((z >= 0 && z < 1) || Math.abs(Math.hypot(x, z) - 5) < 0.48) return "porcelain"
          if (u > 12 || v > p.straight + 9 || (u < 6 && v > p.straight + 4 && (u > 5 || v < p.straight + 5)))
            return "porcelain"
        }
        return Math.floor((z + 40) / 5) % 2 ? "bayLawns" : "bayMint"
      }
      if (d < 24) return level === 0 ? (Math.floor(d) % 3 ? "bayCoral" : "bayLinen") : undefined
      if (d > 34) return
      const k = Math.floor(d - 24)
      if (level === k) return k % 4 === 0 ? "bayIvory" : x > 0 ? "bayBlue" : "bayTurq"
      if (k === 9 && level < 9) return "bayIvory"
      if (Math.abs(z) < p.straight + 7) {
        if (level === 11 && k >= 3) return "bayIvory"
        if ((level === 10 && k === 9) || (level === 12 && k === 3)) return "bayLead"
      }
    },
  },
}
export default defineBuilding({
  name: "西岬竞技场",
  params: { straight: 16 },
  fills,
  palette: colors(
    "bayIvory",
    "bayLinen",
    "bayLawns",
    "bayMint",
    "bayBlue",
    "bayCoral",
    "bayTurq",
    "bayLead",
    "bayLight",
  ),
  build({ params: p }) {
    const straight = limit(p.straight, 9, 36)
    const parts: Node[] = [box("bowl", [0, 6.5, 0], [68, 13, 68 + 2 * straight], "field", { straight })]
    for (const x of [-28, 28])
      for (const z of [straight + 18, -straight - 18]) {
        const id = "lamp-" + x + "-" + z
        parts.push(
          box(id, [x, 8, z], [2, 16, 2], "bayLead"),
          box(id + "-light", [x, 17, z], [5, 2, 2], "bayLight"),
        )
      }
    return parts
  },
})
