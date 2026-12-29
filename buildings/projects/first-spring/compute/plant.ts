import type { Fills, Node, Point } from "astra-canvas"
import { Assembly, horizontal, type Plan } from "./kit.ts"
import { mod } from "./finishes.ts"

const tau = Math.PI * 2
function ring(x: number, z: number, r: number, n = 36): Plan[] {
  return Array.from({ length: n }, (_, i) => [x + Math.cos((i * tau) / n) * r, z + Math.sin((i * tau) / n) * r])
}

export const machinery: Fills = {
  supply: {
    name: "供热母管",
    preview: "hot",
    apply({ along, distance }) {
      const n = Math.floor(along) % 12
      if (n === 0) return "lead"
      if (n === 1) return "brass"
      if (n === 2 || n === 11) return "russet"
      return distance < 1.22 ? "hot" : "copper"
    },
  },
  return: {
    name: "低温回路",
    preview: "aegean",
    apply({ along }) {
      const i = Math.floor(along) % 9
      return i === 0 ? "ink" : i === 1 ? "silk" : i === 2 ? "teal" : "aegean"
    },
  },
  ribbed: {
    name: "换热片",
    preview: "lead",
    apply({ local: [x, y, z], params: { cx, cz, hot } }) {
      const ang = mod(Math.floor((Math.atan2(z - cz, x - cx) * 30) / tau), 30)
      if (ang % 5 === 0) return "ink"
      if (Math.floor(y) % 3 === 0) return hot ? "copper" : "aegean"
      return ang % 2 === 0 ? "lead" : "coal"
    },
  },
  turbine: {
    name: "后弯叶轮",
    preview: "column",
    apply({ local: [x, , z], params: { cx, cz, r } }) {
      const rho = Math.hypot(x - cx, z - cz) / r
      const t = Math.sin(Math.atan2(z - cz, x - cx) * 7 - rho * 5.5)
      return rho < 0.21
        ? "brass"
        : rho > 0.88
          ? "ink"
          : t > 0.6
            ? "silk"
            : t > 0.14
              ? "column"
              : t > -0.11
                ? "aegean"
                : "coal"
    },
  },
  reflector: {
    name: "拼接抛物面",
    preview: "milk",
    apply({ local: [x, , z] }) {
      const k = mod(Math.floor((Math.atan2(z, x) * 24) / tau), 24)
      if (Math.hypot(x, z) > 12.5) return k % 3 === 0 ? "brass" : "silk"
      return k % 4 === 0 ? "aegean" : k % 2 === 0 ? "silk" : "milk"
    },
  },
}

function exchanger(id: string, x: number, z: number, r: number, h: number, hot: boolean) {
  const a = new Assembly(id)
  const y = 20,
    roof = y + h,
    loop = (radius: number, v: number) => horizontal(ring(x, z, radius), v)
  const fluid = hot ? "copper" : "aegean"
  a.disk("foot", "lead", x, y, z, r + 1, 2)
  a.disk("condenser", "silk", x, y + 2, z, r * 0.9, 4, r)
  a.disk("gasket", "ink", x, y + 4, z, r + 0.37, 2)
  a.sleeve("plates", "ribbed", loop(r - 1, y + 6), loop(r - 1, roof - 2), { cx: x, cz: z, hot: Number(hot) })
  a.disk("rim", "brass", x, roof - 3, z, r + 0.62, 1)
  a.disk("cornice", "milk", x, roof - 2, z, r + 0.53, 2, r)
  a.disk("hub", "turbine", x, roof, z, r, 1, undefined, { cx: x, cz: z, r })
  a.disk("shaft", "brass", x, roof + 1, z, r * 0.23, 1)
  a.disk("bearing", "ink", x, roof + 2, z, r * 0.14, 1)
  a.sleeve("cage", "rail", loop(r, roof + 0.2), loop(r, roof + 2))
  const midline = hot ? y + 18 : y + 12
  for (const [tag, level] of [
    ["base", y + 6],
    ["middle", midline],
    ["crown", roof - 5],
  ] as const) {
    a.sleeve(tag, "ink", loop(r + 0.19, level - 0.5), loop(r + 0.19, level + 1.6))
    a.sleeve(tag + "-edge", "gilt", loop(r + 0.4, level + 0.1), loop(r + 0.4, level + 0.89))
  }
  for (let i = 0; i < 10; i++) {
    const bearing = ((i + 0.25) * tau) / 10
    const pt = (rad: number, level: number, delta = 0): Point => [
      x + Math.cos(bearing + delta) * rad,
      level,
      z + Math.sin(bearing + delta) * rad,
    ]
    if (i % 2 === 0) {
      a.line(
        "valve-" + i,
        fluid,
        [pt(r - 0.8, y + 4), pt(r + 1.5, y + 5), pt(r + 1.8, y + 9), pt(r + 1.8, roof - 6), pt(r - 0.27, roof - 4)],
        0.97,
      )
      a.line("tie-" + i, "silk", [pt(r + 1.8, midline - 1.2), pt(r + 1.8, midline + 1.2)], 1.16)
    } else {
      a.line(
        "brace-" + i,
        "milk",
        [pt(r, y + 1), pt(r + 1, y + 8), pt(r + 0.54, roof - 6, 0.13), pt(r, roof - 2, 0.13)],
        0.88,
      )
    }
  }
  for (let i = 0; i < 2; i++) {
    const path: Point[] = []
    for (let j = 0; j <= 64; j++) {
      const theta = i * Math.PI + (j * tau) / 32
      path.push([x + Math.cos(theta) * r, y + 7 + 0.5 + ((h - 13) * j) / 64, z + Math.sin(theta) * r])
    }
    a.line("coil-" + i, hot ? "copper" : "teal", path)
  }
  return a.group(hot ? "余热回收塔" : "低温冷凝塔")
}

