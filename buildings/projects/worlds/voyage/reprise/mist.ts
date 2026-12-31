import { loft, type Group, type Leaf, type Point, type Point2 } from "astra-canvas"
import { fromAxis, station } from "./plan.ts"
import { column, line } from "./style.ts"

function bank(): Leaf {
  // 保留一段连续、密不透光的云冠；近侧第一排格子的 X-Z 必为 45。
  const profile: Point2[] = [[44.5, -16.3], [47.4, -16.3], [47.4, 16.3], [44.5, 16.3]].map(([delta, v]) => {
    const [x, , z] = fromAxis(delta * Math.SQRT1_2, v, 0)
    return [x, z]
  })
  return { id: "horizon", fill: "goldCloud", ...loft([{ y: 3, profile }, { y: 11, profile }]) }
}

export function wisps(random: (key: string) => number): Group {
  const parts: Leaf[] = []
  const mist = (id: string, center: Point, radii: Point, bright = 0, limit = false) => {
    const [x, y, z] = center
    const rx = Math.min(radii[0], 44.8 - Math.abs(x))
    const ry = Math.min(radii[1], y + 9.7)
    const rz = Math.min(radii[2], 38.6 - Math.abs(z))
    if (Math.min(rx, ry, rz) < 0.75) return
    parts.push({ id, kind: "ellipsoid", fill: "fog", center, radii: [rx, ry, rz], params: { bright, bank: +limit, vault: +id.startsWith("moor") } })
  }

  // 低处只掩住拱脚，前侧让出透光的券洞。
  for (let i = 0; i < 31; i++) {
    const s = i * 5.84, id = "low-" + i
    const r = 4.8 + 3.4 * random(id)
    const c = station(s, (random(id + "-d") - 0.45) * 6, -5.7 + 1.4 * random(id + "-h"))
    mist(id, c, [r + 0.8, 2.7 + 0.89 * random(id + "-depth"), r], 0.14)
  }
  // 从步道两面堆起云，一部分回廊埋进云里，入口与末端不封。
  for (let i = 0; i < 10; ++i) {
    const s = 134 + 4.35 * i
    const a = "moor-" + i, r = random(a)
    mist(a, station(s, 7.8, 0.4 + 2.9 * r), [4.8, 5.2 + 2.6 * r, 4.5], 0.07)
    mist(a + "-lower", station(s, 5.9, -1.7), [6, 4.5, 4.3], 0.11)
    mist(a + "-inside", station(s, -8.4, -1.8 + r * 1.6), [4.6, 2.6 + 2.1 * r, 3.8], 0.11)
    if (i > 1 && i < 8) mist(a + "-top", station(s, 5, 9.3), [3.9, 2.3 + 2.7 * r, 4.1])
  }
  for (let i = 0; i < 12; ++i) {
    const v = -15.7 + 2.8 * i, id = "fringe-" + i
    const r = random(id)
    mist(id + "-base", fromAxis(31, v, -0.5), [5.8, 6.8, 5.8], 0.08)
    mist(id + "-top", fromAxis(33.8, v, 5 + r), [4.5, 4.3 + r * 0.85, 4.6], 0, true)
    mist(id + "-puff", fromAxis(29.9, v, 4.4 + 1.3 * r), [4 + r, 3.6 + r, 3.9], 0.12, true)
    mist(id + "-sift", fromAxis(27.4, v, 1 + 2 * r), [2.8, 3.3, 2.9], 0.15, true)
  }
  // 云冠两端的积云和背后的光边保留整圈柔和轮廓。
  for (let i = 0; i < 10; ++i) {
    const v = -13 + 3.2 * i, r = random("rear-" + i)
    mist("rear-" + i, fromAxis(36.3, v, 6.7 + r * 0.5), [4.6, 3.3 + 1.94 * r, 4.7], 0.08)
  }
  for (const side of [-1, 1]) {
    mist("windward-" + side, fromAxis(30.5, 18.6 * side, 4.2), [4.1, 7.3, 4.1], 0.1)
    mist("streak-" + side, fromAxis(30.5, 19.3 * side, 9), [3.8, 3.1, 3.8], 0.11)
  }
  parts.push(bank())
  return { id: "mist", name: "晨昏云堤", kind: "group", children: parts }
}

export function well(): Group {
  const parts: Leaf[] = [
    column("well-base", "shadow", 0.5, 0.5, -7.5, -3.6, 10.6),
    column("well-belt", "brass", 0.5, 0.5, -4.7, -3.6, 11.3),
    column("well-rim", "porcelain", 0.5, 0.5, -3.6, -2, 11.9),
    column("well-trim", "gilt", 0.5, 0.5, -3, -2, 10.9),
    column("well-surface", "pool", 0.5, 0.5, -3, -2, 9.7),
  ]
  for (const side of [-1, 1]) {
    // 静水的底梁敷在环廊下。桥面上的行者可从拱券之间望向日晷。
    parts.push(
      line("axis-" + side, "shadow", [fromAxis(8 * side, 0, -4.9), fromAxis(17.2 * side, 0, -4.9)], 1.3),
      line("arc-" + side, "brass", [fromAxis(9 * side, 0, -5), fromAxis(16.5 * side, 0, -2.6)], 1.01),
    )
  }
  for (let i = 0; i < 12; ++i) {
    const a = Math.PI * i / 6 + Math.PI / 12
    const at = (r: number, y: number): Point => [0.5 + r * Math.cos(a), y, 0.5 + r * Math.sin(a)]
    parts.push(line("minute-" + i, "sunlit", [at(8.2, -2.5), at(10.3, -2.5)], 0.64))
  }
  // 一根细小的偏针在池水上沿太阳的方位抬起，避开天际线。
  parts.push(
    column("needle-base", "brass", 0.5, 0.5, -4.1, -1, 2.4),
    line("needle", "gilt", [[-3, -1.5, 3.5], [4.8, 2.2, -3.3]], 0.81),
    column("needle-tip", "sunlit", 4.8, -3.3, 1.8, 3.1, 0.85),
  )
  return { id: "oculus", name: "十二刻静水", kind: "group", children: parts }
}
