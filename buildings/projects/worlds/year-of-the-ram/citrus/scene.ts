import { defineBuilding, type Point } from "astra-canvas"
import { Workshop, camera, noise, tau } from "../joinery.ts"
import { enamels } from "../lacquer.ts"
import { box, paint, type Paint } from "../gate/mason.ts"
import { ground } from "../shore/relief.ts"

// 金桔、金吉。庭院的 +x 端面向西市，树的低枝向南北探出，枝下正好留出看树干的视线。
const base: Point = [-202, 64, 38]
function grade(x: number, z: number) {
  return ground(base[0] + x, base[2] + z) - base[1]
}

const court: Paint = (x, y, z, {}, random) => {
  const a = Math.abs(x - 1), b = Math.abs(z)
  const edge = Math.min(14 - a, 12 - b, 20 - a - b)
  const approach = x >= 7 && b <= 4
  if (edge < 0 && !approach) return
  const land = grade(x, z)
  if (land > 0) return
  if (y < 0) {
    if (land >= 0 || y < (land === -4 ? -5 : land)) return
    if (y < -2) return (x - z) % 4 || edge <= 0 ? "mortar" : "pine"
    return y === -2 ? "dusk" : "wine"
  }
  const r = Math.hypot(x + 1, z)
  const flower = Math.atan2(z, x + 1)
  const planter = Math.hypot(x + 1, z > 0 ? z * 1.94 : z * 0.93) - 0.38 * Math.cos(8 * flower)
  if (planter < 6.4) {
    const buds = planter < 5 && planter >= 3.9 && x < 3 && noise(x, z, 249) > 0.43
    if (!y) return "mortar"
    if (planter >= 5.5) return y === 1 ? "tile" : y === 2 ? "step" : undefined
    if (y === 1) return "grass"
    if (planter <= 3.8 && y === 2) return "grass"
    if (y === 2) {
      if (buds) return "grass"
      if (planter > 5 && random() > 0.55) return
      return random(1) < 0.45 ? "leaf" : "orchard"
    }
    if (y === 3 && buds)
      return random() < 0.5 ? "peony" : "plumBloom"
    return
  }
  if (y) {
    if (edge || approach) return
    const post = (x + 2 * z) % 4 === 0
    if (y === 1) return post ? "pearl" : "wall"
    if (y === 2 && post) return (x + z) % 3 === 0 ? "candle" : "step"
    return
  }
  // 脚下铸钱用方孔，环树则以切开金桔的放射状瓣脉打底。
  const coin = Math.hypot(x - 11, z)
  if (coin < 1.4) return !coin ? "tile" : "candle"
  if (coin < 2.55) return "teal"
  if (coin < 3.78) return b === 2 ? "lamp" : "brass"
  if (approach) return b === 4 ? "tile" : b === 3 ? "brass" : b % 2 ? "red" : "velvet"
  if (!edge) return "flint"
  if (edge === 1) return (x - z) % 6 ? "tile" : "candle"
  if (r < 7.6) return (x + z) % 4 ? "brass" : "lamp"
  if (r < 8.6) return "tile"
  if (Math.abs(Math.sin(8 * flower)) < 0.3) return (x + z) % 5 ? "sand" : "candle"
  return r < 10.5 ? "frost" : "flint"
}

const lantern: Paint = (x, y, z, { x: u, z: v }) => {
  const d = Math.abs(x - u) + Math.abs(z - v)
  if (d > 1) return
  if (!y) return "pearl"
  if (y === 1) return d ? "curb" : "dusk"
  if (y === 2) return d ? undefined : "brass"
  if (y === 3) return d ? "redGlass" : "lamp"
  if (y === 4) return d ? "teaGlass" : "candle"
  if (y === 5) return d ? "hip" : "tile"
  if (y === 6 && !d) return "knot"
}

