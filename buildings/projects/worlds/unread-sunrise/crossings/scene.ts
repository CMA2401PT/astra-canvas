import { defineBuilding, type Node, type Point } from "astra-canvas"
import { box, cyl, enamel, group, hoop, line, orb, tau } from "../atelier.ts"
import { height } from "../islands/relief.ts"
import { signed } from "../archive/print.ts"

function cutter(index: number, at: Point, size: number, rotation: number) {
  const red = index % 2 ? "paint" : "teal"
  const nodes: Node[] = [
    orb("keel", [0, 1, 0], [22, 3.5, 6.6], "walnut"),
    orb("hull", [0, 3, 0], [23, 3.1, 7], "porcelain"),
    orb("deck", [0, 5, 0], [20, 1.8, 6.5], "sand"),
    cyl("mast", [1, 26, 0], 1.06, 44, "cedar"),
    line("jib", [[20, 5, 0], [1, 44, 0], [-19, 5, 0]], 0, "ivory"),
    line("boom", [[2, 9, 1], [-19, 9, 1]], 1, "cedar"),
    { id: "fore", kind: "face", points: [[4, 10, 0], [4, 34, 0], [17, 10, 0]], thickness: 1.26, fill: red },
    { id: "main", kind: "face", points: [[0, 10, 0], [0, 44, 0], [-18, 10, 0]], thickness: 1.26, fill: "porcelain" },
    { id: "pennant", kind: "face", points: [[1, 48, 0], [1, 43, 0], [-10, 46, 0]], thickness: 1.38, fill: "paint" },
    orb("masthead", [1, 48, 0], 1.76, "lamp"),
  ]
  for (const side of [-1, 1]) {
    nodes.push(line("wash" + side, [[22, 0.7, 0], [3, 0.6, side * 9], [-24, 0.5, side * 13], [-42, 0.5, side * 20]], 0, "mist", true))
  }
  return group("ship" + index, nodes, at, rotation, size)
}

function receiver(id: string, x: number, z: number, r: number, rot: number) {
  const y = height(x, z)
  const dish: Node[] = [
    box("dish", [0, 3, 0], [r * 2, 12, r * 2], "bowl", { r }),
    hoop("lip", [0, 0.31 * r, 0], r - 0.5, 1.1, "gilt"), orb("feed", [0, 0.69 * r, 0], 2.3, "lamp"),
  ]
  for (let i = 0; i < 3; i++) {
    const a = tau * i / 3
    dish.push(line("beam" + i, [[0, r * 0.69, 0], [r * Math.cos(a), 0.3 * r, r * Math.sin(a)]], 0.83, "midnight"))
  }
  return group(id, [
    cyl("base", [0, 3, 0], r * 0.65, 16, "midnight"), cyl("stripe", [0, 10, 0], r * 0.71, 3, "gilt"),
    cyl("axle", [0, 15, 0], 6, 10, "teal", 3), group(id + "-antenna", dish, [0, 19, 0], [43, rot, 0]),
  ], [x, y, z])
}

export default defineBuilding({
  name: "回信 · 帆船和深空天线", namespace: "unread-sunrise-crossing", environment: "ink", palette: enamel,
  fills: {
    bowl: { name: "射电接收器", preview: "ivory", apply({ local: [x, y, z], params: { r } }) {
      const d = Math.hypot(x, z)
      if (d > r || Math.abs(y - 0.31 * d * d / r) > 1.23) return
      return d < 4 ? "midnight" : "ice"
    } },
    signature: { name: "收件人的名字", preview: "lamp", apply({ local: [x, y] }) {
      return signed(x + 10, 4 - y) ? "lamp" : "midnight"
    } },
  },
  build() {
    const nodes: Node[] = [
      cutter(0, [-144, 0, 86], 0.79, -12), cutter(1, [56, 0, 204], 1.08, 151), cutter(2, [116, 0, -162], 0.69, 31),
      cutter(3, [361, 0, -58], 0.91, -11), cutter(4, [-391, 0, 253], 0.79, -22), cutter(5, [351, 0, 323], 1.04, 148),
      receiver("ear", 221, -230, 25, -28), receiver("listen", 82, -60, 19, -42),
      receiver("echo", 431, -214, 23, 21),
      group("named", [box("board", [0.5, 0.5, 0], [25, 11, 2], "signature"),
        box("frame", [0.5, 0.5, -2], [27, 13, 3], "gilt")], [266, 15, 235]),
    ]
    for (let i = 0; i < 8; i++) {
      const x = -85 + i * 15, y = 77 + 0.5 * (i - 2) ** 2 + 5 * Math.cos(i * 2.35), z = -197 - 13 * i
      const r = 3.6 + 1.25 * Math.sin(i)
      nodes.push(line("gull-" + i, [[x - r * 2, y + r, z], [x - r, y + r * 0.95, z - 1], [x, y, z],
        [x + r, y + r * 0.95, z + 1], [x + r * 2, y + r, z]], 0.98, "midnight", true))
    }
    for (let i = 0; i <= 15; i++) {
      const a = (i + 1) * Math.PI / 17, x = 266 + 158 * Math.cos(a), z = 149 + 123 * Math.sin(a)
      nodes.push(cyl("buoy" + i, [x, 3, z], 1.47, 10, "brass"), orb("lantern" + i, [x, 9, z], 2.37, i % 3 ? "lamp" : "mist"))
    }
    return nodes
  },
})
