import { defineBuilding, type Node, type Point } from "astra-canvas"
import cloudTree from "../../../../../shared/nature/trees/cloud-tree/scene.ts"
import { at, box, paint, signs, type Paint } from "../mason.ts"
import { bronze, garden, stone, wood } from "../paint.ts"
import lamp from "../ornaments/scene.ts"
import bower from "../bower/scene.ts"

const pools = [
  { x: 68, z: -64, a: 15, b: 10 },
  { x: 51, z: -91, a: 4, b: 18 },
  { x: 71, z: -143, a: 9, b: 12 },
]

function path(x: number, z: number) {
  if (z >= -64 && z <= -56 && x <= 60) return Math.abs(z + 60)
  if (z >= -84 && z <= -76 && x >= 52) return Math.abs(z + 80)
  if (z >= -80 && z <= -57 && x >= 52 && x <= 60) return Math.abs(x - 56)
  if (z >= -167 && z <= -157 && x >= 52) return Math.abs(z + 162)
  if (z >= -171 && z < -167 && x >= 67 && x <= 85) return Math.abs(z + 170)
  if (z >= -157 && z < -84 && x >= 78 && x <= 86) return Math.abs(x - 82)
  return -1
}

// 浅池只嵌进地砖一层，底下始终有完整池底。转折的玉带连接玉陛下方与四个侧口。
const ground: Paint = (u, y, z, {}, random) => {
  const x = Math.abs(u)
  if (z <= -95 && z >= -201 && x < 49) return
  const lane = path(x, z)
  if (lane >= 0) {
    if (y < 0) return "jasper"
    if (y > 0) return
    const light = (x + z) % 7 === 0
    if (lane === 4) return "marble"
    if (lane === 3) return light ? "ember" : "gilt"
    if (!lane && light) return "sun"
    return random() < 0.23 ? "marble" : "ash"
  }
  if (x < 46 && z >= -94) {
    if (z <= -64 || x < 16) return y === 0 ? "jasper" : undefined
    if (z >= -55 && x > 20 && y > 0 && (x + 2 * z) % 9 && z < -52 && y === 1)
      return random() > 0.25 ? "shrub" : "flower"
    if (y === 0) return z < -53 && x > 20 ? "moss" : "pearl"
    return
  }
  if (x < 54 && z < -201) {
    if (!y) return random() < 0.15 ? "speck" : "moss"
    if (y === 1 && random() < 0.21) return "hedge"
    return
  }

  const wave = 0.07 * Math.sin((u + z) * 0.43) + 0.04 * Math.cos((u - z) * 0.47)
  let pond = Infinity
  for (const pool of pools) pond = Math.min(pond, Math.hypot((x - pool.x) / pool.a, (z - pool.z) / pool.b) + wave)
  const islet = Math.hypot(x - 70, z + 63) < 3.8
  if (pond < 1 && !islet) {
    if (y === -1) return random() < 0.08 ? "sea" : "sand"
    if (!y) return "pond"
    return
  }
  if (pond < 1.14 && !islet) {
    if (y === -1) return "jasper"
    if (!y) return random() < 0.22 ? "speck" : "reef"
    if (y === 1 && random() < 0.38) return "shrub"
    return
  }
  if (y < 0) return "jasper"
  if (z < -167 && x >= 52) {
    const slope = Math.max(Math.abs(x - 70) - 9, Math.abs(z + 197) - 9)
    const high = Math.max(0, Math.round(8 + wave * 19 - 0.74 * slope))
    if (y > high) return
    if (x >= 61 && x <= 79 && z <= -188 && z >= -206) return y === 7 || !y ? "reef" : undefined
    if (y < high - 3 && y > 0) return
    if (y === high) {
      if (random() < 0.19 && high >= 4) return "flower"
      return random(2) > 0.5 ? "moss" : "fern"
    }
    if (y === high - 1 && random() < 0.2) return "speck"
    return random(1) < 0.4 ? "quartz" : "reef"
  }
  if (!y) return random() < 0.27 ? "fern" : "moss"
  const density = Math.abs(Math.cos(u * 0.42) * Math.sin(z * 0.52))
  if (y <= density * 2.9 && (y === 1 || random() < 0.69)) {
    if (density > 0.8 && random() > 0.25) return "flower"
    return random(1) < 0.6 ? "shrub" : "hedge"
  }
}

