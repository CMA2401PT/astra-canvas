import { defineBuilding } from "astra-canvas"

// 轴沿 X。轮心固定在局部原点，旋转的外缘与进水槽留一格空隙。
export default defineBuilding({
  name: "十二斗水轮",
  namespace: "confluence-wheel",
  params: { angle: 6 },
  palette: {
    spoke: { name: "辐条", color: "#a96d3e", pattern: "plank" },
    rim: { name: "轮毂", color: "#643d2c", pattern: "plank" },
    paddle: { name: "水斗", color: "#ba804d", pattern: "plank" },
    cuff: { name: "箍铁", color: "#413444", pattern: "metal" },
    glint: { name: "铆帽", color: "#f9c270", pattern: "metal" },
  },
  fills: {
    spokes: {
      name: "一轴双轮",
      preview: "spoke",
      apply({ local: [u, v, w], params: { angle } }) {
        const x = Math.abs(u),
          r = Math.hypot(v, w)
        const theta = Math.atan2(v, w) + (Math.PI * angle) / 180
        const sector = theta * 12
        const delta = Math.abs(Math.atan2(Math.sin(sector), Math.cos(sector))) / 12
        const rib = Math.sin(delta) * r < 0.87
        if (x > 3.5) return r <= 1.55 ? "cuff" : undefined
        if (r <= 1.6) return "cuff"
        if (r <= 2.9) return x > 2.5 ? "glint" : "rim"
        if (x > 1.5) {
          if (r < 8.6) return Math.abs(Math.sin(theta * 4)) * r < 3.3 ? (x > 2.5 ? "paddle" : "rim") : undefined
          if (r < 10.6) return rib && x > 2.5 ? "glint" : r < 9.35 ? "paddle" : "rim"
        }
        if (r >= 8.5 && r < 11 && rib) return "paddle"
        if (r >= 8.2 && r < 9.35) return "cuff"
      },
    },
  },
  build({ params: { angle } }) {
    return [
      {
        kind: "box",
        id: "drum",
        center: [0, 0, 0],
        size: [9, 23, 23],
        fill: "spokes",
        params: { angle },
      },
    ]
  },
  cameras: [{ id: "rim", name: "水斗", eye: [39, 18, 36], target: [0, 0, 0], fov: 29, rect: [0, 0, 1, 1] }],
})
