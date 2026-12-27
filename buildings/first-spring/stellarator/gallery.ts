import type { Fills } from "astra-canvas"
import { Assembly, PI, TAU, sin, cos, polar, samples, arc } from "./shapes.ts"
import { outer, inner } from "./floor.ts"
import { axis, phase } from "./magnets.ts"

const bays = 36
const openBay = (j: number) => j < 2 || j > 33 || j === 17 || j === 18
const stage = (x: number) => arc(x, bays)
const panel = (k: number, t: number, z: number, y: number) => polar(t, (k === 1 ? outer(t) : inner(t)) - k * z, y)

export const workshop: Fills = {
  traces: {
    name: "设备阵列与工作指示灯",
    preview: "navy",
    apply(s) {
      const [x, y, z] = s.local
      if (y < 7 || y > 14) return "steel"
      if (Math.abs(z) < 1 && y < 14) return "navy"
      if (Math.abs(x) % 3 < 1 || y % 4 < 1) return "seal"
      const f = s.random()
      return y % 4 < 2 ? (f < 0.22 ? "status" : f < 0.44 ? "led" : "panel") : f < 0.24 ? "lamp" : "abyss"
    },
  },
  register: {
    name: "环向储能柜",
    preview: "steel",
    apply(s) {
      const [x, y, z] = s.local
      if (y < 7.8 || y > 13) return "navy"
      if (Math.abs(x) < 3.25 && Math.abs(z) < 1.75) return
      if (y > 12.5 || y < 8.5) return "brass"
      return Math.floor(x + 0.25) % 2 === 0 ? "abyss" : y > 10.8 ? "amber" : "steel"
    },
  },
  walkway: {
    name: "热力管廊",
    preview: "alum",
    apply({ local: [x, y, z] }) {
      if (y < 18) return Math.abs(z) < 3 ? "steel" : undefined
      if (y < 19) return Math.abs(z) < 5 ? "navy" : "gilt"
      if (Math.abs(z) > 5) return "pearl"
      if (Math.abs(z) > 4) return "brass"
      if (Math.abs(x) % 7 < 1 && Math.abs(z) < 1) return "lamp"
      return "alum"
    },
  },
}

function arcade(gallery: Assembly, k: number, j: number) {
  const unit = gallery.group((k === 1 ? "porch" : "cloister") + j, (k === 1 ? "外厅" : "内院") + (j + 1))
  const p = (u: number, r: number, y: number) => panel(k, stage(j + u), r, y)
  const span = (z: number, y: number) => samples(6, (u) => p(u, z, y))
  const width = k === 1 ? 1.55 : 1.14
  const lit = j % 4 === 1 || j % 7 === 6
  const access = j % 4 === 0 || j % 7 === 2
  const window = lit ? "warmglass" : "glass"
  const top = k === 1 ? 16.3 : 16.55
  const port = k === 1 ? 4.6 : 3.7
  const swing = k === 1 ? 4.1 : 2.8

  // 贴合屋檐曲率的门廊。门洞和内圈巡检道按相同角度留空。
  unit.line("column", "shell", [p(0, 1.8, 7), p(0, 1.8, 13.1), p(0, 3.2, 17.3)], width)
  unit.line("flute", "brass", [p(0, 0.52, 7), p(0, 0.52, 12.8), p(0, 1.88, 17.3)], 0.84)
  unit.line("light", "hotLight", [p(0, 0.1, 8.5), p(0, 0.1, 11.8)])
  unit.line("foot", "seal", [p(0, 1.7, 6.65), p(0, 1.7, 7.12)], width + 0.48)
  if (openBay(j + 1)) unit.line("jamb", "shell", [p(1, 1.65, 7), p(1, 1.65, 17.3)], width)
  unit.skin("awning", "alum", 8, 1, (u, w) => p(u, 0.2 + 5.3 * w, 17.2 - 0.64 * w))
  unit.line(
    "arch",
    "pearl",
    samples(10, (t) => p((1 - cos(PI * t)) * 0.5, 1.64, top - swing + swing * sin(PI * t))),
    width,
  )
  unit.line(
    "reveal",
    lit ? "lamp" : "brass",
    samples(10, (t) => p((1 - cos(PI * t)) * 0.5, 1.9, top - swing - 1.2 + swing * sin(PI * t))),
    0.74,
  )
  for (const h of [7, 12.5, 16.3]) unit.line("edge" + h, h === 12.5 ? "bronze" : "steel", span(port, h), 0.78)
  if (access) {
    unit.skin("sidelightsL", window, 3, 1, (u, w) => p(u * 0.32, port, 6.25 + 10 * w))
    unit.skin("sidelightsR", window, 3, 1, (u, w) => p(0.68 + u * 0.32, port, 6.25 + 10 * w))
    unit.skin("transom", "warmglass", 3, 1, (u, w) => p(0.32 + u * 0.36, port, 12 + 4.25 * w))
    unit.line("stileL", "navy", [p(0.32, port, 6), p(0.32, port, 16)], 0.8)
    unit.line("stileR", "navy", [p(0.68, port, 6), p(0.68, port, 16)], 0.8)
    unit.line(
      "threshold",
      "alum",
      samples(3, (t) => p(0.28 + t * 0.44, port, 6.06)),
      0.88,
    )
  } else {
    unit.skin("glass", window, 6, 1, (u, w) => p(u, port, 6.4 + 10.1 * w))
    for (const v of [0.27, 0.5, 0.73])
      unit.line("mullion" + v, lit ? "bronze" : "navy", [p(v, port, 6), p(v, port, 16.6)])
  }
  if (lit || access) {
    unit.line("chord", "navy", [p(0.5, port + 1, 13.4), p(0.5, port + 1, 17.8)])
    unit.line(
      "lamp",
      "hotLight",
      samples(4, (t) => p(0.31 + 0.38 * t, port + 1, 13.5)),
      0.85,
    )
  }
}

