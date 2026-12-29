import { defineBuilding } from "astra-canvas"
import hall, { hallPlan } from "@/shared/architecture/chinese/jade-hall"

// 与上部柱网共用同一把尺。道路接在东西两个桥头，河岸沿外侧石墩布置。
export function bridgePlan(bays = 7) {
  const frame = { bays: Math.min(9, Math.max(5, bays)), rows: 1, open: 1 }
  const [{ w, d }] = hallPlan(frame)
  const half = (w - 1) / 2 + 3
  return { frame, half, depth: d + 6, riverWidth: 2 * (half - 6), landing: half + 11 }
}

export default defineBuilding({
  name: "青瓦朱廊 · 三券廊桥",
  params: { bays: 7 },
  fills: {
    arches: {
      name: "石拱、分水墩与桥头踏步",
      preview: "slate",
      apply({ local, params: { half }, random }) {
        const x = Math.abs(Math.floor(local[0])),
          z = Math.abs(Math.floor(local[2]))
        const y = Math.floor(local[1])
        if (x > half) {
          const tread = 5 - Math.floor((x - half - 1) / 2)
          if (y < 0 || y > tread + 1) return
          if (z >= 6) return y === tread + 1 ? "porcelain" : "slate"
          if (y > tread) return
          return y === tread ? "marble" : "rock"
        }
        // 三个券洞，一大两小。桥墩向水面以下延伸，拱脚留在河床上。
        const center = Math.floor(half * 0.39)
        const foot = center + 4,
          bank = half - 4
        const radius = x <= center + 2 ? center : (bank - foot) / 2
        const dx = x <= center + 2 ? x : Math.abs(x - (foot + bank) / 2)
        const arch = Math.hypot(dx / radius, Math.max(0, y + 3) / (x <= center + 2 ? 6 : 4))
        if (arch < 1) return
        if (y > 4) return
        if (y === 4) return "wood"
        if (z === 7 && arch > 1.21 && y > 0) return
        if (z >= 6 && arch < 1.21) return "limestone"
        return random() < 0.76 ? "slate" : "silver"
      },
    },
  },
  build({ params, place }) {
    const { frame, half, depth, landing } = bridgePlan(params.bays)
    return [
      {
        id: "span",
        kind: "box",
        fill: "arches",
        center: [0.5, -0.5, 0.5],
        size: [2 * landing + 1, 15, depth],
        params: { half },
      },
      place("gallery", hall, { params: frame, transform: { translate: [0, 5, 0] } }),
    ]
  },
})
