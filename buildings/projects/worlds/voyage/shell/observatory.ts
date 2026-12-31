import type { Part, Point, Fill } from "astra-canvas"
import { sin, cos, degree, tau, trace, box, hoop, group, plus, globe, cells, circle, cord, disk, abs, hypot, floor, max } from "./loom.ts"

const cx = 7.5, cz = 0.5
const archCount = 18, radius = 30
const pier = (k: number) => (360 / archCount * k) * degree
const onRim = (k: number, r: number, y: number) => circle([cx, y, cz], r, pier(k))
const stoneColors = ["ivory", "dune", "ivory", "chalk", "ivory"] as const

// 邻近两柱之间的楔块，拱脚以下只留柱身，不使玻璃和门洞相冲。
export function arcade() {
  const parts: Part[] = []
  // 东入口恰好居两柱之中，柱位转过半跨让出进深。
  for (let k = 0; k < archCount; k++) {
    const items: Part[] = []
    const a = k + 0.5, column = (h: number) => onRim(a, radius, h)
    items.push(disk("foot", "dune", column(8), 2.75, 2))
    items.push(disk("plinth", "chalk", column(9.5), 2.4, 1))
    items.push(disk("ankle", "brass", column(10.5), 1.96, 1))
    items.push(disk("shaft", "ivory", column(16), 1.69, 10, 1.39))
    items.push(cord("flute", "china", [onRim(a, radius + 1.32, 11), onRim(a, radius + 1.32, 21)], 0.74))
    items.push(disk("collar", "champagne", column(21.5), 2.05, 1))
    items.push(disk("neck", "dune", column(22.6), 2.1, 1.4, 2.85))
    items.push(disk("capital", "chalk", column(23.6), 3.1, 1.1))
    // 以不同高度的同心拱丝拼成尖顶接缝，内外檐同心。
    const apex = (v: number, y: number, depth: number): Point => {
      const h = sin(Math.PI * v)
      return onRim(k + 0.5 - 0.49 * cos(Math.PI * v), radius + depth, y + 4.85 * h)
    }
    for (let j = 0; j < 9; j++) {
      const v = (j + 0.5) / 9
      const low = 22.9 + Math.sqrt(max(0, 1 - ((v - 0.5) * 2) ** 2)) * 4.85
      const center = onRim(a + v, radius, (29 + low) / 2)
      items.push({ ...box("arch-" + j, stoneColors[(j + k) % 5], [0, 0, 0], [3.5, 29 - low, 1.6]),
        transform: { translate: center, rotate: -(a + v) * 360 / archCount } })
    }
    items.push(cord("arch-moulding", "chalk", trace(20, v => apex(v, 22, 1.45)), 1.15))
    items.push(cord("arch-trim", "champagne", trace(20, v => apex(v, 22, 2.2)), 0.69))
    items.push(globe("crown", "brass", onRim(k + 1, radius + 2.54, 27.7), [1.5, 1.6, 1.42]))
    if (k < 8 || k > 16) {
      const lantern = (y: number) => onRim(k + 1, radius - 1, y)
      items.push(cord("wire", "umber", [lantern(23), lantern(27)], 0.55))
      items.push(disk("hood", "brass", lantern(23), 1.48, 1.25, 0.7))
      items.push(disk("lamp", k % 3 === 0 ? "flame" : "honey", lantern(21.5), 0.95, 2.2))
      items.push(disk("lamp-tip", "bronze", lantern(20), 0.9, 1))
    }
    parts.push(group("span-" + k, "拱间 " + k, items))
  }
  return group("porch", "海上连拱", parts)
}

function stairWell(x: number, z: number) {
  return x >= 19 && x <= 25 && z <= -10 && z >= -17
}

export const dial: Fill = {
  name: "时环台与升梯开口", preview: "ivory",
  apply({ local: [X, Y, Z] }) {
    const x = floor(X), y = floor(Y), z = floor(Z)
    if (stairWell(x, z)) return
    const a = Math.atan2(Z - cz, X - cx), r = hypot(X - cx, Z - cz)
    const tooth = abs(sin(a * 36)), hours = abs(sin(a * 12))
    if (y < 31) {
      if (y <= 28) return
      if (y === 29 && r < 32.3) return r > 31.2 ? "brass" : "dune"
      if (y === 30 && r < 33) return r > 31.7 ? "lip" : "ivory"
      return
    }
    if (r > 32.3) return
    if (r > 31.3) return "champagne"
    if (r > 27) return floor((a + tau) * 21) % 2 ? "ivory" : "chalk"
    if (r > 26 || abs(r - 20) < 0.55) return "brass"
    if (r > 20) {
      if (hours < 0.25) return "gilt"
      if (tooth < 0.45 && r > 23.5) return "china"
      return "deep"
    }
    const star = abs(cos(a * 4))
    if (r < 9 + 10 * star ** 5) return sin(a * 8) > 0 ? "sea" : "tile"
    return "chalk"
  },
}

export function dialPlate() {
  const stage: Part[] = [
    disk("plate", "dial", [cx, 30.54, cz], 33.2, 2.92),
    hoop("hem", "china", [cx, 30.45, cz], 32.54, 0.8),
    hoop("corbel", "ivory", [cx, 29.34, cz], 30.06, 1.64),
  ]
  for (let j = 0; j < 13; j++) {
    const s = j * 0.5 - 0.5
    const rail = (t: number, r: number, h: number) => onRim(s + t / 2, r, h)
    stage.push(disk("baluster-" + j, "ivory", rail(0, 31, 33.5), 0.99, 3))
    stage.push(disk("cap-" + j, j % 3 ? "brass" : "honey", rail(0, 31, 35.2), 1.15, 1))
    if (j < 12) {
      stage.push(cord("guard-" + j, "champagne", trace(5, t => rail(t, 31, 34.5)), 0.76))
      stage.push(cord("rod-" + j, "brass", trace(5, t => rail(t, 31, 32.63)), 0.53))
    }
  }
  return group("watch", "黄道时盘", stage)
}

