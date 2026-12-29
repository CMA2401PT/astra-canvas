import { defineBuilding } from "astra-canvas"
import { sprig } from "./needles.ts"

// 一片雪从枝尖挂到下垂的扇面。层与层之间能看见树干。
export default defineBuilding({
  name: "雪线冷杉",
  namespace: "spring-fir",
  params: { height: 18, spread: 4, cap: 0.68 },
  normalize: ({ height, spread, cap }) => ({
    height: Math.min(92, Math.max(5, Math.round(height))),
    spread: Math.min(28, Math.max(1, Math.round(spread))),
    cap: Math.min(1, Math.max(0, cap)),
  }),
  palette: {
    stem: { name: "冷杉干", color: "#463538", pattern: "plank" },
    deep: { name: "背光针叶", color: "#132c35", pattern: "leaf" },
    low: { name: "墨绿针叶", color: "#1c4144", pattern: "leaf" },
    young: { name: "向阳新梢", color: "#346158", pattern: "leaf" },
    edge: { name: "灰杉", color: "#58787b", pattern: "leaf" },
    snow: { name: "冠雪", color: "#e2eefc", texture: 0.17 },
    dim: { name: "阴雪", color: "#b4d1e3", texture: 0.17 },
  },
  fills: {
    whorls: {
      name: "层枝",
      preview: "low",
      apply({ local: [x, y, z], seed, params }) {
        return sprig(x, y, z, seed, params)
      },
    },
  },
  build({ params, random }) {
    const { height: h, spread: r } = params
    return [
      {
        id: "fir",
        kind: "box",
        size: [r * 2 + 1, h, r * 2 + 1],
        center: [0.5, h * 0.5, 0.5],
        fill: "whorls",
        params: {
          h,
          r,
          cap: params.cap,
          shift: random("branches") * 6.28,
          tiers: Math.max(3, Math.floor(h / 2.9)),
        },
      },
    ]
  },
})
