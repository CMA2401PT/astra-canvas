import { defineBuilding, type Node, type Point } from "astra-canvas"

export default defineBuilding({
  name: "绯樱",
  params: { height: 12, spread: 5.4 },
  fills: {
    sakura: {
      name: "初绽",
      preview: "blossom",
      apply({ random, uvw: [, y] }) {
        if (random(2) < 0.08) return
        const light = y + 0.75 * random(3)
        if (light > 1.45) return "porcelain"
        if (light > 1.14) return "blush"
        return light < 0.34 ? "pine" : "blossom"
      },
    },
  },
  build({ params: { height: h, spread: r }, random }) {
    const joint: Point = [0, h * 0.33, 0]
    const branches: Node[] = [
      {
        id: "trunk",
        kind: "line",
        points: [[0, 0, 0], joint, [1, h * 0.55, 0], [0, h * 0.8, 0]],
        radius: 0.86,
        fill: "wood",
      },
    ]
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * 2 * (i / 5 + random(i + "-angle") * 0.06),
        s = Math.sin(a),
        c = Math.cos(a)
      const distance = i === 5 ? 0 : r * (0.5 + 0.22 * random(i + "-length"))
      const y = i === 5 ? h * 0.85 : h * (0.51 + 0.22 * random(i + "-height"))
      const center: Point = [distance * s, y, distance * c]
      if (i < 5)
        branches.push({
          id: "branch" + i,
          kind: "line",
          points: [joint, [distance * 0.65 * s, h * 0.46, distance * 0.65 * c], center],
          sampling: "touch",
          radius: 0.23,
          fill: "wood",
        })
      branches.push({
        id: "crown" + i,
        kind: "ellipsoid",
        center,
        radii: [r * 0.61, h * 0.2, r * 0.61],
        fill: "sakura",
      })
    }
    return branches
  },
})
