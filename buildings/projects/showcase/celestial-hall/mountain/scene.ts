import { defineBuilding, type Node, type Sample } from "astra-canvas"
import { finish, stone } from "../stone.ts"

// 原点在圣座正下方的湖面。东南湾让出孤峰北侧的岩脚及至少 35 格的水道。
const bayRadius = 112
function courtEdge(x: number, z: number, bay: number) {
  const a = Math.abs(x)
  return Math.ceil(Math.max(a - 141, -z - 66, z - 87, (a - z - 166) / Math.SQRT2,
    (a + z - 219) / Math.SQRT2, bayRadius + 2 - bay))
}

// 岩层在背山一面铺得更远，让凹入的岩缝和披苔的岩脊交替伸进水里。
function rockTop(x: number, z: number, bay: number) {
  const vein = Math.sin(x * 0.14 + z * 0.08) + Math.sin(z * 0.24 - x * 0.13)
  const spur = 2 * vein + 1.7 * Math.cos(x * 0.52 + z * 0.26)
  const d = Math.min(149 - Math.abs(x) + spur, 87 + z + spur, 90 - z,
    199 - Math.abs(x) + z + spur, 228 - Math.abs(x) - z + spur, bay - bayRadius)
  if (d < 0) return -9
  return Math.min(14, Math.floor(Math.min(2.5 * d, 10 + d * 0.25) + 1.3 * vein))
}

// 同一根岩柱只量一次湾距、墙线和高度。四边各留一列，给崖壁读取邻格。
const width = 313, depth = 186
const edges = new Int8Array(width * depth), heights = new Int8Array(width * depth)
const index = (x: number, z: number) => (z + 94) * width + x + 156
for (let z = -94; z <= 91; z++) for (let x = -156; x <= 156; x++) {
  const i = index(x, z), bay = Math.hypot(x - 142, z - 136)
  edges[i] = courtEdge(x, z, bay)
  heights[i] = edges[i] <= 0 ? 15 : rockTop(x, z, bay)
}

function rock({ local, random }: Sample) {
  const x = Math.floor(local[0]), y = Math.floor(local[1]), z = Math.floor(local[2])
  const i = index(x, z), top = heights[i]
  if (top === 15 || y > top) return
  // 至少两层石皮，陡断面一直补到最低的邻格。
  if (y < top - 1 && y < Math.min(heights[i + 1], heights[i - 1], heights[i - width], heights[i + width])) return
  const seam = Math.sin(x * 0.21 - z * 0.17 + y * 0.48) + 0.7 * Math.sin(x * 0.63 + z * 0.35) + random(4) * 0.6
  if (y === top && y > 5 && seam > -0.2) return seam > 0.65 ? "meadow" : "moss"
  if (y < 1 || seam < -0.55) return "basalt"
  if (y > 7 && seam > 1.4) return "granite"
  return y > 4 && seam < -0.33 ? "moss" : "cliff"
}

function court({ local, params: { night } }: Sample) {
  const u = Math.floor(local[0]), y = Math.floor(local[1]), z = Math.floor(local[2])
  const x = Math.abs(u), d = -edges[index(u, z)]
  if (d < 0) return
  const { ashlar, bevel, shade, tile, lamp } = finish(night)
  if (y < 15) {
    // 砌体外包三格，腹内以二十四格一跨的地梁承接圣座和画廊。
    if (d > 2) return x % 24 === 0 || z % 24 === 0 ? "basalt" : undefined
    const pier = Math.abs((x + Math.abs(z)) % 16 - 8)
    if (y < 1) return "basalt"
    if (y === 3 || y === 13) return y === 3 ? "brass" : "gold"
    if (y === 14 || y === 12) return ashlar
    if (pier < 3) return pier === 0 ? (y === 9 ? lamp : tile) : bevel
    if (!d && y > 4 && y < 11) return
    return y < 5 ? "cliff" : "slate"
  }
  if (!d || d === 5) return !d ? shade : "brass"
  if (d === 1) return (x + z) % 12 ? "gold" : lamp
  if (d < 5) return ashlar
  const line = Math.min(Math.abs(x - 84), Math.abs(z - 74), Math.abs(z + 58))
  if (line === 5 || line === 8) return "gold"
  if (line < 5) return !line && (x + z) % 8 === 0 ? lamp : shade
  // 各跨之间的八角拼花与画廊二十四格柱距相同。
  const a = Math.abs(x % 24 - 12), b = Math.abs(((z + 106) % 24) - 12)
  const facet = Math.max(a, b) + 2 * Math.min(a, b)
  if (facet < 3) return "gold"
  if (facet < 8) return tile
  if (a + b === 12) return bevel
  return a + b < 12 ? ashlar : "slate"
}

