import { loft, type Group, type Leaf, type Point2, type Sample } from "astra-canvas"
import { flight, fusiform, section } from "./flight.ts"

// 尾锥到鼻尖的轴向断面，后三列为轴线高、纵半径、横半径。
// 头部从挡风玻璃开始收束，座舱之后的腰线保留轻微的弧度。
const hull: [number, number, number, number][] = [
  [-62, 1.7, 0.48, 0.48], [-57.5, 1.34, 0.93, 0.93], [-52, 0.94, 1.36, 1.37],
  [-46, 0.53, 2.22, 2.08], [-39, 0.11, 3.49, 3.27], [-32, 0, 4.02, 3.72],
  [-22, 0, 4.23, 3.94], [2, 0, 4.22, 3.97], [20, 0, 4.26, 3.97],
  [32, 0, 4.19, 3.82], [37.5, -0.05, 3.89, 3.61], [42, -0.34, 3.1, 3.18],
  [46, -0.6, 2.06, 2.38], [51, -0.75, 1.48, 1.6], [56.4, -0.8, 1.01, 1.08],
  [61, -0.84, 0.63, 0.69], [64, -0.95, 0.16, 0.18],
]

function inside(x: number, y: number, z: number) {
  const a = Math.abs(z)
  // 机身前仰又侧倾，舱内的横纵坡都在 1/2 以内。半格厚的采样带跟随世界重力找平。
  if (y < -1.79) return a < 1.4 ? "aisle" : "floor"
  if (y < -1.355) return a < 1.4 ? "tread" : "floor"
  if (x < -29 || x > 39.3) return y < 0.6 ? "instrument" : "satin"
  // 客舱和驾驶舱之间的窄门。
  if (x > 30.8 && x < 32.1 && (a > 1 || y > 1.6)) return y > 1.6 ? "gold" : "walnut"
  if (x > 32) {
    if (x > 37 && y < 0.45) return a > 1 ? "instrument" : "jade"
    if (a > 0.61 && a < 1.85 && x > 33 && x < 35.6 && y < (x < 33.8 ? 0.2 : -0.9)) return "seat"
    return "air"
  }
  if (y > 1.64 && a > 1.25) return "satin"
  if (y > 2 && a < 0.67) return Math.abs(x % 5) < 1.5 ? "lamp" : "headliner"
  if (x > 24.5 && a > 1.5 && y < -0.45) return "walnut"
  // 观景窗前少排两张座椅。允许在舷窗边待一会儿，也能回身望向同伴。
  if (x > 16 && x < 23.4 && z < 0) {
    if (x > 21.5 && y < -0.64 && z < -1.3) return "walnut"
    if (x > 21.7 && y < 0.14 && z < -1.86) return "paper"
    return "air"
  }
  const t = (x + 31.6) % 4.65
  if (a >= 1.13 && x < 25.6 && x > -27) {
    if (t < (y > 0.12 ? 0.95 : 1.35) && y < 0.54) return y > 0.12 ? "paper" : "seat"
    if (t < 2.24 && y < -0.64) return a < 1.39 ? "wood" : "seat"
  }
  return "air"
}

const portPitch = 3 / flight([1, 0, 0])[0]

export function hullColor({ local: [x, y, z], distance }: Sample) {
  // 在外皮内退足一格，再在其内填装地板、座椅、行李架与灯。
  if (x > -30.5 && x < 40.5 && distance > 1.15) return inside(x, y, z)
  const a = Math.abs(z)
  const observation = z < -1.5 && Math.abs(x - 20.77) < 2.23 && Math.abs(y - 0.94) < 1.88
  if (observation) {
    const u = (x - 20.77) / 1.95, v = (y - 0.94) / 1.65
    return u ** 4 + v ** 4 < 1 ? "clear" : "gold"
  }
  if (x > 35.6 && x < 45 && y > 0.44 && y < 2.7 && (a > 1.16 || x > 40.5)) {
    if (Math.abs(x - 39.6) < 0.39 && a > 1.7) return "brace"
    return a < 0.26 ? "pearl" : "visor"
  }
  const door = Math.min(Math.abs(x + 27.6), Math.abs(x - 8.2), Math.abs(x - 29.5))
  if (door < 1.58 && a > 1.72 && Math.abs(y + 0.01) < 2.07) {
    if (door < 0.79 && y > 0.24 && y < 1.48) return "port"
    if (door < 0.6 && y < -0.3 && y > -1.23) return "vermilion"
    return door > 1 || Math.abs(y) > 1.51 ? "joint" : "satin"
  }
  if (x > -35.6 && x < 35.2 && a > 1.55 && y >= -0.13 && y < 1.68) {
    // 按飞行姿态量过舷窗间距，从总图正面看是一排分开的深蓝小格。
    const station = Math.round(x / portPitch) * portPitch
    const [u, v] = flight([x, y, z])
    const [p, q] = flight([station, 0.84, Math.sign(z) * 3.53])
    if (Math.floor(u) === Math.floor(p) && Math.floor(v) === Math.floor(q) && door > 2) return "port"
    return "satin"
  }
  if (x < -47 || x > 45) return y < -0.83 ? "steel" : "pearl"
  if (y < -2.8) return "shadow"
  if (y < -1.55) return "steel"
  if (y < -0.88 && x > -37.5 && x < 33) return "warm"
  return y > 1.9 ? "pearl" : "satin"
}

