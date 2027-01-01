import type { Fill, Point } from "astra-canvas"
import { Joinery, grain } from "@/shared/lib/joinery.ts"
import { lantern } from "./ornament.ts"

const pavement: Fill = {
  name: "巷内石路与运纸轨", preview: "stone",
  apply({ cell: [x, , z] }) {
    const dx = Math.abs(x - 15)
    const v = grain(Math.floor(x / 2), Math.floor(z / 2), 34)
    if (dx <= 9 && (z > 184 || z < 122)) {
      if (dx === 9 || dx === 6) return "bronze"
      return dx === 8 || dx === 7 && z % 3 ? "gold" : "cream"
    }
    const [w, front, gap] = x < 0 ? [-29, 162, 10] : [56, 157, 8]
    const u = Math.abs(x - w)
    if (z >= front - 26 && u <= gap + 1) {
      if (u === gap) return "iron"
      if (u === gap + 1) return "copper"
      if (z % 4 === 0) return "umber"
      if (z < front) return "ash"
    }
    if (z <= front && u < gap + 11) return v < .11 ? "ashwood" : "umber"
    if ((z + Math.floor(x / 7)) % 13 === 0) return "stone"
    const band = u > gap + 6 && u <= gap + 11
    return band ? (v < .38 ? "ash" : "stone") : v < .13 ? "stone" : v < .45 ? "cream" : "vellum"
  },
}

const inlay: Fill = {
  name: "拼木地板与罗盘", preview: "ashwood",
  apply({ cell: [x, , z] }) {
    const u = Math.abs(x - 15), v = Math.abs(z - 151)
    const a = Math.min(u, v), b = Math.max(u, v)
    const r = Math.hypot(u, v)
    if (r < 9) {
      if (r < 1.6) return "gold"
      if (r > 7.6) return "keel"
      if (r > 6.7 || b + a * 2 < 6) return "edge"
      if (a === b) return "gold"
      return "green"
    }
    if (u < 4) return u === 3 ? "gold" : u === 2 ? "wine" : "rose"
    if (u === 12 || v === 28) return "keel"
    return Math.floor((x + z) / 4) % 2 ? "ashwood" : "umber"
  },
}

const types: Fill = {
  name: "铅字格与卷帙", preview: "umber",
  apply({ local: [x, y, z], params: p }) {
    const shelf = Math.floor(y)
    const bay = Math.floor(x + z)
    if (shelf % 4 === 0 || bay % 7 === 0) return "keel"
    if (p.boxes > 0) {
      if (shelf % 4 === 2 && Math.abs(bay % 7) === 3) return "gold"
      return Math.floor(bay / 7) % 2 ? "bronze" : "umber"
    }
    const n = grain(bay, Math.floor(y / 4), 108)
    if (shelf % 4 === 3 && n < .22) return "ink"
    if (shelf % 4 === 1 && n > .78) return "edge"
    return ["wine", "green", "bronze", "rose", "dusk", "copper", "jade", "vellum"][Math.floor(8 * n)]
  },
}

export const roomFills = { pavement, inlay, types }

