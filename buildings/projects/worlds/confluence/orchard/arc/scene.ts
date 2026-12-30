import { defineBuilding } from "astra-canvas"

export default defineBuilding({
  name: "初弦桥",
  namespace: "confluence-lune",
  params: { span: 40 },
  normalize({ span }) {
    return { span: 2 * Math.max(15, Math.min(30, Math.round(span / 2))) }
  },
  palette: {
    block: { name: "砂灰条石", color: "#a4998b", pattern: "brick" },
    chalk: { name: "石灰石", color: "#f1e1cb", texture: 0.15 },
    ink: { name: "青灰石", color: "#666875" },
    step: { name: "半级石阶", color: "#d6cabb", shape: "slab" },
    wall: { name: "白玉栏", color: "#f7e8d7", shape: "fence" },
    top: { name: "望柱", color: "#fff5df", shape: "slab" },
    coin: { name: "金瓣", color: "#f2bd62" },
    amber: { name: "拱灯", color: "#ffb054", glow: 0.8 },
    cap: { name: "铜笠", color: "#904a34", shape: "slab" },
  },
  fills: {
    course: {
      name: "拱券与栏板",
      preview: "chalk",
      apply({ local, params: { half }, random }) {
        const [i, y, j] = local.map(Math.floor)
        const x = Math.abs(i),
          z = Math.abs(j)
        const rise = Math.round(10 * Math.cos(((x / half) * Math.PI) / 2) ** 2)
        const h = Math.ceil(rise / 2)
        const r = Math.hypot(x / (half - 5), Math.max(0, y + 8) / 11)
        if (y === h) return z === 5 ? "chalk" : rise % 2 ? "step" : z === 4 ? "block" : "chalk"
        if (y > h) {
          if (z < 5) return
          if (x === 0 || x === half || x % 5 === 0) {
            if (y <= h + 2) return "chalk"
            if (y === h + 3) return "coin"
            if (x === half - 5) return y === h + 6 ? "cap" : y <= h + 5 ? "amber" : undefined
            return
          }
          return y === h + 2 ? "top" : y === h + 1 ? "wall" : undefined
        }
        if (r < 1) return
        if (z === 5) {
          if (r < 1.11) return "chalk"
          if (r < 1.19 || y === h - 1) return "ink"
        }
        return random(2) < 0.21 ? "chalk" : "block"
      },
    },
  },
  build({ params: { span } }) {
    return [
      {
        id: "arc",
        kind: "box",
        center: [0.5, 0.5, 0.5],
        size: [span + 1, 23, 11],
        fill: "course",
        params: { half: span / 2 },
      },
    ]
  },
  cameras: [{ id: "front", name: "初弦", eye: [31, 26, 63], target: [0, 0, 0], fov: 30, rect: [0, 0, 1, 1] }],
})