// 弧形前缘和几近平直的后缘。半展坐标、前缘、后缘、中心高度、厚度。
const planform: [number, number, number, number, number][] = [
  [1.5, 31, -44, -1.69, 3.65], [3.8, 28, -44, -1.76, 3.44],
  [5.2, 20.5, -43.8, -1.74, 3.16], [7, 12.5, -43.5, -1.62, 2.94],
  [9.7, 4.2, -43, -1.5, 2.7], [12.8, -3.5, -42.6, -1.34, 2.55],
  [16, -9.9, -42, -1.17, 2.28], [19.7, -16.6, -41.6, -0.99, 2.1],
  [23, -21.7, -41.4, -0.95, 1.83], [25.4, -25.5, -41.2, -1.03, 1.68],
  [27.5, -30.2, -40.9, -1.28, 1.54],
]

function wing(side: number): Leaf {
  const sections = planform.map(([s, front, back, y, t]) => {
    // 前缘下垂，翼弦约四分之一处最高，后铰线压低。
    const profile: Point2[] = [
      [0, -0.16, 0.38], [0.046, -0.04, 0.44], [0.25, 0.08, 0.51],
      [0.68, 0.03, 0.46], [0.9, 0, 0.4], [1, -0.07, 0.38],
    ].map(([f, offset, thick]): Point2 => [front + f * (back - front), -(y + t * (offset + thick))])
    for (const [i, h] of [0.45, 0.41, 0.44, 0.43, 0.45, 0.36].entries()) {
      const j = 5 - i
      profile.push([profile[j][0], profile[j][1] + 2 * h * t])
    }
    return { y: s * side, profile }
  })
  if (side < 0) sections.reverse()
  const shape = loft(sections, { smooth: true, steps: 3 })
  shape.points = shape.points.map(([a, b, c]) => [a, -c, b])
  return { id: side < 0 ? "left-wing" : "right-wing", fill: "wing", ...shape }
}

export function wingColor({ local: [x, y, z] }: Sample) {
  const s = Math.abs(z)
  const i = planform.findIndex(([v]) => s <= v)
  const a = planform[Math.max(0, i - 1)], b = planform[i < 0 ? planform.length - 1 : i]
  const q = (s - a[0]) / (b[0] - a[0] || 1)
  const front = a[1] + q * (b[1] - a[1]), back = a[2] + q * (b[2] - a[2])
  if (s > 26.36 && x > -33 && x < -29) return z < 0 ? "redLight" : "greenLight"
  if (s > 26.42 || x > front - 1.35) return "steel"
  if (x < back + 1.2) return "brace"
  if (x < back + 6.74) {
    if (x > back + 5.8 || Math.abs((s % 5.6) - 2.6) < 0.42) return "joint"
    return "steel"
  }
  if (s < 18 && s > 5.4 && x < -12 && y < -1.6) return "shadow"
  if (Math.abs(s - 19.2) < 0.38 || Math.abs(x + 12) < 0.34) return "satin"
  if (y < -1.5) return "steel"
  return x > front - 3.8 ? "satin" : "pearl"
}

function tail(): Leaf {
  const stations = [[1.2, -54.6, -17, 1.65], [3.9, -55.4, -24.2, 1.42], [6.7, -56, -31.2, 1.2],
    [12.3, -57.7, -40.4, 1.12], [16.9, -59, -47.4, 1], [18.8, -59, -49.2, 0.78]]
  const profiles = stations.map(([y, back, front, width]) => {
    const c = front - back
    const profile: Point2[] = [[back, -width * 0.56], [back + c * 0.29, -width],
      [front - c * 0.21, -width * 1.15], [front, -width * 0.52], [front, width * 0.52],
      [front - c * 0.21, width * 1.15], [back + c * 0.29, width], [back, width * 0.56]]
    return { y, profile }
  })
  return { id: "fin", fill: "rudder", ...loft(profiles, { smooth: true, steps: 4 }) }
}

export function rudderColor({ local: [x, y] }: Sample) {
  if (y > 17.75) return "pearl"
  const stripe = x + 1.2 * y
  if (stripe < -41.4 || y < 4) return "satin"
  if (stripe < -39.8) return "gold"
  if (stripe < -32.9) return "vermilion"
  if (stripe < -31.2) return "rouge"
  return "pearl"
}

export function airframe(): Group {
  return { id: "hull", name: "长锥机首和弧形三角翼", kind: "group", children: [
    wing(-1), wing(1), tail(),
    fusiform("saloon", "hullSkin", hull.map(([x, y, ry, rz]) => section(x, y, 0, ry, rz))),
    { id: "tip", kind: "line", fill: "satin", points: [[57, -0.78, 0], [64.1, -0.95, 0]] },
    { id: "tailcone", kind: "line", fill: "steel", points: [[-57, 1.3, 0], [-62.2, 1.72, 0]] },
  ] }
}