function garden(s: Workshop) {
  s.box("quay", "court", [-13, -5, -12], [15, 3, 12])
  s.box("wish", "goldPad", [11, 1, 0])
  for (const side of [-1, 1]) {
    const z = side * 6, key = "basket-" + side
    s.box(key + "-tray", "wine", [7, 1, z], [9, 1, z])
    s.box(key + "-band", "lamp", [8, 1, z])
    s.box(key + "-red", "plumBloom", [7, 2, z])
    s.box(key + "-gold", "peony", [9, 2, z])
    s.box(key + "-lily", "lily", [8, 2, z])
  }
  // 供游人挂签的朱木横架，两侧签柱挑起檐角。
  for (const [i, [x, z, n]] of [[-3, -10, 10], [6, 9, 4]].entries()) {
    const key = "ledger-" + i
    for (const k of [0, n]) {
      s.box(key + "-root-" + k, "pearl", [x + k, 1, z])
      s.box(key + "-post-" + k, "wine", [x + k, 2, z], [x + k, 5, z])
      s.box(key + "-cap-" + k, "brass", [x + k, 6, z])
      s.box(key + "-gold-" + k, "knot", [x + k, 7, z])
    }
    s.box(key + "-pole", "ink", [x - 1, 5, z], [x + n + 1, 5, z])
    s.box(key + "-shade", "hip", [x + 1, 6, z], [x + n - 1, 6, z])
    for (let j = 1; j < n; j++) {
      const id = key + "-slip-" + j
      const point: Point = [x + j, 4, z]
      if (!(j % 2)) {
        s.box(id, "lantern", point)
        continue
      }
      s.box(id, j === 5 ? "pink" : "red", point)
      s.box(id + "-face", j % 4 === 1 ? "yellowWood" : "rose", [x + j, 3, z])
      s.box(id + "-cord", "knot", [x + j, 2, z])
    }
  }
  for (const [x, z] of [[13, -6], [13, 6], [-6, -10], [-12, -1], [4, 10]]) {
    s.box("light-" + x + "-" + z, "gardenLamp", [x - 1, 0, z - 1], [x + 1, 6, z + 1], { x, z })
  }
}

const bark: Paint = (_x, _y, _z, {}, random) => {
  const k = random()
  return k < 0.14 ? "bark" : k < 0.41 ? "soot" : "pine"
}

// 每个枝梢有自己的整簇叶团。下层收暗，上层透黄，树冠之间的留空比单纯堆叶更能衬出每颗桔子。
const canopy: Paint = (x, y, z, { a, b, c, turn }, random) => {
  const u = x / a, v = y / b, w = z / c
  const d = Math.hypot(u, v, w)
  const rim = 0.061 * Math.cos(3 * Math.atan2(w, u) + turn) + 0.045 * Math.sin(x + z + turn)
  if (d > 0.99 + rim || d > 0.94 + rim && random(2) < 0.14) return
  if (d > 0.76 && v > 0 && random(22) < 0.015) return "lamp"
  const light = 0.41 + v * 0.42 + 0.26 * (random(3) - 0.5) + 0.13 * Math.sin(0.65 * z + 0.8 * x + turn)
  if (light > 0.74) return random() < 0.21 ? "grass" : "spring"
  if (light > 0.35) return random() < 0.23 ? "spring" : "leaf"
  if (light > 0.21) return random() < 0.74 ? "leaf" : "leaves"
  return "leaves"
}

