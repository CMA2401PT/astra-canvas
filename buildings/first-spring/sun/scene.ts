import { defineBuilding } from "astra-canvas"
import { Detail, assembly, range } from "../works.ts"
import { sat } from "../survey.ts"
import { cells } from "./enamel.ts"

// 追光镜在塔顶折成两层碗状的花序。每片有独立的中肋、晶片和暖色边框。
function sunflower() {
  const o = new Detail()
  for (let i = 0; i < 14; i++) {
    const module = new Detail(),
      outer = i % 2 === 0,
      len = outer ? 30 : 22
    const lift = outer ? 12 : 21
    module.list.push({
      kind: "box",
      id: "mirror",
      center: [0, lift * 0.5 + 1, len / 2 + 4],
      size: [17, lift + 7, len],
      fill: "petal",
      params: { len, lift, odd: i % 2 },
    })
    module.tube(
      "spar",
      "silk",
      [
        [0, -1, 3],
        [0, lift * 0.21 - 1, 4 + len * 0.38],
        [0, lift * 0.62 - 2, 4 + len * 0.76],
        [0, lift - 0.5, len + 3],
      ],
      0.94,
    )
    module.sphere("bead", outer ? "amber" : "noon", [0, lift + 0.3, len + 3.5], [1.27, 1.21, 1.26])
    o.add("mirror" + i, module, { rotate: (360 * i) / 14 + 4 })
  }
  o.post("pollen", "brass", 0, -4, 0, 6, 11, 3.5)
  o.post("lens", "cream", 0, 5, 0, 4.1, 13, 5.3)
  o.sphere("beacon", "lightPipe", [0, 18, 0], [5.6, 6.2, 5.6])
  for (let k = 0; k < 3; k++) o.circle("collector" + k, "gilt", [0, 6 + 5 * k, 0], 5.5, 0.85)
  for (let k = 0; k < 7; k++) {
    const a = ((k * 2) / 7 + 4 / 180) * Math.PI
    const x = Math.sin(a),
      z = Math.cos(a)
    o.tube(
      "wire" + k,
      "amber",
      [
        [x * 32, 11, z * 32],
        [x * 6, 24, z * 6],
        [x * 3, 25, z * 3],
      ],
      0.94,
    )
    o.tube(
      "receiver" + k,
      "pipe",
      [
        [x * 5, 6, z * 5],
        [x * 6, 18, z * 6],
        [x * 3, 24, z * 3],
      ],
      1.08,
    )
  }
  o.sphere("corona", "noon", [0, 24, 0], [3.5, 3, 3.5])
  o.post("finial", "gilt", 0, 26, 0, 1.5, 6, 0.9)
  o.post("flame", "red", 0, 31, 0, 1, 2)
  return o
}

