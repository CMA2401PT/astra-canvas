import { defineBuilding, loft, regular, type Node, type Point, type Sample } from "astra-canvas"
import { finish, revolve, stone } from "../stone.ts"

const { abs, sin, cos, floor, round, hypot, min, max, PI } = Math

// 标高均指踏面上沿。北廊已与山腰同高，西、南两桥各登六级抵达星盘。
function paving(x: number, z: number) {
  const dx = abs(x - 4), dz = abs(z - 40)
  const court = round(hypot(dx, dz))
  if (z < -12) {
    const north = abs(z + 62), axis = abs(x - 5)
    if (x >= -3 && north <= 11 && x <= 14 && x + north <= 20) {
      const ring = round(hypot(axis, north))
      if (ring <= 7) return { top: 16, edge: 7 - ring, dial: [5, -62] }
      return { top: 16, edge: min(11 - north, 14 - x, 20 - x - north) }
    }
    if (axis <= 4 && z >= -50 && z <= -28) return { top: max(16, z + 57), edge: 4 - axis }
    if (x >= -15 && x <= 9 && z >= -27 && z <= -19)
      return { top: min(38, max(30, 31 - x)), edge: 4 - abs(z + 23) }
    if (x >= -15 && x <= -7 && z >= -18) return { top: min(42, 57 + z), edge: 4 - abs(x + 11) }
  }
  if (dx <= 4 && z >= 28 && z <= 34) return { top: 51 - z, edge: 4 - dx }
  if (court <= 8) return { top: 16, edge: 8 - court, dial: [4, 40] }
  if (x >= -62 && x < 0) {
    const half = x <= -52 ? 8 : x <= -40 ? 6 : 4
    if (dz <= half) return { top: min(16, max(10, 10 + floor((x + 53) / 2))), edge: half - dz }
  }
  if (z >= 48 && z <= 70 && dx <= 7)
    return { top: min(16, max(10, 10 + floor((61 - z) / 2))), edge: 7 - dx }
  if (x >= 0 && x <= 22 && z >= 19 && z <= 27)
    return { top: min(30, max(24, x + 16)), edge: 4 - abs(z - 23) }
  if (x >= 14 && x <= 22 && z >= -1 && z <= 18)
    return { top: min(42, 49 - z), edge: 4 - abs(x - 18) }
  const oct = max(abs(x), abs(z), round((abs(x) + abs(z)) / Math.SQRT2))
  if (oct <= 19) return { top: 42, edge: 19 - oct }
}

// 西南向的山泉。每级水帘从下一段河床一直补到本段水面。
function waterLevel(t: number) {
  if (t <= 22) return 41
  if (t <= 29) return t < 25 ? 31 : 30
  if (t <= 40) return t < 35 ? 20 : 19
  if (t <= 56) return t < 49 ? 14 : 13
  if (t <= 65) return 8
  return t < 71 ? 1 : 0
}

function column(x: number, z: number) {
  const road = paving(x, z)
  const r = hypot(x, z), a = Math.atan2(z, x)
  // 斜向节理将岩层分割成参差的柱群，岸线与山肩各有自己的起伏。
  const u = round((x + 0.32 * z + sin(z / 3)) / 4), v = round((z - x / 5 + cos(x / 4)) / 4)
  const joint = sin(23 * u + 31 * v) + 0.65 * cos(7 * u - 19 * v)
  const fold = 3 * sin(a * 5 + 2) + 2 * cos(a * 9 - 1) + 0.9 * sin(a * 21)
  const ridge = r + fold + 2 * joint
  const shore = ridge + 3 * sin(a * 3) + 1.6 * cos(a * 14)
  let top = floor((72 - shore) * 0.39 + 0.9 * joint)
  if (shore < 64) top += 2
  if (ridge < 44) top += 3
  if (ridge < 34 && r < 35) top += 6 + floor((34 - ridge) * 1.15)
  // 西北山坳留给垂向湖面的龙尾。
  if (x < -20 && z < -4) top -= round(min(11, (-x - 20) / 2, (-z - 4) / 2))
  // 北廊挑出岸线，在台底垒出两层错开的天然岩脚。
  const toe = max(abs(x - 5) - 8, abs(z + 62) - 11) + joint
  if (toe < 7) top = max(top, floor((toe < 3 ? 9 : 5) + joint))
  top = min(top, floor(76 - r), r > 35 ? 21 : 41)

  const t = -x, bank = abs(z - (0.34 * t + 1.3 * sin(t / 7)))
  const width = t < 24 ? 3.2 : 4.4 + 0.8 * sin(t / 3)
  const stream = t >= 17 && t <= 73 && bank <= width
  if (stream) {
    const level = waterLevel(t)
    return { top: waterLevel(t + 1) - 2, joint, level, bank: width - bank }
  }
  if (t >= 16 && t <= 72 && bank < width + 3)
    top = waterLevel(t) + 1 + floor(abs(joint))
  else if (road) top = road.top
  const bed = max(-8, min(-4, floor(65 - r)))
  return { top: max(bed, min(42, top)), joint, road }
}

