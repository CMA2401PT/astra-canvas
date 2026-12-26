import { defineBuilding } from "astra-canvas"

export default defineBuilding({
  name: "海岛乔木",
  namespace: "grove",
  params: { height: 9, flower: 0 },
  palette: {
    dark: { name: "深松", color: "#25452e", pattern: "leaf", texture: 0.41 },
    sage: { name: "香樟", color: "#486a35", pattern: "leaf", texture: 0.35 },
    fern: { name: "春芽", color: "#7e9b47", pattern: "leaf", texture: 0.29 },
    rose: { name: "樱粉", color: "#e9acbc", pattern: "leaf", texture: 0.28 },
    snow: { name: "白樱", color: "#f6e1e3", pattern: "leaf", texture: 0.2 },
  },
  fills: {
    canopy: {
      name: "斑驳树冠",
      preview: "sage",
      apply({ uvw: [u, v, w], params, random }) {
        const x = 2 * u - 1,
          z = 2 * w - 1
        if (x * x + z * z + (v * 2 - 1) ** 2 > 0.72 + random() * 0.41) return
        const light = v * 0.56 + random(1) * 0.66
        if (params.flower) return light > 0.71 ? "snow" : "rose"
        return light > 0.91 ? "fern" : light > 0.53 ? "sage" : "dark"
      },
    },
  },
  build({ params: { height, flower } }) {
    const d = flower ? 7 : height > 9 ? 7 : 5,
      h = Math.ceil(height * 0.75)
    return [
      {
        id: "stem",
        kind: "cylinder",
        radius: 0.67,
        center: [0, height * 0.32, 0],
        height: height * 0.64,
        fill: "wood",
      },
      {
        id: "crown",
        kind: "box",
        center: [0, height - h * 0.5, 0],
        size: [d, h, d],
        fill: "canopy",
        params: { flower },
      },
    ]
  },
})
