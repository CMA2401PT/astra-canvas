import { defineBuilding, type Node, type Point } from "astra-canvas"

// 小伸臂托住片状松针。枝端迎风的一侧比较平，背面垂出三五簇新芽。
export default defineBuilding({
  name: "石罅里的迎客松",
  namespace: "confluence-cliff-pine",
  seed: 1307,
  params: { height: 15, spread: 9, twist: 1 },
  normalize({ height, spread, twist }) {
    return {
      height: Math.min(30, Math.max(6, Math.round(height))),
      spread: Math.min(18, Math.max(3, Math.round(spread))),
      twist: Math.min(2, Math.max(0, twist)),
    }
  },
  palette: {
    bark: { name: "赤松", color: "#724126", pattern: "grain" },
    knot: { name: "树节", color: "#4f3330", pattern: "grain" },
    deep: { name: "云阴", color: "#1b4143", pattern: "leaf" },
    old: { name: "墨绿", color: "#28563e", pattern: "leaf" },
    green: { name: "松叶", color: "#456c35", pattern: "leaf" },
    lime: { name: "新梢", color: "#74903a", pattern: "leaf" },
    light: { name: "初晴", color: "#97ae3f", pattern: "leaf" },
  },
  fills: {
    spray: {
      name: "团扇松针",
      preview: "green",
      apply({ uvw: [u, v, w], random, params: { sun } }) {
        const radius = (u * 2 - 1) ** 2 + (w * 2 - 1) ** 2 + (v * 2 - 1) ** 2
        if (radius > 0.52 + 0.52 * random(2)) return
        const k = v * 0.72 + random(4) * 0.36 + sun * 0.51
        return k > 1.02 ? "light" : k > 0.88 ? "lime" : k > 0.65 ? "green" : k > 0.38 ? "old" : "deep"
      },
    },
  },
  build({ params: { height: h, spread: r, twist }, random }) {
    const theta = random("wind") * Math.PI * 2
    const move = (a: number, d: number, y: number): Point => [
      0.5 + d * Math.cos(a),
      0.5 + y,
      0.5 + d * Math.sin(a),
    ]
    const root: Point = [0.5, 0, 0.5]
    const elbow = move(theta - 1.1, r * twist * 0.13, h * 0.34)
    const fork = move(theta + 0.21, r * twist * 0.15, h * 0.58)
    const top = move(theta + 0.92, r * twist * 0.21, h * 0.87)
    const nodes: Node[] = [
      { id: "bole", kind: "line", points: [root, elbow, fork], radius: Math.max(0.89, h * 0.079), fill: "bark" },
      { id: "neck", kind: "line", points: [fork, top], radius: 0.89, fill: "knot" },
    ]
    const tint = random("sun") * 0.57
    for (let i = 0; i < (h >= 16 ? 5 : 4); i++) {
      const a = theta + i * 2.405 + random("turn-" + i) * 0.33
      const d = r * (0.48 + 0.18 * random("length-" + i))
      const y = h * (0.46 + 0.086 * i + 0.13 * random("rise-" + i))
      const center = i ? move(a, d, y) : top
      const half = r * (i ? 0.42 : 0.65)
      if (i)
        nodes.push({
          id: "arm-" + i,
          kind: "line",
          fill: "knot",
          points: [i <= 1 ? elbow : fork, move(a, d * 0.81, y - h * 0.13), center],
          radius: i <= 1 ? 0.88 : 0,
        })
      nodes.push({
        id: "crown-" + i,
        kind: "ellipsoid",
        center,
        radii: [half, Math.max(1.5, h * (i ? 0.13 : 0.17)), half * 0.9],
        fill: "spray",
        params: { sun: tint + (i ? 0.02 : 0.18) },
      })
      if (h < 12 && i) continue
      const tuft = move(a + 0.26, half * 0.6, 0.92)
      nodes.push({
        id: "bud-" + i,
        kind: "ellipsoid",
        center: [center[0] + tuft[0] - 0.5, center[1] + 0.8, center[2] + tuft[2] - 0.5],
        radii: [half * 0.71, Math.max(1.43, h * 0.12), half * 0.63],
        fill: "spray",
        params: { sun: tint + 0.21 },
      })
    }
    return nodes
  },
  cameras: [{ id: "bough", name: "云上", eye: [29, 17, 35], target: [0, 8, 0], fov: 31, rect: [0, 0, 1, 1] }],
})