// 用相邻四柱的最低标高确定厚壳底面，陡崖和水帘背面的石壁也能封住。
const radius = 86, stride = 2 * radius + 1
const columns = Array.from({ length: stride * stride }, (_, i) =>
  column(i % stride - radius, floor(i / stride) - radius))

function mountain({ local, params: { night }, random }: Sample) {
  const x = floor(local[0]), y = floor(local[1]), z = floor(local[2])
  const i = (z + radius) * stride + x + radius
  const { top, joint, level, bank, road } = columns[i]
  if (y >= top) {
    if (level === undefined || y >= level) return
    if (bank < 0.85 || level - top > 3 && (x + z) % 4 === 0) return "foam"
    return y === level - 1 && random() < 0.15 ? "foam" : "sea"
  }
  const depth = top - y
  if (depth > 3 && y < min(columns[i - 1].top, columns[i + 1].top,
    columns[i - stride].top, columns[i + stride].top) - 1) return
  if (road && depth <= 4) {
    const { ashlar, bevel, shade, lamp, tile } = finish(night)
    if (depth > 1) return depth === 3 ? "brass" : bevel
    if (road.dial) {
      const a = abs(x - road.dial[0]), b = abs(z - road.dial[1])
      if (!road.edge || a + b === 5) return "gold"
      if (a + b < 2) return lamp
      return min(a, b) === 0 || a === b ? tile : ashlar
    }
    if (!road.edge) return (x + z) % 7 === 0 ? lamp : shade
    return road.edge === 1 ? "gold" : ashlar
  }
  const seam = floor(y + 1.5 * sin(z / 9 + x / 13) + joint) % 7
  if (level === undefined && top > 1 && depth <= 2 && sin(x / 6) + cos(z / 7) + joint > -0.4)
    return depth === 1 && random() > 0.26 ? "meadow" : "moss"
  if (y < 1 || !seam || joint < -1) return "basalt"
  return seam === 1 || joint > 1.1 ? "granite" : "cliff"
}

function island(night: number) {
  const nodes: Node[] = []
  for (const [id, bottom, top, radius, topRadius] of [
    ["shore", -8, 10, 85, 80], ["slope", 10, 22, 77, 73], ["summit", 22, 42, 36, 35],
  ] as const) {
    nodes.push({
      id, kind: "cylinder", center: [0.5, (top + bottom) / 2, 0.5], height: top - bottom,
      radius, topRadius, fill: "mountain", params: { night },
    })
  }
  const { lamp, shade } = finish(night)
  for (const [x, z] of [[-56, 32], [-56, 48], [-36, 36], [-36, 44], [-3, 62], [11, 62],
    [-3, 50], [11, 50], [0, 27], [21, 27], [22, 19], [8, -73], [14, -62], [1, -44], [9, -44], [9, -27]]) {
    const y = paving(x, z)!.top, id = "lamp-" + x + "-" + z
    nodes.push(
      { id: id + "-stem", kind: "cylinder", center: [x + 0.5, y + 1.5, z + 0.5],
        radius: 1.75, topRadius: 0.86, height: 3, fill: shade },
      { id: id + "-tray", kind: "cylinder", center: [x + 0.5, y + 3.5, z + 0.5],
        radius: 1.5, height: 1, fill: "gold" },
      { id, kind: "point", center: [x + 0.5, y + 4.5, z + 0.5], radius: 1.05, fill: lamp },
    )
  }
  return nodes
}

// 三段高窗随塔身转过八分之一圈，金线勾出尖券和中央的菱花。
function enamel({ local: [x, y, z], distance, params: { night } }: Sample) {
  const { ashlar, lamp, shade, tile } = finish(night)
  if (distance > 2.2) return
  if (y < 49) {
    // 塔内沿用峰顶铺地。朝东的尖券对准上层石阶，门洞贯穿底座。
    if (hypot(x, z) < 10) return
    const door = abs(z) + max(0, y - 45.5)
    if (x > 0 && door < 2.6) return
    if (x > 0 && door < 4.6) return door < 3.6 ? lamp : "gold"
    return y < 44 || floor(y) === 47 ? "brass" : ashlar
  }
  const a = Math.atan2(x, z) - (y - 42) * PI / 400
  const flank = abs(sin(4 * a)), h = (y - 49) % 30
  const arch = flank + max(0, h - 15) * 0.13 + max(0, 5 - h) * 0.23
  if (h > 25 || y > 136) return h > 28 ? "gold" : shade
  if (arch > 0.92) return tile
  if (arch > 0.66) return "brass"
  const gem = flank + abs(h - 10) * 0.15
  if (gem < 0.59 || h > 18) return lamp
  if (gem < 0.84 || flank < 0.1) return "gold"
  return distance > 1.1 ? "lapis" : night ? "garnet" : "glass"
}