function pillar() {
  const s = new Detail()
  s.post("core", "carbon", 0, 19, 0, 5.2, 44, 2.8)
  for (let k = 0; k < 7; k++) {
    const t = (2 * Math.PI * k) / 7
    const arm = new Detail()
    arm.tube(
      "base",
      "silk",
      [
        [0, 20, 13],
        [0, 30, 8],
        [0, 45, 5.6],
        [0, 55, 5.2],
        [0, 61, 10],
      ],
      1.61,
      "center",
      true,
    )
    arm.tube(
      "inlay",
      "gilt",
      [
        [0, 21, 15],
        [0, 31, 9.5],
        [0, 46, 7],
        [0, 56, 6.7],
        [0, 60, 10],
      ],
      0.8,
      "center",
      true,
    )
    arm.tube(
      "trunk",
      "pipe",
      [
        [1.8, 21, 9],
        [1.8, 32, 4],
        [1.8, 58, 3],
      ],
      0.95,
    )
    arm.tube(
      "rib",
      "dark",
      [
        [0, 47, 5],
        [0, 55, 9],
        [0, 62, 17],
      ],
      1.23,
    )
    arm.tube(
      "vein",
      "cream",
      [
        [0, 48, 6],
        [0, 55, 10],
        [0, 63, 19],
      ],
      0.78,
    )
    s.add("truss" + k, arm, { rotate: (t * 180) / Math.PI + 4 })
  }
  s.post("collar", "brass", 0, 29, 0, 10, 2, 9)
  s.post("band", "dark", 0, 31, 0, 9, 1)
  s.post("flare", "gilt", 0, 53, 0, 7.9, 3, 8)
  s.post("crown", "chalk", 0, 57, 0, 6, 5, 12)
  s.post("rim", "dark", 0, 61, 0, 12, 1)
  return s
}
function control() {
  const s = new Detail()
  s.post("foot", "blueSteel", 0, 8, 0, 22, 2)
  s.post("deck", "silk", 0, 9, 0, 23, 1)
  s.post("plant", "carbon", 0, 10, 0, 12, 9)
  s.post("switch", "brass", 0, 17, 0, 16, 2, 19)
  s.post("belt", "dark", 0, 18, 0, 20, 1)
  s.post("route", "chalk", 0, 19, 0, 21, 1)
  s.circle("rail", "goldRail", [0, 20.5, 0], 20.7, 0.69)
  s.rect("arrival", "dark", -7, 17, 17, 7, 19, 25)
  s.rect("crossing", "silk", -6, 19, 17, 6, 20, 26)
  s.rect("exit", "air", -5, 20, 17, 5, 23, 22)
  s.tube(
    "pipe",
    "pipe",
    [
      [3.5, 22.5, 25],
      [3.5, 22.5, 14],
      [4.5, 24, 10],
      [4.5, 28, 7],
    ],
    1.55,
  )
  for (let k = 0; k < 16; k++) {
    const pier = new Detail()
    pier.rect("leg", "bone", -1, 10, 15, 1, 18, 17)
    pier.rect("seal", "teal", -1, 11, 16, 1, 12, 18)
    pier.rect("cap", "amber", -1, 16, 16, 1, 17, 18)
    pier.rect("gauge", "cream", -0.6, 12, 16, 0.6, 16, 18)
    pier.box("panel", k % 2 ? "screen" : "blueSteel", [0, 13.5, 12.2], [4, 6, 1.2])
    if (k !== 0 && k !== 12 && k !== 11 && k !== 13) {
      pier.post("pot", "gilt", 0, 10, 20, 2, 1)
      pier.post("plant", "leaf", 0, 11, 20, 2, 1)
      pier.box("spray", k % 3 ? "rose" : "pink", [0, 12.5, 20], [2, 1, 2])
    }
    s.add("foot" + k, pier, { rotate: k * 22.5 })
  }
  for (let j = 0; j < 10; j++) {
    s.rect("riser" + j, "steel", -19, 9 + j, -10 + 2 * j, -14, 11 + j, -8 + 2 * j)
    s.rect("top" + j, "birch", -19, 10 + j, -10 + 2 * j, -14, 11 + j, -8 + 2 * j)
  }
  s.rect("stair-clear", "air", -19, 16, -11, -14, 22, 0)
  s.rect("stair-clear-upper", "air", -19, 18, 0, -14, 22, 4)
  return s
}
export default defineBuilding({
  name: "日葵 · 光热塔",
  namespace: "spring-heliostat",
  palette: {
    ...cells,
    ...range("cream", "pipe", "red", "lightPipe", "screen", "leaf", "rose", "pink", "birch", "bone", "goldRail"),
  },
  fills: {
    petal: {
      name: "聚光镜羽",
      preview: "cobalt",
      apply({ local: [x, y, z], params: { len, lift, odd } }) {
        const u = sat((z - 4) / len)
        const width = 0.9 + (odd ? 4.2 : 5.95) * Math.pow(Math.sin(Math.PI * u ** 1.55), 0.7)
        const dy = y - (0.25 * u + 0.75 * u * u) * lift - 0.032 * x * x
        if (Math.abs(x) > width || Math.abs(dy) > 1.0 + u * 0.36) return
        if (Math.abs(x) > width - 1 || u > 0.94) return odd ? "amber" : "silk"
        if (dy < -0.56) return "dark"
        if (Math.abs(x) < 0.68 || z % 5 < 1.25) return odd ? "cyan" : "trace"
        return x > 0 ? "cobalt" : u > 0.55 ? "sea" : "ink"
      },
    },
  },
  build() {
    return [
      assembly("roundhouse", control().list),
      assembly("stalk", pillar().list),
      assembly("sun", sunflower().list, { translate: [0, 63, 0] }),
    ]
  },
  cameras: [
    { id: "sun", name: "向阳", eye: [89, 107, 145], target: [0, 49, 0], fov: 36, rect: [0, 0, 0.64, 1] },
    { id: "disk", name: "镜羽", eye: [15, 154, 50], target: [0, 65, 0], fov: 47, rect: [0.64, 0, 0.36, 1] },
  ],
})