function astrolabe(x: number, z: number, night: number) {
  const { ashlar, tile, shade, lamp } = finish(night)
  // 守望相的足座半径 46，星盘两翼续出两枚独立的八芒小盘。
  const dx = x - 58, disc = Math.round(Math.hypot(dx, z))
  if (disc <= 11) {
    if (disc === 11 || disc === 8) return "gold"
    const ray = Math.abs(Math.sin(4 * Math.atan2(z, dx))) * disc
    if (disc < 2) return lamp
    if (ray < 1.6 && disc <= 8) return "gold"
    return disc < 8 ? "lapis" : tile
  }
  const r = Math.round(Math.hypot(x, z)), angle = Math.atan2(z, x)
  const spoke = Math.abs(Math.sin(8 * angle)) * r / 8
  if (r === 46 || r === 39 || r === 27 || r === 12) return "gold"
  if (r > 46) return spoke < 1 ? "brass" : spoke < 3 ? tile : ashlar
  if (r > 39) {
    const tick = Math.abs(Math.sin(32 * angle)) * r / 32
    if (spoke < 0.8) return lamp
    return tick < 0.46 && r >= 42 ? "gold" : "lapis"
  }
  if (spoke < 0.8) return r % 7 ? "gold" : lamp
  return spoke * 4 + r < 41 ? shade : ashlar
}

function throne({ local, params: { night } }: Sample) {
  const x = Math.abs(Math.floor(local[0])), y = Math.floor(local[1]), z = Math.abs(Math.floor(local[2]))
  const d = Math.floor(Math.min(72 - x, 49 - z, (93 - x - z) / Math.SQRT2))
  if (d < 0) return
  const { ashlar, bevel, shade, tile, lamp } = finish(night)
  if (y === 33) {
    if (!d || d === 3) return "gold"
    if (d < 3) return (x + z) % 12 ? shade : lamp
    return astrolabe(x, z, night)
  }
  if (d > 6) {
    if (y === 32 || x % 18 === 0 || z % 16 === 0) return "slate"
    return
  }
  if (y === 16 || y === 32) return ashlar
  if (y === 17 || y === 30) return "gold"
  if (y === 31 || y === 18) return tile
  // 双层叠涩檐下，正壁立束柱，四个切角的中轴嵌菱形灯盏。
  const axis = x < 44 ? x : z < 21 ? z : Math.round((x - z - 23) / Math.SQRT2)
  const rib = Math.abs(axis) % 16
  if (rib <= 2 || rib >= 14) {
    if (d === 0 && y > 20 && y < 28) return
    if (!rib) return y === 24 ? lamp : "brass"
    return ashlar
  }
  if (d < 3 && y > 19 && y < 29) return
  const diamond = Math.abs(rib - 8) + Math.abs(y - 24)
  if (diamond < 4) return diamond === 3 ? "gold" : diamond < 2 ? lamp : shade
  return y === 19 || y === 29 ? bevel : "slate"
}

function processional({ local, params: { night } }: Sample) {
  const x = Math.abs(Math.floor(local[0])), y = Math.floor(local[1]), z = Math.floor(local[2])
  const { ashlar, bevel, tile, shade, lamp } = finish(night)
  // 两格一级，前庭横贯十格宽的平台。末段向桥面两边各收七格。
  const top = z <= 85 ? 33 - Math.ceil((z - 49) / 2) : z <= 95 ? 15 : Math.max(7, 15 - Math.ceil((z - 95) / 2))
  const edge = Math.max(13, 20 - Math.max(0, Math.floor((z - 97) / 2)))
  if (x > edge) return
  if (y > top) {
    if (x !== edge || (z >= 83 && z <= 95)) return
    const post = (z - 50) % 8 < 2 || z >= 114
    if (post && y <= top + 4) return y === top + 4 ? lamp : y === top + 3 ? "gold" : ashlar
    if (y <= top + 2) return y === top + 2 ? "gold" : tile
    return
  }
  if (y < top) {
    if (y < top - 1 && x < edge - 1 && z < 114 && z % 12 && x % 10) return
    return y === top - 1 ? bevel : y === 4 ? "brass" : "slate"
  }
  if (!x) return z % 8 ? "gold" : lamp
  if (x === 5 || x === 11 || (edge > 13 && x === edge - 1)) return "gold"
  if (x === edge) return tile
  if (x < 5) return shade
  if (x >= 14 && x <= edge - 2) return tile
  return ashlar
}

// 水从上台的石龛泻下，在两根内表的针脚之间收束，过前庭外缘后再次展宽。
function waterLevel(z: number) {
  if (z <= 52) return 26
  if (z <= 54) return 25
  if (z <= 59) return 20
  if (z <= 62) return 18
  if (z <= 65) return 16
  if (z <= 86) return 15
  if (z <= 89) return 14
  if (z <= 93) return [13, 10, 5, 1][z - 90]
  return 0
}