function equipment(gallery: Assembly, j: number) {
  const angle = stage(j + 0.5)
  const sign = j % 2 === 0 ? 1 : -1
  const type = j % 6
  const unit = gallery.group("room" + j, "机组 " + (j + 1), {
    rotate: (angle * 180) / PI,
    translate: polar(angle, 101, 0),
  })
  // 环厅两侧分别是储能柜、计算机监控台、机泵和小休厅，中心留巡检通道。
  for (const k of [-1, 1]) {
    const local = unit.group("bank" + k, "设备间", { translate: [0, 0, k * 10.5], rotate: k === 1 ? 0 : 180 })
    if ((type === 0 && k === 1) || (type === 1 && k === -1) || (j % 9 === 5 && k === 1)) {
      local.box("floor", "teak", [0, 5.5, 0], [11, 1, 7])
      local.box("table", "oak", [0, 7.5, 0], [7, 1, 2])
      for (const side of [-1, 1]) {
        local.box("leg" + side, "navy", [side * 2.5, 6.5, 0.5], [1, 1, 1])
        local.box("settee" + side, "zinc", [0, 6.5, side * 2.5], [7, 1, 1])
        local.box("back" + side, "cyan", [0, 7, side * 3.5], [7, 2, 1])
        local.box("cup" + side, "pearl", [side * 2.5, 8.5, 0.5], [1, 1, 1])
      }
      local.line("lamp", "whiteLight", [
        [-2.9, 12.5, 0.05],
        [2.9, 12.5, 0.05],
      ])
      local.line("suspension", "darkrail", [
        [0.05, 12, 0.05],
        [0.05, 19.6, 0.05],
      ])
      continue
    }
    if (k === sign && type < 4) {
      local.box("screen", "traces", [0, 10.5, 1.7], [9, 9, 3])
      local.box("stile", "steel", [0, 7.5, -0.5], [8, 3, 2])
      local.box("control", "panel", [0, 8.5, -1.7], [8, 1, 1])
      for (const n of [-1, 1]) {
        local.box("monitor" + n, n === 1 ? "status" : "led", [2 * n, 10.5, 0.18], [2, 2, 1])
        local.box("chair" + n, "cedar", [2 * n, 6.5, -3.2], [2, 1, 2])
      }
    } else if (type === 3 || type === 4 || (k === -1 && type === 5)) {
      local.box("cell", "register", [0, 10, 0], [10, 8, 5])
      local.box("vents", "seal", [0, 14.5, 0], [6, 1, 4])
      for (const off of [-3, 0, 3]) local.box("cab" + off, off ? "brass" : "lamp", [off, 16.5, 0], [1, 4, 2])
    } else {
      for (const n of [-1, 1]) {
        local.disc("pump" + n, "steel", 2.7 * n, 0, 6, 14, 2.3)
        for (const h of [7, 11, 13])
          local.disc("coupler" + n + "-" + h, h === 11 ? "lamp" : "brass", 2.7 * n, 0, h, h + 1, 2.62)
        local.disc("dial" + n, "panel", 2.7 * n, 0, 14, 15, 1.75)
        local.line(
          "feed" + n,
          n === 1 ? "redhot" : "cyan",
          [
            [2.7 * n, 14, 0],
            [2.7 * n, 16, n],
            [2.7 * n, 18.8, n],
          ],
          1,
        )
      }
    }
  }
  unit.line(
    "trunk",
    "steel",
    [
      [-9, 17.5, 0],
      [9, 17.5, 0],
    ],
    1.5,
  )
  unit.box("light", "whiteLight", [0, 16, 0], [9, 1, 2])
  unit.line(
    "mains",
    "brass",
    [
      [-8.9, 16.4, -1.52],
      [8.9, 16.4, -1.52],
    ],
    0.93,
  )
}