type Sprout = [number, number, number, number]
function wood(s: Workshop) {
  function branch(name: string, ...path: Sprout[]) {
    const point = ([x, y, z]: Sprout): Point => [x, y, z]
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i]
      s.wire(name + "-" + i, "barkwork", [point(a), point(b)], 0.5 * (a[3] + b[3]))
    }
  }
  // 老根从一圈盆沿攀回主干，明暗相错的纵棱保留到第一处分杈。
  for (let i = 0; i < 8; i++) {
    const t = i * tau / 8
    const at = (a: number, r: number, y: number): Point => [-1 + Math.cos(a) * r, y, Math.sin(a) * r * (Math.sin(a) > 0 ? 0.55 : 1)]
    s.wire("root-" + i, i % 2 ? "pine" : "soot",
      [at(t, 5.3, 1.8), at(t + 0.22, 3.7, 2.4), at(t + 0.05, 2.3, 3.9), at(t - 0.3, 1.55, 5.4)], 0.89, true)
  }
  branch("stock", [-1, 2, 0, 3.2], [-2, 5, 1, 2.8], [-3, 8, 1, 2.6], [-2, 11, -1, 2.3],
    [0, 14, -2, 2], [-1, 18, 1, 1.8], [-4, 22, 3, 1.7], [-3, 25, 2, 1.4], [0, 29, -2, 1.1], [-1, 33, -1, 0.82])
  branch("south", [-3, 8, 1, 2.15], [0, 10, 4, 1.7], [0, 11, 6, 1.4], [3, 12, 10, 1.1], [5, 16, 12, 0.8])
  branch("near", [0, 11, 6, 1.3], [3, 12, 7, 0.98], [6, 14, 9, 0.8])
  branch("off", [0, 11, 6, 1.3], [-5, 15, 5, 0.86], [-5, 17, 6, 0.8])
  branch("north", [-2, 10, -1, 1.84], [1, 11, -5, 1.5], [2, 13, -8, 1.25],
    [5, 14, -11, 1.01], [5, 17, -12, 0.86])
  branch("south-rear", [-2, 11, -1, 1.52], [-6, 10, 2, 1.23], [-9, 13, 4, 1.1], [-11, 15, 0, 0.8])
  branch("north-rear", [-3, 8, 1, 1.86], [-7, 10, -4, 1.37], [-8, 12, -9, 1.18], [-5, 15, -10, 0.89])
  branch("rear-tip", [-8, 12, -9, 1.1], [-13, 13, -7, 0.9], [-14, 17, -7, 0.78])
  branch("eave", [0, 14, -2, 1.58], [4, 16, -4, 1.22], [8, 17, -4, 1.07], [11, 20, -2, 0.81])
  branch("upper-left", [-1, 18, 1, 1.61], [0, 18, 6, 1.31], [3, 20, 8, 1.13], [6, 23, 9, 0.88])
  branch("high-left", [0, 18, 6, 1.15], [-2, 21, 11, 1.02], [1, 24, 10, 0.78])
  branch("upper-right", [-1, 18, 1, 1.63], [-4, 21, -4, 1.38], [-3, 20, -8, 1.24], [-3, 24, -10, 1])
  branch("high-right", [-3, 20, -8, 1.19], [1, 23, -9, 1.01], [3, 27, -7, 0.8])
  branch("high-rear", [-4, 22, 3, 1.52], [-9, 19, 2, 1.3], [-13, 21, -2, 0.97], [-12, 25, -4, 0.81])
  branch("far", [-9, 19, 2, 1.23], [-11, 21, 7, 0.94], [-9, 23, 6, 0.8])
  branch("rear-leader", [-3, 25, 2, 1.2], [-6, 28, -2, 0.97], [-6, 29, -6, 0.81])
  branch("side-leader", [-3, 25, 2, 1.1], [-1, 28, 5, 0.89], [0, 31, 5, 0.8])
  branch("forward-leader", [0, 29, -2, 1], [4, 28, -2, 0.91], [6, 30, -4, 0.78])
}

// 每条枝条的终点和下面的一簇叶同心。故意让东西两侧高低不同，人在树下能透过空隙看到上层的金桔。
const clouds = [
  [6, 14, 9, 5.6, 2.35, 4.3], [5, 16, 12, 4.5, 2.1, 3.6], [-5, 17, 6, 4.9, 2.4, 3.9],
  [5, 17, -12, 5.4, 2.55, 3.9], [-5, 15, -10, 5.4, 2.6, 4.4],
  [-11, 15, 0, 4.3, 2.45, 4.2], [-14, 17, -7, 3.9, 2.35, 4.6],
  [11, 20, -2, 5.5, 2.2, 5.7], [6, 23, 9, 5.4, 2.6, 5.1], [1, 24, 10, 5.6, 2.8, 4.8],
  [-3, 24, -10, 6.1, 2.8, 5.7], [3, 27, -7, 5.7, 2.8, 5.6],
  [-12, 25, -4, 5.1, 2.7, 5.5], [-9, 23, 6, 5.7, 2.7, 4.9],
  [-6, 29, -6, 5.2, 3.1, 5.6], [0, 31, 5, 5, 2.6, 5.5], [6, 30, -4, 5.1, 2.6, 5.7],
  [-1, 33, -1, 6.6, 3.3, 6.3],
]