// 屋内比海堤抬高三格。四向铺半砖台阶，南北贯通，横向的两端落在机房背后。
export function thresholds(g: Joinery): void {
  g.span("street", "pavement", -54, 11, 112, 79, 11, 198)
  g.span("sill", "stone", -3, 12, 121, 33, 14, 185)
  g.span("wood", "inlay", -1, 14, 124, 31, 14, 181)
  g.span("landing", "cream", 8, 12, 185, 22, 14, 189)
  g.span("band", "gold", 9, 14, 185, 21, 14, 185)
  for (const sign of [-1, 1]) {
    const edge = g.group("stair-" + sign)
    const first = sign === 1 ? 195 : 115
    const way = sign === 1 ? 35 : -5
    const x0 = sign === 1 ? 27 : -9
    edge.span("side-door", "air", x0, 12, 137, x0 + 12, 21, 144)
    edge.span("lintel", "keel", x0 + 1, 22, 136, x0 + 11, 23, 145)
    if (sign > 0) edge.span("doorstep", "cream", 27, 12, 137, 29, 14, 144)
    else edge.span("doorstep", "cream", 1, 12, 137, 3, 14, 144)
    for (let k = 0; k < 6; k++) {
      const h = 12 + Math.floor(k / 2)
      const z = first - sign * k
      const x = way - sign * k
      if (h > 12) {
        edge.span("base-" + k, "stone", 8, 12, z, 22, h - 1, z)
        edge.span("support-" + k, "stone", x, 12, 137, x, h - 1, 144)
      }
      const grade = k % 2 ? "cream" : "half"
      edge.span("length-" + k, grade, 8, h, z, 22, h, z)
      edge.span("width-" + k, grade, x, h, 137, x, h, 144)
    }
    for (const s of [-1, 1]) {
      const rail = edge.group("rail-" + s)
      const x = 15.5 + s * 7
      rail.box("shoe", "ash", [x, 13.5, first + .5], [2.45, 3, 2.6])
      rail.box("heel", "cream", [x, 14.5, first - sign * 5 + .5], [2.45, 5, 2.6])
      rail.line("top", "stone", [[x, 14, first + .5], [x, 17, first - sign * 5 + .5]], 1)
      rail.line("bar", "gold", [[x, 15, first + .5], [x, 18, first - sign * 5 + .5]], .83)
      rail.oval("tip", "gold", [x, 15.4, first + .5], [1.17, 1.26, 1.27])
      rail.oval("finial", "green", [x, 18.41, first - sign * 5 + .5], [1.56, 1.68, 1.55])
    }
  }
}

function mezzanine(g: Joinery): void {
  g.span("rim", "keel", -1, 25, 124, 31, 25, 138)
  g.span("boards", "ashwood", -1, 26, 124, 31, 26, 138)
  g.span("thread", "gold", -1, 26, 139, 31, 26, 139)
  for (const x of [0, 7, 22, 30]) {
    const post = g.group("post-" + x)
    post.span("foot", "bronze", x, 15, 135, x + 1, 16, 136)
    post.span("upright", "keel", x, 16, 135, x + 1, 29, 136)
    post.span("neck", "copper", x - 1, 24, 134, x + 1, 24, 137)
    post.line("bracket", "umber", [[x + .5, 22, 135], [x + .5, 25, 131]], 1.14)
  }
  for (const x of [1, 5, 9, 13, 17, 21, 23, 28, 31])
    g.span("baluster-" + x, "bronze", x, 27, 138, x, 29, 138)
  g.span("rail-left", "copper", -1, 29, 138, 23, 29, 138)
  g.span("rail-right", "copper", 28, 29, 138, 31, 29, 138)
  // 梯下留空，东机房的来路从梯板上方的夹层下面穿过。
  for (let i = 0; i < 24; i++) {
    const y = 15 + Math.floor(i / 2)
    const z = 163 - i
    if (i > 1) g.span("back-" + i, "keel", 24, y - 1, z, 27, y - 1, z)
    g.span("step-" + i, i % 2 ? "umber" : "plank", 24, y, z, 27, y, z)
    if (i % 4) continue
    for (const x of [23, 28]) g.span("shaft-" + x + "-" + i, "bronze", x, y, z, x, y + 2, z)
  }
  for (const x of [23.5, 28.5]) {
    const rail = g.group(x < 24 ? "in" : "out")
    rail.line("edge", "copper", [[x, 17.45, 164], [x, 29.61, 139]], .91)
    rail.line("back", "keel", [[x, 15.4, 163], [x, 26.84, 139]], 1.12)
  }
}