function bridge() {
  const a = new Assembly("station")
  a.box("port", "air", 89, 20, -5, 97, 26, 6)
  a.box("door", "air", 54, 20, -5, 64, 29, 2)
  a.box("foot", "lead", 93, 17, -5, 106, 19, 6)
  a.box("pavers", "silk", 93, 19, -5, 106, 20, 6)
  a.box("trim", "milk", 93, 18, -5, 106, 19, -4)
  a.box("parapet", "rail", 93, 20, -5, 106, 21, -4)
  a.box("lamp", "gilt", 93, 19, -4, 106, 20, -3)
  for (const s of [-1, 1]) {
    const z0 = s * 3
    a.line(
      "pier-" + s,
      "milk",
      [
        [97, 10, z0],
        [97, 14, z0],
        [102, 18, z0],
      ],
      1.61,
    )
    a.line("foot-" + s, "brass", [
      [97, 10, z0 + s],
      [97, 13, z0 + s],
      [102, 17, z0 + s],
    ])
  }
  a.box("lintel", "ink", 57, 28, -6, 61, 30, 3)
  a.box("stripe", "teal", 59, 27, -5, 61, 28, 2)
  for (const z of [-6, 2]) a.box("jamb-" + z, "brass", 57, 20, z, 61, 28, z + 1)
  // Identification frame where the supply line reaches the campus.
  for (const x of [88, 94]) {
    const frame: Point[] = [
      [x, 20, -6],
      [x, 27, -6],
      [x, 30, -3],
      [x, 30, 4],
      [x, 27, 7],
      [x, 20, 7],
    ]
    a.line("gate-" + x, "milk", frame, 1.12)
    a.line(
      "gold-" + x,
      "brass",
      frame.map(([u, v, w]) => [u + 1.12, v, w]),
    )
    a.box("edge-" + x, "gilt", x - 1, 29, -3, x + 1, 30, 4)
  }
  a.box("crest", "clear", 89, 30, -3, 94, 31, 5)
  a.box("console", "ocean", 83, 20, 0, 86, 23, 2)
  a.box("display", "pulse", 83, 22, 0, 86, 23, 1)
  for (const x of [72, 81, 89, 98]) a.box("support-" + x, "ink", x, 20, 2, x + 1, 22, 6)
  a.line(
    "incoming",
    "supply",
    [
      [104.4, 22.5, 4.5],
      [69.5, 22.5, 4.5],
      [65.5, 26.5, 4.5],
      [65.5, 32.5, 4.5],
      [65.5, 32.5, -76.5],
    ],
    1.53,
  )
  a.line(
    "return",
    "return",
    [
      [58, 26.5, -11.5],
      [89.5, 26.5, -11.5],
      [92.5, 23.5, -14.5],
      [92.5, 23.5, -64.5],
    ],
    1.34,
  )
  for (const z of [-23.5, -53.5, -76.5]) {
    a.line(
      "branch-" + z,
      "supply",
      [
        [65.5, 32.5, z],
        [78, 32.5, z],
      ],
      1.42,
    )
    a.line(
      "out-" + z,
      "return",
      [
        [80.5, 23.5, z],
        [92.5, 23.5, z],
      ],
      1.24,
    )
    a.line(
      "tap-" + z,
      "supply",
      [
        [65.5, 32.5, z],
        [62.5, 32.5, z],
        [60.5, 29.5, z],
        [51.5, 29.5, z],
      ],
      1.14,
    )
  }
  for (const z of [-10, -35, -64, -76]) {
    a.box("pillar-" + z, "lead", 65, 20, z, 67, 32, z + 1)
    a.box("shoe-" + z, "brass", 64, 20, z - 1, 68, 22, z + 2)
    a.box("cap-" + z, "silk", 64, 30, z - 1, 68, 32, z + 2)
  }
  return a.group("暖流桥东侧接驳与分流阀")
}