export function halls() {
  const g = new Assembly("hall", "折光厂房与暖房")
  for (let j = 0; j < bays; j++)
    if (!openBay(j)) {
      arcade(g, 1, j)
      arcade(g, -1, j)
      equipment(g, j)
    }
  return g.node
}

// 谷底承座承受较大的竖向荷载。各承座由磁轴的同一相位求位置和高度。
export function bearings() {
  const g = new Assembly("bearing", "磁体承座与检修臂")
  for (let k = 0; k < 20; k++) {
    if (k % 4 === 0) continue
    const t = ((k * PI) / 2 - phase) / 5,
      [x, h, z] = axis(t)
    const low = k % 4 === 2
    const unit = g.group("base" + k, low ? "谷底承座" : "分叉托架", {
      translate: [x, 0, z],
      rotate: (t * 180) / PI,
    })
    const tip = h - 11.5
    const r = low ? 13 : 8
    unit.disc("clear", "air", 0, 0, 20, 21, r + 2.2)
    unit.disc("pedestal", "steel", 0, 0, 19, 22, r + 2, r)
    unit.disc("deck", "alum", 0, 0, 22, 23, r + 0.6)
    unit.disc("body", "navy", 0, 0, 23, tip - 1.3, r * 0.72, r * 0.57)
    unit.disc("throat", "brass", 0, 0, tip - 2.7, tip, r * 0.75)
    unit.disc("head", "steel", 0, 0, tip - 0.35, tip + 3, r * 0.8, r * 0.4)
    if (low) {
      unit.disc("insulator", "lamp", 0, 0, 23, 24, r * 0.85)
      for (let j = 0; j < 12; j++) {
        const a = arc(j, 12)
        unit.line(
          "spring" + j,
          j % 2 === 0 ? "pearl" : "brass",
          [polar(a, r - 0.9, 23), polar(a, r * 0.69, tip - 1)],
          1.35,
        )
        if (tip > 32) unit.line("rod" + j, "steel", [polar(a, r * 0.76, 23), polar(a, r * 0.77, tip - 1)], 1)
      }
    } else {
      for (const side of [-1, 1]) {
        const a = side * 5
        for (const j of [-1, 1]) {
          const f = "wing" + side + "-" + j
          const y = tip + side * (k % 4 === 1 ? -1 : 1) * 3
          unit.line(
            f,
            "shell",
            [
              [a * 1.75, 21.5, j * 7],
              [a, 25, j * 5],
              [a, tip - 6, j * 4.5],
              [a * 1.75, y + 1, j * 6],
            ],
            1.85,
          )
          unit.line(
            f + "-inlay",
            "brass",
            [
              [a, 22, j * 7],
              [a * 0.6, 26, j * 5.9],
              [a * 0.64, tip - 4, j * 5.6],
              [a * 1.36, y, j * 7.5],
            ],
            1.02,
          )
          unit.line(
            f + "-bus",
            j === 1 ? "redhot" : "cyan",
            [
              [a * 1.88, 20, j * 1.9],
              [a * 1.52, 26, j * 2.1],
              [a * 1.23, tip - 2, j * 2.1],
              [a * 1.65, y + 3, j * 2],
            ],
            1.17,
          )
        }
      }
      const floor = 0.45 * tip + 0.55 * 22
      unit.disc("platform", "titanium", 0, 0, floor, floor + 1.5, 8.3)
      unit.arc("belt", "gilt", 8.3, floor + 0.5, 0.86)
      unit.arc("rail", "fence", 8.1, floor + 1.9, 0)
      unit.line(
        "lamp",
        "hotLight",
        [
          [-2, floor - 1, 6],
          [2, floor - 1, 6],
        ],
        0.85,
      )
    }
  }
  return g.node
}