function crown(s: Workshop, random: (id: string) => number) {
  function tuff(id: string, x: number, y: number, z: number, a: number, b: number, c: number) {
    const A = Math.ceil(a), B = Math.ceil(b), C = Math.ceil(c)
    s.parts.push(box(id, "canopy", [Math.max(-A, -18 - x), -B, Math.max(-C, -16 - z)],
      [Math.min(A, 17 - x), Math.min(B, 36 - y), Math.min(C, 17 - z)],
      { a, b, c, turn: tau * random(id) }, [x, y, z]))
  }
  for (const [i, [x, y, z, a, b, c]] of clouds.entries()) {
    const id = "bough-" + i
    tuff(id, x, y, z, a, b, c)
    const start = random("turn-" + i) * tau
    for (let k = 0; k < 3; k++) {
      const t = start + tau * k / 3
      const u = x + Math.round(0.72 * a * Math.cos(t)), v = z + Math.round(0.72 * c * Math.sin(t))
      const h = k === 1 ? 1 : -1
      tuff(id + "-spray-" + k, u, y + h, v, a * 0.51, b * 0.77, c * 0.5)
    }
  }
}

const fruit: Paint = (x, y, z, { r, hand }) => {
  const d = Math.hypot(x, y * 1.04, z)
  const h = r >= 2 ? 2 : 1
  const twine = z * hand
  if (y === h + 1) {
    if (!x && !z) return "pine"
    if (x === 1 && twine >= 0 && twine <= h) return twine === h ? "grass" : "leaf"
    if (twine === 1 && x >= 0 && x <= h) return "spring"
    if (x === -1 && (twine === -1 || !z)) return "leaf"
    return
  }
  if (y === h && x === 1 && twine === 1) return "leaf"
  if (h === 2 && y === 2 && x === 2 && (twine === 1 || twine === 2)) return "tips"
  if (d > (h === 2 ? 2.54 : 1.59)) return
  if (!y && !x && !z) return "lamp"
  if (x === h && y === 1 && twine === 1 - h) return "candle"
  if (x === -h && y === 1 && !z) return "lamp"
  if (y >= h || y >= 1 && x + hand * z > 0) return "yellow"
  if (y === -h) return !x && !z ? "lamp" : !x || !z ? "yellow" : "tangerine"
  if (y === -1 && x * z < 0) return "lamp"
  if (y <= 0) return "tangerine"
  return "orange"
}

function laden(s: Workshop) {
  // 阳面的大桔灯舒展开，阴面的双桔藏在叶缘。钩枝先从叶团内出，再向下托住果柄。
  const branches = [
    [0, 9, 12, 7, 2.3], [0, 9, 11, 12, 1.55], [1, 6, 14, 15, 1.58],
    [2, -7, 15, 7, 2.28], [2, -9, 16, 3, 1.52],
    [3, 9, 15, -12, 2.32], [3, 4, 14, -15, 1.48], [3, 6, 15, -7, 1.5],
    [4, -3, 12, -13, 2.23], [4, -9, 13, -11, 1.6],
    [5, -14, 13, 0, 2.32], [5, -11, 12, -3, 1.56],
    [6, -15, 15, -10, 1.5], [6, -17, 14, -6, 1.47],
    [7, 13, 19, 2, 2.3], [7, 14, 18, -4, 1.5], [7, 10, 21, -8, 1.6],
    [8, 10, 22, 10, 2.26], [8, 9, 21, 6, 1.5], [9, 3, 22, 14, 2.28],
    [9, -3, 22, 12, 1.54], [10, -3, 22, -14, 2.32], [10, -8, 23, -13, 1.51],
    [11, 6, 25, -11, 2.36], [11, 8, 26, -7, 1.58],
    [12, -15, 23, -6, 2.28], [12, -16, 24, -1, 1.56],
    [13, -12, 21, 8, 1.55], [13, -8, 22, 10, 1.6],
    [14, -8, 28, -10, 2.26], [14, -11, 28, -5, 1.55],
    [15, 3, 29, 8, 2.33], [15, -3, 30, 9, 1.46], [15, -5, 30, 6, 1.52],
    [16, 10, 29, -4, 2.34], [16, 10, 28, 0, 1.57],
    [17, 4, 33, 2, 2.28], [17, 3, 34, -5, 1.55], [17, -7, 32, 1, 1.57],
  ]
  for (const [i, [cloud, x, y, z, r]] of branches.entries()) {
    const [u, v, w] = clouds[cloud], name = "mandarin-" + i
    const h = r >= 2 ? 3 : 2, hand = i % 2 ? 1 : -1
    const tip: Point = [x, y + h, z]
    s.wire(name + "-stem", "pine", [[u, v, w], tip], 0.74)
    s.parts.push(box(name, "fruit", [-2, -2, -2], [2, 4, 2], { r, hand }, [x, y, z]))
  }
}