function manifold() {
  const a = new Assembly("compressors")
  a.box("base", "lead", 70, 20, -83, 89, 22, -65)
  a.box("compressor", "rack", 71, 22, -82, 88, 31, -66, { orientation: 1 })
  a.box("front", "ribbed", 71, 22, -67, 88, 31, -66, { cx: 80, cz: -72, hot: 0 })
  a.box("deck", "milk", 70, 31, -83, 89, 33, -65)
  for (const x of [75, 84]) {
    a.disk("housing-" + x, "ink", x, 33, -74, 4.37, 2)
    a.disk("fan-" + x, "turbine", x, 35, -74, 4.02, 1, undefined, { cx: x, cz: -74, r: 4 })
  }
  for (const z of [-81, -76, -71, -67]) {
    a.line(
      "pipe-" + z,
      "copper",
      [
        [71, 22, z],
        [69, 24, z],
        [69, 29, z],
        [72, 32, z],
      ],
      1.02,
    )
  }
  return a.group("压缩机与双轴风机")
}

function receiver() {
  const x = -73,
    z = -66,
    y = 49
  const a = new Assembly("uplink")
  a.disk("base", "ink", x, y, z, 13, 2)
  a.disk("plinth", "silk", x, y + 2, z, 12.6, 4, 10)
  a.disk("rotor", "brass", x, y + 6, z, 10, 1)
  a.disk("drive", "lead", x, y + 7, z, 8, 4, 6)
  a.disk("coupler", "ink", x, y + 11, z, 4, 5, 3)
  for (let i = 0; i < 8; i++) {
    const theta = (i * tau) / 8
    const p = (r: number, h: number): Point => [x + r * Math.cos(theta), y + h, z + r * Math.sin(theta)]
    a.line("motor-" + i, "ocean", [p(12.5, 2), p(8.3, 8), p(3, 13)], 1.31)
    a.line("bus-" + i, "teal", [p(13, 2), p(9, 8), p(4, 13)])
  }
  const dish = new Assembly("reflector")
  const bowl = (r: number, offset = 0) => horizontal(ring(0, 0, r, 48), (r * r) / 39 + offset)
  for (let i = 1; i <= 7; i++) dish.sleeve("panel-" + i, "reflector", bowl(i * 2 - 1.98), bowl(i * 2))
  dish.sleeve("rim", "brass", bowl(14, -0.6), bowl(14, 0.55))
  dish.sleeve("back", "ocean", bowl(14, -0.68), bowl(4, -0.95))
  dish.disk("hub", "lead", 0, -2, 0, 3, 4, 2)
  for (let t = 0; t < 3; t++) {
    const ang = ((t + 0.5) * tau) / 3
    dish.line("truss-" + t, "ink", [
      [12.5 * Math.cos(ang), 4, 12.5 * Math.sin(ang)],
      [0, 11, 0],
    ])
  }
  dish.disk("focus", "brass", 0, 10, 0, 1.8, 3, 1.2)
  dish.disk("lens", "pulse", 0, 13, 0, 1, 1)
  a.nodes.push({ ...dish.group("东南向窄束天线"), transform: { rotate: [45, 45, 0], translate: [x, 67, z] } })
  return a.group("东南上行链路")
}

export function plant(): Node[] {
  return [
    exchanger("hot", 79.5, -23.5, 10.5, 29, true),
    exchanger("cold", 80.5, -53.5, 9, 22, false),
    manifold(),
    bridge(),
    receiver(),
  ]
}
