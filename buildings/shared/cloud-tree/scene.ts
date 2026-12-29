import { defineBuilding, type Fill, type Node, type Point } from "astra-canvas"

function canopy(blossom: boolean): Fill {
  return {
    name: blossom ? "樱云" : "青云",
    preview: blossom ? "cherry" : "oak",
    apply({ uvw: [u, v, w], random }) {
      // 云心不断，只在外壳疏叶。高处的叶子偏亮，冠底保留较深的色块。
      const edge = (2 * u - 1) ** 2 + (2 * w - 1) ** 2
      const shell = edge + (2 * v - 1) ** 2
      if (edge > 0.16 && shell > 0.6 + 0.54 * random()) return
      const light = random(1) + (v - 0.5) * 0.68
      if (!blossom) return light > 0.5 ? "oak" : "birch"
      if (shell > 0.56 && random(2) < 0.2) return "blush"
      return light > 0.29 ? "cherry" : "rose"
    },
  }
}

// 新天堂 B329、B380 的树身高 29、27 格，都是根部 4–7 格收为单干，上行 16 格才见叶。
// B329 的两层叶量峰值相距 4 格。这里让高低枝各自托起一片偏冠，换季不改变枝形。
export default defineBuilding({
  name: "云冠花树",
  seed: 825,
  params: { height: 18, width: 17, blossom: 1 },
  palette: {
    spruce: { name: "老杉皮", color: "#503522", pattern: "grain", texture: 0.5 },
    knot: { name: "树瘤", color: "#423534", texture: 0.4 },
    oak: { name: "青叶", color: "#638632", pattern: "leaf", texture: 0.48 },
    birch: { name: "阴叶", color: "#42643c", pattern: "leaf", texture: 0.48 },
    cherry: { name: "初樱", color: "#ffbed2", pattern: "leaf", texture: 0.4 },
    rose: { name: "绯樱", color: "#ee85a6", pattern: "leaf", texture: 0.35 },
    blush: { name: "透粉", color: "#fd9bac", pattern: "glass", opacity: 0.62 },
  },
  fills: {
    bark: {
      name: "深浅树皮",
      preview: "spruce",
      apply: ({ random }) => random() < 0.22 ? "knot" : "spruce",
    },
    flowers: canopy(true),
    leaves: canopy(false),
  },
  build({ params, random }) {
    const h = Math.round(Math.max(10, Math.min(30, params.height)))
    const w = Math.round(Math.max(9, Math.min(28, params.width)))
    const angle = random("lean") * 2 * Math.PI
    const reach = (a: number, r: number, y: number): Point => [r * Math.cos(a), y, r * Math.sin(a)]
    const bend = reach(angle + 2.7, w * 0.055, h * 0.24)
    const fork = reach(angle, w * 0.066, h * (0.36 + random("fork") * 0.08))
    const parts: Node[] = [
      {
        id: "root", kind: "cylinder", center: [0.25, h * 0.095, 0.25],
        radius: 1.32 + h / 75, topRadius: 0.51, height: h * 0.19, fill: "bark",
      },
      { id: "trunk", kind: "line", points: [[0.25, 0, 0.25], bend, fork], fill: "bark" },
    ]

    // 外缘的小簇偏向枝条一侧，留出可看见枝杈和天空的空隙。
    function cloud(id: string, [x, y, z]: Point, r: number, rise: number) {
      const rx = Math.min(r, w / 2 - Math.abs(x))
      const rz = Math.min(r * (0.88 + random(id) * 0.24), w / 2 - Math.abs(z))
      parts.push({
        id, kind: "ellipsoid", center: [x, y, z], radii: [rx, rise, rz],
        fill: params.blossom ? "flowers" : "leaves",
      })
    }
    for (const [id, turn, span, level, size] of [
      ["leader", 0, 0.17, 1, 0.27],
      ["sweep", 2.2, 0.28, 0.68, 0.23],
      ["wing", -2.14, 0.27, 0.75, 0.21],
      ["spur", 1.12, 0.32, 0.56, 0.14],
    ] as const) {
      const a = angle + turn + (random(id + "-turn") - 0.5) * 0.48
      const r = size * w * (0.92 + 0.16 * random(id + "-size"))
      const rise = Math.max(1.15, Math.min(r * 0.86, size * h * 0.48))
      const y = level === 1 ? h - rise : h * (level + (random(id + "-lift") - 0.5) * 0.09)
      const tip = reach(a, span * w, y)
      const joint = reach(a + 0.25, w * span * 0.78, y - (y - fork[1]) * 0.44)
      const start = id === "spur" ? bend : fork
      parts.push({ id, kind: "line", points: [start, joint, tip], fill: "bark" })
      cloud(id + "-crown", tip, r, rise)
      if (id === "spur") continue
      const side = random(id + "-side") < 0.5 ? 1 : -1
      const fringe = reach(a + side * 0.63, w * (span + 0.05), y - rise * 0.48)
      cloud(id + "-fringe", fringe, r * 0.72, Math.max(1, rise * 0.77))
    }
    return parts
  },
})