const poolLamp: Paint = (u, y, z) => {
  const x = Math.abs(u), v = Math.abs(z), r = x + v
  if (!r) return y === 1 ? "ember" : "sun"
  if (y === 1) {
    if (r === 1) return "rose"
    if (x === v && r === 2) return "blush"
    if (r === 2) return "chin"
  }
  if (y === 2 && r === 1) return "bloom"
}

// 取三五株花树成组，留出能看见湖面的缺口。内廷和山脚错季，前后呈不同的深浅。
const lowTrees: Point[] = [
  [-77, 0, -71], [70, 0, -63], [-70, 0, -63], [81, 0, -60],
  [-47, 0, -71], [47, 0, -72], [-78, 0, -101], [76, 0, -88],
  [-76, 0, -131], [65, 0, -132], [-65, 0, -152], [77, 0, -154],
  [-82, 0, -176], [56, 0, -174], [-55, 0, -173], [83, 0, -171],
  [-43, 0, -202], [30, 0, -202], [48, 0, -202], [-22, 0, -202],
]
const highTrees: Point[] = [
  [-19, 14, -148], [18, 14, -148], [-46, 14, -153], [44, 14, -152],
  [-12, 14, -197], [12, 14, -198], [-48, 14, -188], [48, 14, -177],
]

export default defineBuilding({
  name: "南苑花溪与北山钟亭",
  namespace: "kaitai-garden",
  seed: 127,
  environment: "ink",
  palette: { ...stone, ...wood, ...bronze, ...garden, chin: { name: "莲叶", color: "#3c8a76", shape: "slab" } },
  fills: {
    ground: paint("流花池与石路", "moss", ground),
    lotus: paint("莲灯", "rose", poolLamp),
  },
  build({ seedFor }) {
    const nodes: Node[] = [
      box("foyer", "ground", [-45, -1, -94], [45, 2, -52]),
      box("glen", "ground", [-45, -1, -207], [45, 1, -202]),
    ]
    for (const s of signs) {
      const id = s < 0 ? "west" : "east", east = +(s > 0)
      nodes.push(
        box(id + "-water", "ground", [46 * s, -1, -167], [88 * s, 3, -52]),
        box(id + "-hills", "ground", [46 * s, -1, -207], [88 * s, 11, -168]),
        at(id + "-music", bower, [66 * s, 2, -96], { east }),
        at(id + "-peak", bower, [70 * s, 8, -197], { east, high: 1 }),
      )
      for (const [x, z] of [[63, -69], [75, -66], [50, -92], [51, -101], [68, -145], [72, -138]]) {
        nodes.push(box(id + "-lotus-" + z, "lotus", [-2, 1, -2], [2, 2, 2], {}, [s * x, 0, z]))
      }
      for (const [x, z] of [[52, -69], [60, -73], [86, -93], [78, -104], [86, -119], [78, -134], [86, -146], [73, -157], [86, -176], [60, -173]]) {
        nodes.push(at(id + "-stone-" + z, lamp, [s * x, 0, z], { kind: 5 }))
      }
    }
    for (const p of [...lowTrees, ...highTrees]) {
      const [x, y, z] = p
      const id = "tree-" + x + "-" + z
      const radius = Math.min(10, 88 - Math.abs(x), 207 + z, -52 - z)
      const width = 2 * radius - 1
      const height = y ? 15 : Math.min(23, Math.round(width * (x > 0 ? 1.16 : 1.05)))
      const blossom = +(y || z > -108 || x % 3 !== 0 ? 1 : 0)
      if (y) {
        nodes.push(
          box(id + "-base", "carved", [x - 2, y, z - 2], [x + 2, y, z + 2]),
          box(id + "-bed", "moss", [x - 1, y + 1, z - 1], [x + 1, y + 1, z + 1]),
          at(id + "-light", lamp, [x + (x > 0 ? -2 : 2), y, z], { kind: 5 }),
        )
      }
      nodes.push(at(id, cloudTree, [x, y + 1, z], { width, height, blossom }, seedFor(id)))
    }
    return nodes
  },
})
