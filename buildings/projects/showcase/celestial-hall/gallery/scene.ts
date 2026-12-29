import { defineBuilding, difference, loft, regular, type Node, type Point } from "astra-canvas"
import { finish, revolve, stone } from "../stone.ts"

// 沿 X 排三跨，圆刀和直刀都穿出墙面。保留同一份券洞网格供两廊重复使用。
const bay = difference(
  { kind: "box", center: [0, 13, 0], size: [24, 26, 6] },
  { kind: "cylinder", center: [0, 0, 0], radius: 8.5, height: 10,
    transform: { rotate: [90, 0, 0], translate: [0, 13, 0] } },
  { kind: "box", center: [0, 6, 0], size: [17, 14, 12] },
)

// 六棱金肋沿放样截面转动。收腰处开出回转灯杯，星尖从灯芯拔起。
function needle(id: string, x: number, hand: number, night: number, low: boolean): Node {
  const { tile, shade, lamp, ashlar } = finish(night)
  const shaft = loft(
    [[0, 9, 0], [4, 9, 0], [7, 6.4, 0], [26, 4, 32], [36, 4.6, 58], [39, 6.2, 60]]
      .map(([y, r, turn]) => ({ y, profile: regular(6, r, 30), turn: hand * turn })),
    { smooth: true, steps: 3 },
  )
  const children: Node[] = [
    { id: id + "-stem", ...shaft, fill: shade },
    { id: id + "-foot", kind: "cylinder", radius: 9.6, height: 2, center: [0, 1, 0], fill: ashlar },
    { id: id + "-belt", kind: "cylinder", radius: 9, height: 1, center: [0, 3.5, 0], fill: "gold" },
    {
      id: id + "-bowl", ...revolve([[2, 39], [6, 39], [8, 41], [8, 42], [5, 42], [2, 40]]),
      fill: "gold",
    },
    { id: id + "-heart", kind: "ellipsoid", center: [0, 44, 0], radii: [3.4, 5, 3.4], fill: lamp },
    { id: id + "-point", fill: tile, ...loft([
      { y: 48, profile: regular(4, 2.8) }, { y: 53, profile: regular(4, 4.6) },
      { y: 64, profile: regular(4, 0.8) },
    ]) },
    { id: id + "-tip", kind: "point", center: [0, 64, 0], radius: 1.3, fill: "sun" },
  ]
  for (let i = 0; i < 6; i++) {
    const points = shaft.points.filter((_, j) => j % 6 === i).slice(1)
    children.push({ id: id + "-fillet-" + i, kind: "line", radius: 0.87, points, fill: i % 2 ? "gold" : tile })
  }
  for (let i = 0; i < 4; i++) {
    const ray = (y: number, r: number): Point => [r * Math.cos(i * Math.PI / 2), y, r * Math.sin(i * Math.PI / 2)]
    children.push({
      id: id + "-prong-" + i, kind: "line", radius: 0.84, sampling: "touch", fill: "brass",
      points: [ray(42, 6), ray(48, 6), ray(53, 4), ray(62, 1)],
    })
  }
  return { id, kind: "group", children, transform: { translate: [x, 0, 0], scale: [1, low ? 0.72 : 1, 1] } }
}

export default defineBuilding({
  name: "量星 · 三券双表廊",
  params: { night: 0, side: 1 },
  environment: "ink",
  palette: stone,
  fills: {
    parapet: {
      name: "连珠压脊", preview: "jade",
      apply({ local, params: { night } }) {
        const x = Math.abs(local[0]), z = Math.abs(local[2])
        if (z > 4) return "pearl"
        const gem = Math.abs((x % 12) - 6) + z
        if (gem < 1) return "sun"
        return gem < 3 || z > 3 ? "gold" : finish(night).tile
      },
    },
    voussoirs: {
      name: "镶金拱石", preview: "pearl",
      apply({ local: [x, y], params: { night } }) {
        const { ashlar, tile, lamp } = finish(night)
        const lip = Math.hypot(x, Math.max(y - 13, 0)) - 8.5
        if (y < 2) return "brass"
        if (lip < 1 || (y > 12 && lip >= 2 && lip < 3)) return "gold"
        if (lip < 2) return tile
        if (Math.abs(x) < 1.6 && y > 21) return lamp
        return ashlar
      },
    },
  },
  build({ params: { night, side: face } }) {
    const { ashlar, lamp, tile, shade } = finish(night)
    const nodes: Node[] = []
    for (const x of [-24, 0, 24]) {
      nodes.push({ id: "arch-" + x, ...bay, fill: "voussoirs", params: { night }, transform: { translate: [x, 0, 0] } })
    }
    for (const [y, width, fill] of [[26.5, 9, "gold"], [27.5, 10, shade], [28.5, 12, tile], [29.5, 10, "parapet"]] as const)
      nodes.push({ id: "frieze-" + y, kind: "box", center: [0, y, 0], size: [82, 1, width], fill, params: { night } })
    for (const side of [-1, 1]) {
      nodes.push(needle(side === 1 ? "dawn" : "dusk", side * 44, side, night, side !== face))
      for (const z of [-3, 3]) {
        const x = side * 12
        nodes.push({
          id: "column-" + x + "-" + z,
          ...revolve([[0.6, 0], [3.4, 0], [3.4, 3], [2.2, 5], [1.7, 21], [3.2, 24], [3.2, 26], [0.6, 26]]),
          fill: ashlar, transform: { translate: [x, 0, z] },
        })
      }
      for (const x of [-30, -18, -6, 6, 18, 30]) {
        nodes.push({ id: "star-" + x + "-" + side, kind: "point", radius: 1.5, center: [x, 28, 5 * side], fill: lamp })
      }
    }
    return nodes
  },
})