function desk(g: Joinery): void {
  g.box("table", "umber", [0, 1.35, 0], [7.16, 1.16, 11.31])
  for (const s of [-1, 1]) {
    g.box("foot-" + s, "keel", [0, .96, 4.26 * s], [6.02, 2.2, 1.56])
    g.box("vane-" + s, "copper", [s * 3.47, 1.42, 0], [1.07, 1.2, 11.23])
  }
  g.box("paper", "paper", [.3, 2.5, 1.31], [4.17, 1.08, 4])
  g.box("press", "gold", [0, 3.75, 2.81], [3.7, 1.13, 1.13])
  g.box("inkwell", "ink", [-1.12, 3.16, -2.18], [1.58, 1.49, 1.77])
  g.line("quill", "vellum", [[-1.12, 3.75, -2.18], [-2.47, 5.36, -1.73], [-2.86, 6.41, -1.57]], .8)
  g.box("blotter", "red", [1.58, 2.82, -3.01], [2.11, 1.65, 2.73])
  g.cylinder("lamp", "gold", [-2.23, 3.5, 3.87], 1, 2.17)
  g.oval("glass", "flame", [-2.23, 5.08, 3.87], [1.06, 1.41, 1.01])
  g.cylinder("lid", "green", [-2.23, 6.26, 3.87], 1.85, 1.29, .74)
}

function chandelier(g: Joinery): void {
  g.cylinder("chain", "bronze", [0, 46, 0], .71, 35)
  g.cylinder("hub", "gold", [0, 33.5, 0], 1.47, 9.3)
  g.cylinder("shade", "green", [0, 29.5, 0], 1.43, 4.6, 3.21)
  g.ring("wheel", "gold", [0, 30, 0], 6.23, .83)
  g.ring("shadow", "bronze", [0, 31.71, 0], 6.24, .91)
  g.oval("heart", "flame", [0, 27.1, 0], [1.74, 2.63, 1.72])
  for (let i = 0; i < 6; i++) {
    const arm = g.group("arm-" + i, { rotate: i * 60 })
    arm.line("chain", "iron", [[0, 38, 0], [4.12, 33, 0], [6.12, 31, 0]], .77)
    arm.line("spoke", "gold", [[0, 29.43, 0], [7.34, 30.79, 0]], .8)
    lantern(arm.group("lamp"), 7.34, 27.35, 0)
  }
}

export function workroom(g: Joinery): void {
  mezzanine(g.group("gallery"))
  for (const x of [8, 9, 10]) {
    g.span("pad-" + x, x === 10 ? "plank" : "umber", x, 15, 160, x, 15, 166)
    if (x === 8) g.span("step-" + x, "plank", x, 16, 160, x, 16, 166)
  }
  desk(g.group("copy", { translate: [4.5, 15, 163.5] }))
  desk(g.group("letters", { translate: [26.5, 15, 174.5], rotate: 180 }))
  desk(g.group("archive", { translate: [6.5, 27, 130.5], rotate: 90 }))
  const shelves: [Point, Point, number][] = [
    [[.5, 20, 152], [3, 10, 11], 1], [[29.5, 20, 152], [3, 10, 11], 0],
    [[3.5, 19.5, 127.5], [8, 9, 3], 0], [[23.5, 32.5, 126.5], [14, 11, 3], 0],
    [[.5, 31, 131.5], [3, 8, 13], 1], [[29.5, 32.5, 131.5], [3, 11, 11], 0],
  ]
  for (const [i, [center, size, boxes]] of shelves.entries())
    g.add({ id: "case-" + i, kind: "box", fill: "types", center, size, params: { boxes } })
  for (const z of [129, 142, 155, 168, 180]) {
    const truss = g.group("truss-" + z)
    truss.box("tie", "keel", [15.5, 43, z], [35, 2.1, 2.1])
    truss.box("king", "bronze", [15.5, 53, z], [2.3, 22, 2.3])
    for (const s of [-1, 1]) {
      truss.line("beam-" + s, "umber", [[15.5, 63, z], [15.5 + 17 * s, 43, z]], 1.73)
      truss.line("link-" + s, "copper", [[15.5, 44, z], [15.5 + 9 * s, 53, z]], 1.13)
      truss.line("arch-" + s, "bronze", [[15.5 + 16 * s, 35, z], [15.5 + 10 * s, 43, z]], 1.17)
    }
  }
  chandelier(g.group("wheel", { translate: [15.5, 0, 155.5] }))
}
