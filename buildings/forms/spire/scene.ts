import { defineBuilding, loft, regular, type Node, type Point } from "astra-canvas"

export default defineBuilding({
  name: "碧釉灯塔",
  params: { twist: 112 },
  palette: {
    peacock: { name: "孔雀蓝", color: "#116076", pattern: "tile", texture: 0.24 },
    lagoon: { name: "水青", color: "#38c4bf", pattern: "tile", texture: 0.22 },
    midnight: { name: "靛蓝", color: "#183856", pattern: "metal", texture: 0.1 },
  },
  fills: {
    glaze: {
      name: "层色釉",
      preview: "peacock",
      apply({ local: [x, y, z], distance, random }) {
        // 在距表面两格内挂釉，中间的空腔每六格添一道楼板。
        if (distance > 2) return Math.floor(y) % 6 === 0 ? "slate" : undefined
        if (y % 6 < 1) return "midnight"
        const wave = 2 * Math.sin(4 * Math.atan2(x, z) - y * 0.19) + (y % 6) + random()
        return wave > 5 ? "lagoon" : wave > 1 ? "peacock" : "midnight"
      },
    },
  },
  build({ params: { twist } }) {
    const body = loft([
      { y: 0, profile: regular(8, 15) },
      { y: 10, profile: regular(8, 13), turn: twist * 0.12 },
      { y: 30, profile: regular(8, 7), turn: twist * 0.5 },
      { y: 41, profile: regular(8, 8), turn: twist * 0.7 },
      { y: 54, profile: regular(8, 13), turn: twist },
      { y: 59, profile: regular(8, 9), turn: twist },
    ])
    const parts: Node[] = [{ id: "glaze", fill: "glaze", ...body }]
    for (let i = 0; i < 8; i++) {
      // 取出每层同一下标的角点做骨架，不必为改变扭转角度重画支撑。
      const points = body.points.filter((_, j) => j % 8 === i)
      const angle = ((twist - 45 * i) * Math.PI) / 180
      const radial = (y: number, r: number): Point => [r * Math.sin(angle), y, r * Math.cos(angle)]
      parts.push(
        { id: "rib" + i, kind: "line", radius: 1.1, points, fill: "porcelain" },
        {
          id: "fin" + i,
          kind: "line",
          radius: 0.7,
          sampling: "touch",
          points: [radial(55, 12), radial(62, 11), radial(68, 7), radial(71, 2)],
          fill: "gold",
        },
      )
    }
    parts.push(
      { id: "girdle", kind: "ring", center: [0, 54, 0], radius: 13, tube: 1.1, fill: "brass" },
      { id: "balcony", kind: "cylinder", center: [0, 58, 0], radius: 11, height: 2, fill: "midnight" },
      { id: "light", kind: "ellipsoid", center: [0, 63, 0], radii: [7, 8, 7], fill: "light" },
      { id: "pearl", kind: "point", center: [0, 72, 0], radius: 3, fill: "lagoon" },
      { id: "needle", kind: "cylinder", center: [0, 78, 0], height: 12, radius: 2, topRadius: 0.8, fill: "gold" },
    )
    return parts
  },
})