// 从右侧拱廊上升，藏在玻璃口最右侧。中段设一处两格深的停步处。
export function stairs() {
  const blocks: Part[] = []
  for (let i = 1; i <= 25; i++) {
    const z = 8 - i - Number(i >= 14)
    const top = 6 + i
    const reach = z - Number(i === 13)
    blocks.push(cells("tread-" + i, "chalk", 20, top, reach, 24, top, z))
    blocks.push(cells("soffit-" + i, "dune", 19, top - 2, reach, 25, top - 1, z))
    for (const x of [19, 25]) {
      blocks.push(cells("stringer-" + x + "-" + i, "ivory", x, top - 1, reach, x, top + 1, z))
      const post = i % 4 === 1
      if (post) blocks.push(cells("rod-" + x + "-" + i, "brass", x, top + 1, z, x, top + 1, z))
      blocks.push(cells("rail-" + x + "-" + i, post ? "honey" : "champagne", x, top + 2, reach, x, top + 3, z))
    }
    if (i % 8 === 4) blocks.push(cells("pillar-" + i, "ivory", 21, 7, z, 23, top - 3, z + 1))
  }
  return group("stair", "从星室到观测台", blocks)
}

/** 仰起的光轴按套筒逐节放宽。支架与镜筒共用耳轴，基脚有三个方向。 */
export function refractor() {
  const pivot: Point = [14.5, 44.5, 12.5]
  const az = 64, el = 21
  const scope: Part[] = []
  const top: Point = [pivot[0], 39.5, pivot[2]]
  for (let i = 0; i < 3; i++) {
    const r = az * degree * -1 + tau * i / 3 + 0.6
    const foot = circle([pivot[0], 32.5, pivot[2]], 7.4, r)
    scope.push(cord("leg-" + i, "wood", [foot, top], 1.29))
    scope.push(cord("brass-leg-" + i, "brass", [circle(foot, 0.7, r), circle(top, 0.8, r)], 0.69))
    scope.push(disk("shoe-" + i, "bronze", foot, 1.5, 1))
    scope.push(disk("shoe-pad-" + i, "gilt", plus(foot, [0, 0.7, 0]), 1.2, 1))
  }
  scope.push(disk("turntable", "umber", top, 3.3, 1.6))
  scope.push(disk("axis", "brass", plus(top, [0, 1.22, 0]), 3.7, 1.4))
  scope.push(disk("yoke", "deep", plus(top, [0, 2.5, 0]), 3.3, 1.6))
  const frame: Part[] = []
  for (const s of [-1, 1]) {
    frame.push(box("fork-" + s, "brass", [s * 3, -1.1, 0], [1.8, 5, 2.45]))
    const x = s * 4.5
    frame.push({ ...disk("pivot-" + s, "bronze", [0, 0, 0], 2.76, 1.63), transform: { rotate: [0, 0, 90], translate: [x, 0, 0] } })
    frame.push({ ...disk("teeth-" + s, "gilt", [0, 0, 0], 2.15, 1.1), transform: { rotate: [0, 0, 90], translate: [x + s * 0.77, 0, 0] } })
    frame.push(globe("screw-" + s, "umber", [x + s * 1.55, 0, 0], [1, 1, 1]))
  }
  scope.push({ ...group("mount", "赤道仪架", frame), transform: { translate: pivot, rotate: az } })
  const tube: Part[] = []
  const barrel = (id: string, fill: string, from: number, to: number, r: number, end = r) =>
    tube.push(disk(id, fill, [0, (from + to) * 0.5, 0], r, to - from, end))
  barrel("drawtube", "brass", -12, -5, 1.53, 1.95)
  barrel("eyepiece", "deep", -13.7, -11.6, 1.66)
  barrel("eye", "lens", -14.2, -13.62, 1.13)
  barrel("cradle", "umber", -6.1, 2.8, 2.2, 2.75)
  barrel("mantle", "brass", 2.7, 12.1, 2.91, 3.34)
  barrel("shade", "bronze", 12.1, 17, 3.42, 3.83)
  barrel("end", "deep", 16.98, 17.72, 3.78)
  barrel("objective", "lens", 17.71, 18.22, 2.82)
  tube.push(globe("flare", "glint", [-1.25, 18.22, -1.1], [0.84, 0.68, 0.89]))
  const fittings = [[-11, 1.94], [-7, 2.29], [-3.6, 2.66], [2.9, 3.37], [10.7, 3.98], [15.88, 4.1]]
  fittings.forEach(([v, r], i) => {
    barrel("collar-" + i, i % 2 ? "champagne" : "gilt", v - 0.65, v + 0.65, r)
  })
  tube.push(cord("slit", "champagne", [[-1.8, -9, 0], [-3, 4, 0], [-3.7, 15, 0]], 0.67))
  tube.push(cord("finder", "deep", [[0, -6, -4.1], [0, 5, -4.1]], 0.82))
  tube.push(cord("finder-arm", "brass", [[0, -3, -2], [0, -3, -4.1], [0, 2, -4.1], [0, 2, -2]], 0.61))
  tube.push(globe("finder-light", "glint", [0, 5, -4.1], [0.87, 0.87, 0.87]))
  scope.push({ ...group("lens", "偏转光轴", tube), transform: { translate: pivot, rotate: [90 - el, az, 0] } })
  return group("scope", "留给路过的彗星", scope)
}