// 两端以同一标高接入园区跨谷热力桥，内端起弯抬升至磁环的冷却歧管。
export function row() {
  const g = new Assembly("coupling", "东西热力站")
  for (const k of [-1, 1]) {
    const arm = g.group("arm" + k, k === 1 ? "东线" : "西线", { scale: [k, 1, 1] })
    arm.box("deck", "walkway", [115, 18.5, 0.5], [60, 3, 11])
    arm.box("side", "fence", [136, 20.5, -4.5], [18, 1, 1])
    for (const z of [-4, 4]) {
      const p = "heel" + z
      arm.box(p + "-foot", "steel", [137, 7, z], [5, 2, 4])
      arm.box(p + "-shoe", "titanium", [137, 8.5, z], [4, 1, 3])
      arm.line(
        p + "-arch",
        "shell",
        [
          [129, 17, z],
          [134, 15, z],
          [137, 12, z],
          [137, 8, z],
          [137, 12, z],
          [141, 16, z],
          [144.5, 17, z],
        ],
        1.45,
      )
      arm.box(p + "-light", "lamp", [138.5, 11, z], [1, 5, 1])
    }
    arm.box("tie", "steel", [118, 20, 4], [9, 1, 5])
    arm.box("ring", "navy", [116, 22.5, 4.5], [5, 6, 6])
    const top = k === 1 ? 37 : 59
    arm.line(
      "main",
      "redhot",
      [
        [145, 22.5, 4.5],
        [119, 22.5, 4.5],
        [113, 25.5, 4.5],
        [109, 32, 4.5],
        [107, top, 4.5],
      ],
      1.55,
    )
    arm.line(
      "hot",
      "amber",
      [
        [145, 23.8, 4.5],
        [119, 23.8, 4.5],
        [114, 26.8, 4.5],
        [110, 33.3, 4.5],
        [108, top, 4.5],
      ],
      0.85,
    )
    arm.line("sidefeed", "gilt", [
      [139, 21.5, 2],
      [119, 21.5, 2],
      [113, 24.5, 2],
      [109, 31, 2],
      [107, top, 2],
    ])
    for (const x of [141, 132, 123]) {
      arm.box("shoe" + x, "steel", [x, 20.5, 4], [2, 1, 4])
      arm.line(
        "clasp" + x,
        "brass",
        samples(9, (u) => [x + 0.5, 22.5 + 2.17 * sin(TAU * u), 4.5 + 2.17 * cos(TAU * u)]),
      )
    }
    for (const p of [-1, 1]) {
      arm.box("sign" + p, "steel", [130, 24, p * 7], [2, 8, 2])
      arm.box("status" + p, "status", [130.5, 24, p * 7], [1, 5, 1])
    }
    arm.line(
      "portal",
      "shell",
      [
        [130, 23, -7],
        [130, 28, -6],
        [130, 30, -4],
        [130, 30, 5],
        [130, 28, 7],
        [130, 23, 7],
      ],
      1.28,
    )
    arm.box("board", "navy", [130, 29, 0.5], [3, 3, 9])
    arm.box("board-light", "lamp", [131.5, 29.5, 0.5], [1, 1, 7])
  }
  return g.node
}
