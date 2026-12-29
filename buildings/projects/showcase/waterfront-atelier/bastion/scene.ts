import { defineBuilding } from "astra-canvas"
import pagoda, { pagodaPlan } from "@/shared/architecture/chinese/jin-pagoda"
import lamp from "@/shared/props/lighting/paradise-lamp"

const { width } = pagodaPlan({ floors: 5 })
const r = Math.floor(width / 2) + 4
const h = 9

// 塔身与台身均用八面，斜角压一线鎏金，前垣以两格一级接花桥。
export default defineBuilding({
  name: "听云渡 · 东岬塔垣",
  environment: "ink",
  params: { tone: 0 },
  palette: {
    wall: { name: "垒石", color: "#646774", pattern: "brick" },
    band: { name: "玄砖", color: "#324150", pattern: "tile" },
    white: { name: "云石", color: "#e2d9c8", pattern: "tile" },
    jade: { name: "青玉", color: "#519e8b" },
    brass: { name: "鎏金", color: "#efad52", pattern: "metal" },
    cap: { name: "栏板", color: "#c8bda4", shape: "slab" },
    step: { name: "半阶", color: "#ccc8bc", shape: "slab" },
  },
  fills: {
    curtain: {
      name: "八角塔座与踏道",
      preview: "wall",
      apply({ local }) {
        const [u, y, v] = local.map(Math.floor),
          x = Math.abs(u),
          z = Math.abs(v)
        if (v > r) {
          const distance = v - r,
            top = h - Math.floor(distance / 2)
          if (x > 6) return
          if (x === 6 && y === top + 1) return distance % 2 ? "cap" : "white"
          if (y > top) return
          if (x === 6 || x === 5) return x === 5 && y === top ? "jade" : "band"
          return y === top ? (distance % 2 ? "step" : "white") : "wall"
        }
        const edge = Math.max(x, z, Math.round((x + z) * Math.SQRT1_2))
        const d = r - edge,
          t = Math.min(x, z)
        if (d < 0) return
        if (y > h) {
          if (d || (v === r && x < 6)) return
          if (!(t % 4) || t === 14) return y === h + 3 ? "brass" : "white"
          return y === h + 1 ? "cap" : undefined
        }
        if (y === h) return d === 2 ? "jade" : d === 1 ? "band" : "white"
        if (y === h - 1 || y === 1) return "band"
        if (y === h - 2) return t % 4 ? "jade" : "brass"
        if (d === 0 && (t === 8 || t === 9 || !t)) return "white"
        return "wall"
      },
    },
  },
  build({ place, measure, params: { tone } }) {
    const base = measure(lamp).min[1]
    return [
      {
        id: "rampart",
        kind: "box",
        fill: "curtain",
        size: [2 * r + 1, h + 3, 2 * r + 2 * h],
        center: [0.5, 1 + (h + 3) / 2, h],
      },
      place("pagoda", pagoda, { params: { floors: 5, tone }, transform: { translate: [0, h + 1, 0] } }),
      ...[-1, 1].map((s) =>
        place("lamp-" + s, lamp, { transform: { translate: [s * 8, h + 1 - base, r - 3] } }),
      ),
    ]
  },
})