function tower(night: number): Node {
  const { lamp, tile, shade } = finish(night)
  const shell = loft([
    [42, 14.4], [47, 14], [53, 11], [68, 9.2], [75, 11], [81, 8.8], [97, 7.3],
    [105, 9], [111, 6.7], [126, 5.8], [134, 7.4], [142, 9],
  ].map(([y, r]) => ({ y, profile: regular(8, r, 22.5), turn: (y - 42) * 0.45 })),
  { smooth: true, steps: 2 })
  const children: Node[] = [{ id: "shaft", ...shell, fill: "enamel", params: { night } }]
  for (let i = 0; i < 8; i++) {
    const points = shell.points.filter((_, j) => j % 8 === i)
    children.push({ id: "rib-" + i, kind: "line", points, radius: 1.18, fill: "gold" })
  }
  // 黄道圈的四颗星与四条托臂共用同一斜面。每圈配一只带反折唇的铜箍。
  for (const [y, r, tilt] of [[74, 11, -10], [104, 9, 13], [134, 7.5, -15]]) {
    const id = "orbit-" + y
    children.push({
      id: id + "-collar", fill: "brass",
      ...revolve([[r - 2, y - 2], [r, y - 2], [r + 1, y], [r + 1, y + 1], [r - 2, y + 2]]),
    })
    const orbit: Node[] = [
      { id: id + "-band", kind: "ring", center: [0, 0, 0], radius: 14.3, tube: 1.03, fill: "brass" },
      { id: id + "-rim", kind: "ring", center: [0, 0.85, 0], radius: 14.3, tube: 0.7, fill: "gold" },
    ]
    for (let i = 0; i < 4; i++) {
      const a = (i + 0.5) * PI / 2, tip: Point = [14 * cos(a), 0, 14 * sin(a)]
      orbit.push(
        { id: id + "-arm-" + i, kind: "line", points: [[0, 0, 0], tip], radius: 1, fill: "gold" },
        { id: id + "-gem-" + i, kind: "ellipsoid", center: tip, radii: [1.55, 2.6, 1.55], fill: lamp },
      )
    }
    children.push({ id, kind: "group", children: orbit, transform: { rotate: [0, 0, tilt], translate: [0, y, 0] } })
  }
  children.push(
    { id: "calyx", ...revolve([[1, 139], [8, 139], [11, 141], [11, 142], [7, 143], [1, 142]]), fill: "gold" },
    { id: "lantern", kind: "ellipsoid", center: [0, 146, 0], radii: [5.2, 6, 5.2], fill: lamp },
    { id: "roof", ...loft([[150, 9], [151, 9], [153, 5], [156, 1.5]].map(
      ([y, r]) => ({ y, profile: regular(8, r) }))), fill: tile },
    { id: "needle", kind: "cylinder", center: [0, 157, 0], radius: 1.6, topRadius: 0.7, height: 5, fill: "gold" },
    { id: "north-star", kind: "ellipsoid", center: [0, 157.5, 0], radii: [1.5, 2.5, 1.5], fill: "sun" },
    { id: "north-ray", kind: "line", points: [[0, 157.5, -3], [0, 157.5, 3]], radius: 0.8, fill: "sun" },
    { id: "east-ray", kind: "line", points: [[-3, 157.5, 0], [3, 157.5, 0]], radius: 0.8, fill: "sun" },
  )
  for (let i = 0; i < 8; i++) {
    const a = PI * i / 4
    const points = [[141, 10], [144, 8], [148, 7], [151, 9], [153, 5], [156, 1]].map(
      ([y, r]): Point => [r * sin(a), y, r * cos(a)])
    children.push({ id: "lancet-" + i, kind: "line", points, radius: 1, fill: i % 2 ? "gold" : shade })
  }
  return { id: "astrolabe", kind: "group", children, transform: { translate: [0.5, 0, 0.5] } }
}

export default defineBuilding({
  name: "东峰 · 三垣星灯塔",
  environment: "ink",
  params: { night: 0 },
  palette: stone,
  fills: {
    mountain: { name: "断岩、折阶与飞泉", preview: "cliff", apply: mountain },
    enamel: { name: "嵌金透光星窗", preview: "jade", apply: enamel },
  },
  build({ params: { night } }) {
    return [...island(night), tower(night)]
  },
})