function cascade({ local, params: { night }, random }: Sample) {
  const u = Math.floor(local[0]), x = Math.abs(u), z = Math.floor(local[2]), y = Math.floor(local[1])
  const { shade, lamp } = finish(night)
  if (z <= 50) {
    const arch = Math.hypot(x - 46, Math.max(y - 24, 0))
    if (arch > 7 || y < 16 || (z < 48 && x + z < 92)) return
    if (arch > 5) return arch > 6 ? "gold" : shade
    if (y > 26) return x === 46 && y === 28 ? lamp : "lapis"
  }
  if (z >= 94) {
    const spray = Math.hypot((x - 36) * 0.79, z - 95) + random(7) * 1.5
    // 共用同一列的浪尖高度，溅起的白沫仍与湖面相连。
    const crest = Math.sin(u * 31 + z * 17) * Math.cos(x * 5 - z * 11)
    if (spray > 11 || y > 2 || (y > 0 && (spray > 8 - y || crest < 0.4 * y - 0.3))) return
    if (spray > 8 && spray < 10) return
    return y > 0 || random(1) < 0.24 ? "moon" : spray < 4 ? "alabaster" : "foam"
  }
  // 斜下十格岩阶，避开东廊桥基。两端从 46 格收至 26 格，又在湖面张至 36 格。
  const center = Math.max(26, Math.min(46, 150 - 2 * z)) + Math.min(10, Math.max(0, z - 83))
  const dx = x - center
  const width = z < 60 ? 5 : z < 65 ? 3 : z < 85 ? 2 : Math.min(7, z - 82)
  const level = waterLevel(z), foot = waterLevel(z + 1) - 1
  const bank = Math.abs(dx) - width
  if (bank > 2 || (z >= 63 && z <= 85 && x > 29)) return
  if (bank > 0 || y < foot) {
    if (y > level + (bank > 0 ? 1 : 0) || (y < 15 && z < 86)) return
    if (z > 85 && Math.hypot(u - 142, z - 136) < bayRadius) return
    if (bank > 0 && y === level + 1) return z <= 52 ? "gold" : random(3) < 0.45 ? "moss" : "granite"
    if (y < foot - 2 && bank < 1 && z < 90) return
    return y < 3 ? "basalt" : random(5) < 0.4 ? "granite" : "cliff"
  }
  if (y > level) return
  const crest = waterLevel(z - 1) > level || level - foot > 1 || z > 89
  if (crest && (random(5) < 0.2 || y < 3)) return "alabaster"
  if ((crest && (dx % 3 || random(2) < 0.4)) || !bank || dx === -1 || random(2) < 0.2) return "foam"
  return y === level ? "sea" : "azure"
}

export default defineBuilding({
  name: "北辰 · 双瀑山城与圣座星盘",
  environment: "ink",
  params: { night: 0 },
  palette: stone,
  fills: {
    rock: { name: "玄岩与苔坡", preview: "cliff", apply: rock },
    court: { name: "切湾前庭与扶壁", preview: "slate", apply: court },
    throne: { name: "八角圣台与星盘", preview: "pearl", apply: throne },
    processional: { name: "子午阶与望柱", preview: "jade", apply: processional },
    cascade: { name: "穿庭双瀑", preview: "foam", apply: cascade },
  },
  build({ params: { night } }) {
    const nodes: Node[] = []
    function slab(id: string, fill: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) {
      nodes.push({
        id, kind: "box", fill, params: { night },
        size: [x1 - x0 + 1, y1 - y0 + 1, z1 - z0 + 1],
        center: [(x0 + x1 + 1) / 2, (y0 + y1 + 1) / 2, (z0 + z1 + 1) / 2],
      })
    }
    // 岩岸分片，跳过前庭台面下方的整片内腹。
    slab("ridge", "rock", -155, 155, -8, 14, -93, -46)
    slab("shore", "rock", -155, 155, -8, 14, 30, 90)
    slab("west-bluff", "rock", -155, -120, -8, 14, -45, 29)
    slab("east-bluff", "rock", 98, 155, -8, 14, -45, 29)
    slab("precinct", "court", -141, 141, -8, 15, -66, 87)
    slab("dais", "throne", -72, 72, 16, 33, -49, 49)
    slab("upper-stair", "processional", -20, 20, 15, 36, 50, 85)
    slab("landing", "processional", -20, 20, -8, 19, 86, 115)
    for (const side of [-1, 1]) {
      const id = side < 0 ? "west" : "east"
      slab(id + "-spring", "cascade", 38 * side - 16, 38 * side + 16, 15, 31, 39, 84)
      slab(id + "-fall", "cascade", 36 * side - 14, 36 * side + 14, 0, 16, 85, 106)
    }
    return nodes
  },
})
