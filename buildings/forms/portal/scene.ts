import { defineBuilding, difference, type Node, type Point } from "astra-canvas"

export default defineBuilding({
  name: "金边拱门",
  params: { span: 12 },
  build({ params: { span } }) {
    const r = span / 2,
      spring = 7,
      height = spring + r + 3
    const arch = difference(
      { kind: "box", center: [0, height / 2, 0], size: [span + 9, height, 4] },
      {
        kind: "cylinder",
        center: [0, 0, 0],
        radius: r,
        height: 8,
        transform: { rotate: [90, 0, 0], translate: [0, spring, 0] },
      },
      { kind: "box", center: [0, spring / 2 - 0.5, 0], size: [span, spring + 1, 10] },
    )
    const rim: Point[] = [[r, 0, 2]]
    for (let i = 0; i <= 12; i++) {
      const angle = (i * Math.PI) / 12
      rim.push([r * Math.cos(angle), spring + r * Math.sin(angle), 2])
    }
    rim.push([-r, 0, 2])
    const parts: Node[] = [
      { id: "arch", fill: "marble", ...arch },
      { id: "rim", kind: "line", fill: "brass", radius: 0.4, points: rim, sampling: "touch" },
      { id: "key", kind: "box", center: [0, height - 1.5, 2], size: [2, 4, 2], fill: "gold" },
      { id: "lintel", kind: "box", center: [0, height - 0.5, 0], size: [span + 9, 1, 5], fill: "porcelain" },
    ]
    for (const side of [-1, 1]) {
      const x = side * (r + 3)
      parts.push(
        {
          id: "column" + side,
          kind: "cylinder",
          center: [x, height / 2, 2],
          height,
          radius: 1.6,
          topRadius: 1.2,
          fill: "porcelain",
        },
        { id: "base" + side, kind: "box", center: [x, 1, 2], size: [4, 2, 4], fill: "slate" },
        { id: "capital" + side, kind: "box", center: [x, height - 2, 2], size: [4, 2, 4], fill: "gold" },
        { id: "tile" + side, kind: "box", center: [x, height - 5, 3], size: [2, 3, 2], fill: "patina" },
      )
    }
    return parts
  },
})
