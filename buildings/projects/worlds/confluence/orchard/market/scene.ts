import { defineBuilding, type Node, type Sample } from "astra-canvas"
import { beam, box } from "../carpentry.ts"

// 南边看得见柜台，北边上货。中间留一条搬麦包的通道，帐面随横杆起伏。
function canopy({ local }: Sample) {
  const [x, y, z] = local.map(Math.floor)
  const u = Math.abs(x),
    v = Math.abs(z)
  const eave = 11 - Math.floor((v + 1) * 0.5) - +(u <= 3 && v > 1)
  if (y === eave) {
    if (u === 8 || !v) return "edge"
    if (v === 5 || u === 7 || (u + v) % 7 === 0) return "flax"
    return u === 6 ? "marigold" : "cloth"
  }
  if (v === 5 && y === eave - 1) return u % 2 ? "flax" : "marigold"
  if (v === 5 && y === eave - 2 && u % 2 === 0) return "red"
}

function handcart(): Node[] {
  const parts = [
    box("axle", "walnut", [-13, 2, 0], [-7, 2, 0]),
    box("cart-bed", "oak", [-12, 3, -4], [-8, 3, 3]),
    box("cart-end", "oak", [-12, 4, -4], [-8, 5, -4]),
    box("wheat", "grain", [-11, 4, -3], [-9, 5, 1]),
    box("sheaf", "grain", [-11, 6, -3], [-10, 6, 0]),
    box("sack", "crate", [-11, 4, 2], [-10, 4, 3]),
    box("rice", "linen", [-9, 4, 2]),
  ]
  for (const x of [-12, -8]) {
    const w = x < -10 ? x - 1 : x + 1
    parts.push(
      box("hub-" + x, "golden", [w, 2, 0]),
      box("rails-" + x, "rail", [x, 4, -4], [x, 4, 3]),
      beam("handle-" + x, "oak", [
        [x, 3, 3],
        [x, 1, 6],
      ]),
      box("foot-" + x, "walnut", [x, 1, 4], [x, 2, 4]),
    )
    for (const j of [-1, 1]) {
      parts.push(
        box("tire-" + x + "." + j, "walnut", [w, 2, j]),
        box("tread-" + x + "." + j, "walnut", [w, 2 + j, -1], [w, 2 + j, 1]),
      )
    }
  }
  return parts
}

export default defineBuilding({
  name: "麦车与果摊",
  namespace: "confluence-harvest",
  palette: {
    red: { name: "穗子", color: "#c53622" },
    cloth: { name: "柿红帐面", color: "#de6a2d", texture: 0.19 },
    marigold: { name: "菊黄织锦", color: "#f4a229", texture: 0.16 },
    flax: { name: "麻布", color: "#ffefcf", texture: 0.16 },
    edge: { name: "滚边", color: "#953c29" },
    oak: { name: "枣木", color: "#b47d40", pattern: "plank" },
    walnut: { name: "沉木", color: "#5f3425", pattern: "plank" },
    rail: { name: "车沿", color: "#ae6832", shape: "fence" },
    crate: { name: "竹笼", color: "#946231", pattern: "grain" },
    golden: { name: "门钉", color: "#ebb447" },
    lamp: { name: "蜜灯", color: "#ffc353", glow: 0.82 },
    grain: { name: "禾捆", color: "#f2b933", texture: 0.32 },
    pumpkin: { name: "甜瓜", color: "#f28126", texture: 0.35 },
    melon: { name: "青瓜", color: "#92ae3d", texture: 0.32 },
    linen: { name: "白绢", color: "#ffebc8", shape: "slab" },
    leaf: { name: "茶青", color: "#36725c", pattern: "leaf" },
  },
  fills: { fabric: { name: "柿红遮阳布", preview: "cloth", apply: canopy } },
  build() {
    const parts = [
      box("awning", "fabric", [-8, 4, -5], [8, 11, 5]),
      box("ridge", "walnut", [-8, 10, 0], [8, 10, 0]),
      box("shelf", "oak", [-5, 1, -3], [5, 1, -2]),
      box("baskets", "crate", [1, 2, -3], [4, 3, -2]),
      box("baskets-top", "linen", [1, 4, -3], [3, 4, -2]),
      box("tea", "leaf", [-5, 2, -3], [-2, 3, -3]),
      box("bales", "grain", [8, 1, -2], [10, 2, 1]),
      box("bin", "crate", [8, 1, 2], [9, 2, 3]),
      box("counter", "oak", [-5, 1, 2], [2, 2, 4]),
      box("counter-edge", "walnut", [-5, 1, 4], [2, 1, 4]),
      ...handcart(),
    ]
    for (const s of [-1, 1]) {
      const x = s * 6
      parts.push(
        box("beam-" + x, "walnut", [x, 8, -4], [x, 8, 4]),
        box("tent-post-" + x, "walnut", [x, 1, 0], [x, 11, 0]),
        box("pin-" + x, "golden", [x, 12, 0]),
        box("cap-" + x, "red", [x - s, 6, 4], [x - s, 8, 4]),
        box("hanging-" + x, "lamp", [x - s, 5, 4]),
      )
      for (const z of [-4, 4]) {
        parts.push(box("foot-" + x + "." + z, "walnut", [x, 1, z], [x, 8, z]))
        parts.push(box("band-" + x + "." + z, "golden", [x, 2, z]))
      }
    }
    for (let i = -5; i <= 2; i++) {
      const fruit = i < -1 ? "melon" : "pumpkin"
      parts.push(box("melon-" + i, fruit, [i, 3, 2], [i, 3, i % 2 ? 3 : 4]))
      if (i === -3 || i === 1) parts.push(box("heap-" + i, fruit, [i, 4, 2]))
    }
    return parts
  },
  cameras: [{ id: "market", name: "丰年集", eye: [18, 18, 45], target: [-2, 4, 0], fov: 31, rect: [0, 0, 1, 1] }],
})