// 三种挂件。正面以双钱结为主，两侧中等的愿笺书金字，小笺穿在低枝上。
const wishes: Paint = (x, y, z, { kind }) => {
  const h = -y, a = Math.abs(z)
  if (x && (kind !== 2 || a || h !== 4)) return
  if (!h || h === 1) return !a ? "rail" : undefined
  if (kind === 0) {
    if (a) return
    if (h === 2 || h === 4) return "velvet"
    if (h === 3) return "lamp"
    if (h === 5) return "knot"
    return
  }
  if (kind === 1) {
    if (h === 2) return a <= 1 ? "brass" : undefined
    if (h <= 6 && a === 1) return "red"
    if (a) return
    if (h === 3 || h === 5) return "candle"
    if (h === 6) return "brass"
    if (h === 4) return "velvet"
    if (h < 9) return h === 7 ? "rail" : "knot"
    return
  }
  if (h <= 6) {
    const d = a + Math.abs(h - 4)
    if (!d) return x ? "brass" : "lamp"
    if (d === 1) return "candle"
    if (d === 2) return "red"
    if (d === 3 && a === 2) return "velvet"
    return
  }
  if (h === 7) return a < 2 ? "brass" : undefined
  if (a === 1 && h <= 9) return "knot"
  if (!a && h <= 10) return h === 10 ? "knot" : "rail"
}

function prayers(s: Workshop) {
  const charms = [
    [0, 4, 13, 8, 2], [3, 5, 15, -11, 2],
    [1, 4, 16, 13, 0], [2, -6, 16, 4, 1], [4, -6, 14, -9, 0],
    [5, -11, 15, 3, 1], [6, -13, 17, -9, 2],
    [7, 10, 19, 1, 1], [7, 8, 19, -5, 0], [8, 8, 22, 14, 1],
    [9, -2, 24, 11, 0], [10, 0, 24, -13, 0], [11, 4, 27, -8, 1],
    [12, -13, 24, -4, 0], [13, -11, 22, 6, 0],
    [15, 1, 30, 7, 0], [16, 6, 29, -1, 1],
  ]
  for (const [i, [cloud, x, y, z, kind]] of charms.entries()) {
    const [u, v, w] = clouds[cloud]
    s.wire("twig-" + i, "pine", [[u, v, w], [x, y, z]], 0.74)
    s.parts.push(box("tag-" + i, "wishes", [-1, -10, -2], [1, 0, 2], { kind }, [x, y, z]))
  }
  // 细绦顺着两根枝条向上缠绕。露出树皮的地方连一串小愿笺，在树下抬头时可见。
  for (const sign of [-1, 1]) {
    const side = sign > 0 ? "port" : "starboard"
    for (const [i, [d, h]] of [[2, 12], [3, 12], [4, 13], [5, 13], [6, 14], [7, 14]].entries()) {
      const pin = side + "-ribbon-" + d
      s.box(pin, "knot", [3, h, d * sign], [3, h + (i % 2), d * sign])
      if (i % 2 === 1) {
        s.box(pin + "-bead", i === 3 ? "candle" : "lamp", [3, h - 1, d * sign])
        s.box(pin + "-ribbon", i === 3 ? "redGlass" : "red", [3, h - 2, d * sign])
      }
    }
    s.box(side + "-pin", "knot", [3, 12, sign], [3, 12, 2 * sign])
    s.wire(side + "-ring", "red", [[3, 12, 2 * sign], [2, 13, 3 * sign], [1, 13, 4 * sign]], 0.72)
    s.wire(side + "-tie", "velvet", [[3, 15, 7 * sign], [3, 15, 8 * sign]], 0.67)
  }
  s.box("lower-cord", "brass", [3, 12, 0])
  s.wire("silk-wrap", "wine", [[0, 7, 0], [-2, 8, -2], [-5, 7, -1], [-5, 6, 3], [-2, 6, 4], [0, 7, 1]], 1.08, true)
  for (const sign of [-1, 1]) {
    const name = sign > 0 ? "south" : "north"
    s.wire(name + "-bow", "red", [[1, 7, 1], [2, 9, 1 + sign * 3], [1, 9, 1 + sign * 5],
      [1, 7, 1 + sign * 4], [1, 7, 1]], 0.74, true)
    s.wire(name + "-silk", "velvet", [[1, 7, 1], [2, 6, 1 + sign], [3, 5, 1 + sign * 3],
      [3, 4, 1 + sign * 3], [2, 3, 1 + sign * 4]], 0.71, true)
    s.box(name + "-hem", "brass", [2, 4, 1 + sign * 4], [3, 4, 1 + sign * 4])
    s.box(name + "-drop", "knot", [2, 3, 1 + sign * 4])
    s.box(name + "-brooch", "lamp", [2, 9, 1 + sign * 4])
  }
  s.bulb("seal", "brass", [2, 7, 1], [1.1, 1.3, 1.3])
  s.box("seal-light", "candle", [3, 7, 1])
}

export default defineBuilding({
  name: "一树大吉 · 许愿金桔庭",
  namespace: "lucky-mandarin",
  seed: 227,
  environment: "ink",
  palette: {
    ...enamels("mortar dusk frost flint pearl step curb sand tile teal hip wine red velvet brass yellow tangerine orange pine soot bark leaves leaf spring grass orchard lamp candle teaGlass redGlass rail wall knot goldPad ink pink rose yellowWood lantern"),
    tips: { name: "嫩叶", color: "#87ab33" },
    lily: { name: "白蕊", color: "#fffddd", shape: "fence" },
    peony: { name: "金蕊", color: "#ffcd43", shape: "fence" },
    plumBloom: { name: "红蕊", color: "#e94643", shape: "fence" },
  },
  fills: {
    court: paint("切桔庭与压岁钱", "flint", court),
    gardenLamp: paint("石灯", "candle", lantern),
    barkwork: paint("盘曲的树皮", "pine", bark),
    canopy: paint("向阳桔叶", "leaf", canopy),
    fruit: paint("挂金桔", "orange", fruit),
    wishes: paint("红笺双钱", "velvet", wishes),
  },
  build({ random }) {
    const s = new Workshop()
    garden(s)
    wood(s)
    crown(s, (id) => random(id))
    laden(s)
    prayers(s)
    return [{ kind: "group", id: "citrus", transform: { translate: base }, children: s.parts }]
  },
  cameras: [
    camera("front", "千门纳吉", [-142, 72, 38.5], [-202, 82, 38.5], 44),
    camera("street", "市口", [-164, 66.62, 38.5], [-202, 80, 38.5], 63),
    camera("vow", "许愿", [-190.5, 66.62, 38.5], [-202, 77, 38.5], 81),
    camera("slips", "签架", [-194, 66.62, 33], [-201, 67, 28], 70),
    camera("coin", "压岁钱", [-186.5, 66.62, 38.5], [-194, 66.4, 38.5], 73),
    camera("ring", "树下", [-194, 67.4, 32], [-202, 70, 38.5], 76),
    camera("garden", "庭心", [-161, 103, 4], [-202, 81, 38.5], 50),
    camera("reverse", "桔背", [-241, 80, 64], [-202, 81, 38.5], 51),
    camera("plan", "桔瓣", [-201.5, 160, 38.51], [-201.5, 64, 38.5], 45, 40),
  ],
})
