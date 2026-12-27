import { defineBuilding, type Leaf, type Node, type Point } from "astra-canvas"
import {
  circle,
  disk,
  grouped,
  helix,
  lathe,
  move,
  path,
  plate,
  shell,
  skin,
  tau,
  trace,
  yAxis,
  zAxis,
  type Frame,
  type UV,
} from "../../engine/machine.ts"

const origin: Point = [100.5, 150.5, 472.5]
const turn = Math.PI / 180
const cube = (id: string, fill: string, p: Point, size: Point = [1, 1, 1]): Leaf => ({
  id,
  kind: "box",
  fill,
  center: p,
  size,
})

function arc(f: Frame, radius: number, height: number, start: number, end: number, steps = 28): Point[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = (start + (i * (end - start)) / steps) * turn
    return f(radius * Math.cos(a), radius * Math.sin(a), height)
  })
}

// 掏去朝展厅的一扇扇面。不同金属层在同一切面收边，两个切口露出铜色的斜纹。
function barrel(): Node[] {
  const rim = (r: number, h: number) => arc(yAxis, r, h, 153, 387)
  const parts: Node[] = [
    skin("inner", "bore", [rim(12.1, -3), rim(12.1, 16)], false),
    skin("jacket", "teal", [rim(14.3, -4), rim(14.3, 16)], false),
    skin("deck", "ivory", [rim(12.1, 16), rim(15, 16)], false),
    skin("lip", "brass", [rim(12.1, -3), rim(14.3, -4)], false),
    path("rim", "copper", rim(14.6, 15)),
  ]
  for (let j = 0; j < 6; j++) {
    const h = -3 + j * 3
    const r = j === 0 || j === 5 ? 17.9 : 17.1
    parts.push(
      skin("fin-" + j, j % 2 ? "verdigris" : "teal", [rim(14, h), rim(r, h)], false),
      path("edge-" + j, j === 5 ? "brass" : "verdigris", rim(r, h)),
    )
  }
  for (const s of [-1, 1]) {
    const bearing = (r: number, h: number): Point => [s * r * Math.cos(27 * turn), h, r * Math.sin(27 * turn)]
    parts.push(
      skin(
        "cut-" + s,
        "copper",
        [
          [bearing(12, -3), bearing(12, 16)],
          [bearing(15, -4), bearing(15, 16)],
        ],
        false,
      ),
      path("hem-" + s, "ivory", [bearing(11.95, -3), bearing(11.95, 16)]),
      path(
        "brace-" + s,
        "gunmetal",
        [
          [s * 12, -4, -4],
          [s * 9, -16, -6],
          [s * 5, -21, -7],
        ],
        1.9,
      ),
      path("brace-rim-" + s, "brass", [
        [s * 13, -4, -3],
        [s * 10, -17, -5],
        [s * 4, -21, -6],
      ]),
    )
    for (let i = 0; i < 5; i++)
      parts.push(path("cut-mark-" + s + "-" + i, "brass", [bearing(12, i * 4 - 2), bearing(15, i * 4)]))
  }
  return parts
}

function cylinder(): Node[] {
  const p: Node[] = [
    lathe(
      "skirt",
      "aluminium",
      yAxis,
      [
        [9, -4],
        [10, -3],
        [10, 4.2],
      ],
      32,
    ),
    lathe(
      "crown",
      "ivory",
      yAxis,
      [
        [10.3, 4],
        [10.3, 5],
        [9.1, 5.8],
        [7.9, 5.8],
      ],
      32,
    ),
    disk("dome", "steel", yAxis, 8.5, 5),
    trace("relief", "brass", yAxis, circle(6.2, 0, 0, 24), 5.1),
    trace("compression", "graphite", yAxis, circle(10.2, 0, 0, 32), 3),
    trace("oil", "iron", yAxis, circle(10.2, 0, 0, 32), 1),
    lathe(
      "boss",
      "bronze",
      move(zAxis, 0, -1),
      [
        [2.2, -10.1],
        [2.2, 10.8],
        [1, 10.8],
      ],
      16,
    ),
    disk("pin-shadow", "graphite", move(zAxis, 0, -1), 1.5, 11),
    path(
      "web",
      "steel",
      [
        [0, -2, 6],
        [-5, -13, 6],
      ],
      2.55,
    ),
    path(
      "flange",
      "ivory",
      [
        [1, -3, 8],
        [-3.7, -13, 8],
      ],
      0.9,
    ),
    path(
      "flange-b",
      "copper",
      [
        [-2, -3, 7],
        [-6.5, -12, 7],
      ],
      0.85,
    ),
    path("shank", "iron", [
      [-0.5, -3, 8],
      [-5, -13, 8],
    ]),
    ...shell(
      "journal",
      "ivory",
      "steel",
      move(zAxis, -5, -13),
      circle(3.9, 0, 0, 20),
      2,
      9,
      [circle(1.8, 0, 0, 14)],
      "graphite",
    ),
    disk("axis", "brass", move(zAxis, -5, -13), 1.4, 9),
  ]
  for (const q of [-1, 1]) {
    const x = q * 14.5
    p.push(
      path("stroke-" + q, "pulse", [
        [x, 12, 10.5],
        [x, -2, 10.5],
      ]),
      path("pointer-" + q, "pulse", [
        [x - 2, 1, 10.5],
        [x, -3, 10.5],
        [x + 2, 1, 10.5],
      ]),
      cube("led-" + q, "lamp", [x, 11.5, 10.5]),
    )
  }
  return p
}

function gear(id: string, x: number, y: number, z: number, radius: number, n: number, phase: number): Node {
  const f = move(zAxis, x, y, z)
  const rim: UV[] = []
  for (let i = 0; i < n; i++) {
    for (const [d, inset] of [
      [-0.36, 2.35],
      [-0.2, 0],
      [0.2, 0],
      [0.36, 2.35],
    ]) {
      const a = phase + ((i + d) * tau) / n,
        r = radius - inset
      rim.push([r * Math.cos(a), r * Math.sin(a)])
    }
  }
  const holes = circle(0.51 * radius, 0, 0, 4, Math.PI / 4).map(([u, v]) => circle(0.173 * radius, u, v, 12))
  const parts: Node[] = [
    ...shell("wheel", "copper", "bronze", f, rim, -2, 1, holes, "graphite"),
    trace("turn", "brass", f, circle(radius - 2.65), 1.1),
    lathe(
      "hub",
      "ivory",
      f,
      [
        [2.6, 1],
        [2.6, 2],
        [1.4, 2],
      ],
      12,
    ),
    disk("key", "iron", f, 1.3, 2, 10),
  ]
  holes.forEach((hole, i) => parts.push(plate("port-" + i, "graphite", f, 0.2, hole)))
  return { id, kind: "group", name: "啮合齿轮", children: parts }
}

function crank(): Node[] {
  const f = move(zAxis, 0, -17)
  const cheek: UV[] = [
    [-9, 5],
    [-7, 8],
    [-3, 8],
    [1, 4],
    [6, 2],
    [9, -2],
    [8, -6],
    [4, -9],
    [0, -9],
    [-4, -6],
    [-5, -1],
  ]
  return [
    ...shell("weight", "gunmetal", "iron", f, cheek, -2, 3, [circle(1.9, 3.5, -5, 14)], "graphite"),
    trace("edge", "brass", f, cheek, 3),
    lathe(
      "shaft",
      "steel",
      f,
      [
        [2.7, -22],
        [2.7, 6],
      ],
      14,
    ),
    lathe(
      "flywheel",
      "gunmetal",
      f,
      [
        [9, -14],
        [10, -13],
        [10, -10],
        [9, -9],
        [7, -9],
      ],
      28,
    ),
    trace("flywheel-edge", "verdigris", f, circle(9, 0, 0, 28), -9),
    disk("axle", "iron", f, 2.7, 6, 14),
    trace("collar", "ivory", f, circle(2.6, 0, 0, 14), 6.3),
    disk("lock", "brass", f, 1.2, 6.5, 6),
    gear("drive", 0, -17, -6, 7.8, 9, 0),
    gear("idler", 16, -16.8, -6, 10.7, 12, tau / 24),
    path("orbit", "pulse", arc(f, 10.7, 13.5, 132, 282)),
    path("lead", "lamp", arc(f, 10.7, 13.5, 132, 155, 4)),
    path("arrow", "pulse", [
      [1, -24, 13.5],
      [3, -27, 13.5],
      [-1, -27, 13.5],
    ]),
    path(
      "key-light",
      "brass",
      [
        [16, -17, -3],
        [16, -17, -13],
      ],
      1.45,
    ),
  ]
}

// 两道弯管从燃烧室转向观众，管口有真正的内壁与空腔。
function passage(s: number): Node[] {
  const f = move(zAxis, 22 * s, 20, 0)
  const bend = (r: number, a: number) =>
    circle(r, 0, 0, 16).map(
      ([u, v]): Point => [s * (14 + (8 + u) * Math.sin(a)), 20 + v, 2 - (8 + u) * Math.cos(a)],
    )
  const elbow = (r: number) => Array.from({ length: 9 }, (_, i) => bend(r, (i * Math.PI) / 16))
  return [
    skin("elbow", s < 0 ? "verdigris" : "copper", elbow(4.2)),
    skin("air", "graphite", elbow(2.75)),
    lathe(
      "intake",
      s < 0 ? "teal" : "bronze",
      f,
      [
        [4.2, 2],
        [4.2, 8],
        [5.2, 9],
      ],
      20,
    ),
    lathe(
      "bore",
      "graphite",
      f,
      [
        [2.75, 2],
        [2.75, 9],
      ],
      20,
    ),
    lathe(
      "lip",
      "ivory",
      f,
      [
        [5.2, 9],
        [5.2, 10],
        [3, 10],
      ],
      20,
    ),
    trace("rim", s < 0 ? "pulse" : "brass", f, circle(4.7, 0, 0, 18), 10.1),
    trace("notch", "iron", f, circle(4.4, 0, 0, 18), 7),
    disk("glow", s < 0 ? "lamp" : "flame", f, 2.6, 2, 14),
  ]
}

function valves(): Node[] {
  const parts: Node[] = [
    ...shell(
      "head",
      "verdigris",
      "teal",
      yAxis,
      [
        [-15, 6],
        [-16, 0],
        [-15, -10],
        [-9, -14],
        [9, -14],
        [15, -10],
        [16, 0],
        [15, 6],
      ],
      17,
      19,
      [circle(3, -8, 1, 16), circle(3, 8, 1, 16), circle(2.2, 0, 2, 14)],
      "iron",
    ),
    path("deck", "brass", [
      [-15, 17, 6],
      [15, 17, 6],
    ]),
    path("belt", "bronze", [
      [-13, 31, -21],
      [-3, -18, -21],
      [0, -20, -21],
      [3, -18, -21],
      [13, 31, -21],
      [9, 35, -21],
      [-9, 35, -21],
      [-13, 31, -21],
    ]),
    lathe(
      "pinion",
      "brass",
      move(zAxis, 0, -17),
      [
        [3, -22],
        [3, -20],
      ],
      14,
    ),
    lathe(
      "ceramic",
      "ivory",
      move(yAxis, 0, 3),
      [
        [1.2, 15],
        [2, 19],
        [2, 26],
        [1.1, 27],
      ],
      12,
    ),
    lathe(
      "cap",
      "copper",
      move(yAxis, 0, 3),
      [
        [1.1, 26],
        [1.1, 29],
      ],
      12,
    ),
    path(
      "electrode",
      "brass",
      [
        [0, 19, 3],
        [0, 14, 3],
      ],
      1,
    ),
    path(
      "lead",
      "teal",
      [
        [0, 28, 3],
        [0, 30, 0],
        [0, 30, -12],
        [0, 28, -15],
      ],
      0.95,
    ),
    lathe(
      "plug",
      "copper",
      move(yAxis, 0, -8),
      [
        [3.8, 19],
        [3.8, 20.8],
        [2, 20.8],
      ],
      12,
    ),
    disk("inset", "graphite", move(yAxis, 0, -8), 2, 20.7, 6),
    path("burnish", "ivory", [
      [-11, 19.7, -10],
      [-6, 19.7, -12],
      [6, 19.7, -12],
      [11, 19.7, -10],
    ]),
  ]
  for (const y of [21, 23, 25]) parts.push(trace("insulator-" + y, "steel", yAxis, circle(2.2, 0, 3, 14), y))
  for (const s of [-1, 1]) {
    const x = s * 8,
      f = move(yAxis, x, 1)
    const cam = move(zAxis, x, 31)
    const loop: UV[] = circle(1, 0, 0, 22).map(([u, v]) => {
      const lift = Math.max(0, -v * 0.88 + s * u * 0.48)
      return [u * (3.6 + 1.9 * lift ** 5), v * (3.6 + 1.9 * lift ** 5)]
    })
    for (const j of [-1, 1]) {
      const f = move(yAxis, s * 12.5, j * 5.5 - 2)
      parts.push(
        lathe(
          "stud-" + s + "-" + j,
          "steel",
          f,
          [
            [1.8, 19],
            [1.8, 21],
            [0.8, 21],
          ],
          6,
        ),
        disk("stud-lock-" + s + "-" + j, "iron", f, 0.9, 21, 6),
      )
    }
    parts.push(
      lathe(
        "bearing-" + s,
        "gunmetal",
        cam,
        [
          [3.3, -14],
          [3.3, -12],
          [2.9, -11],
        ],
        14,
      ),
      trace("collar-" + s, "ivory", cam, circle(2.7, 0, 0, 14), -9),
      trace("timing-mark-" + s, "brass", cam, circle(2.3, 0, 0, 14), -16),
      cube("oil-" + s, "lamp", cam(0, 3.1, -12.5)),
      { id: "duct-" + s, kind: "group", name: s < 0 ? "进气道" : "排气道", children: passage(s) },
      ...shell("cam-" + s, "steel", "gunmetal", cam, loop, -1, 4),
      trace("cam-lip-" + s, "ivory", cam, loop, 4.1),
      lathe(
        "guide-" + s,
        "copper",
        cam,
        [
          [2, -22],
          [2, -13],
          [3, -13],
          [3, -9],
          [2, -9],
          [2, 5],
        ],
        16,
      ),
      disk("cam-boss-" + s, "bronze", cam, 2.3, 5, 12),
      disk("cam-lock-" + s, "brass", cam, 1.2, 5.5, 6),
      lathe(
        "timing-" + s,
        "teal",
        cam,
        [
          [5, -22],
          [5, -20],
          [2, -20],
        ],
        18,
      ),
      trace("timing-light-" + s, "brass", cam, circle(4.6, 0, 0, 18), -19.9),
      path("stem-" + s, "steel", [f(0, 0, 13), f(0, 0, 28)], 1.2),
      helix("spring-" + s, "ivory", f, 3.3, 20, 27, 2.65),
      lathe(
        "cap-" + s,
        "brass",
        f,
        [
          [2.9, 26.5],
          [3.8, 27.4],
          [3.8, 28],
          [1, 28],
        ],
        16,
      ),
      lathe(
        "seat-" + s,
        "copper",
        f,
        [
          [1, 16],
          [4.2, 14.5],
          [4.2, 13.5],
        ],
        18,
      ),
      disk("poppet-" + s, "steel", f, 4.2, 13.5, 18),
      path(
        "post-" + s,
        "teal",
        [
          [s * 13, 19, -8],
          [s * 13, 30, -8],
          [s * 8, 31, -8],
        ],
        1.6,
      ),
    )
  }
  return parts
}

function ignition(): Node[] {
  const parts: Node[] = [
    path("arc", "lamp", [
      [0, 15, 3],
      [-1, 13, 3],
      [1, 12, 3],
      [0, 11, 3],
    ]),
    { id: "spark", kind: "point", center: [0, 10, 3], fill: "flame", radius: 2.1 },
    cube("spark-core", "sun", [0, 10, 4.8]),
    path("core", "sun", [
      [0, 8, 5],
      [0, 12, 5],
    ]),
    {
      kind: "line",
      id: "inlet",
      fill: "pulse",
      points: [
        [-26, 12, 18],
        [-24, 15, 16],
        [-22, 18, 13],
        [-22, 20, 10],
      ],
      radius: 0.9,
      smooth: true,
    },
    {
      kind: "line",
      id: "spray",
      fill: "brass",
      points: [
        [22, 20, 10],
        [23, 23, 14],
        [25, 25, 16],
        [26, 28, 18],
      ],
      radius: 0.86,
      smooth: true,
    },
    path("spray-b", "flame", [
      [21, 21, 13],
      [22, 23, 15],
      [22, 25, 16],
    ]),
    cube("hot", "sun", [26, 30, 20]),
    cube("cinder", "flame", [22, 27, 19]),
    cube("cold", "lamp", [-26, 11, 19]),
    cube("droplet", "lamp", [-23, 13, 20]),
    path("wave", "pulse", arc(yAxis, 8.5, 7.2, -27, 297)),
  ]
  for (const s of [-1, 1]) {
    parts.push(
      path("fork-" + s, "sun", [
        [s, 10, 4],
        [s * 3, 11, 5],
        [s * 6, 9, 5],
      ]),
      path("front-" + s, "brass", [
        [s * 2, 9, 5],
        [s * 3, 8, 6],
        [s * 5, 8, 6],
      ]),
      path("gas-" + s, "pulse", [
        [s * 7, 13, 1],
        [s * 5, 11, 0],
        [s, 10, 1],
      ]),
      cube("rim-light-" + s, "lamp", [s * 20.5, 7, 0]),
      path("halo-" + s, "verdigris", arc(yAxis, 20.5, 7.3, s < 0 ? 110 : -70, s < 0 ? 245 : 65)),
    )
  }
  return parts
}

export default defineBuilding({
  name: "一缸火种",
  namespace: "axiom-cycle",
  environment: "ink",
  palette: {
    graphite: { name: "石墨", color: "#101519" },
    iron: { name: "铁心", color: "#37424a" },
    gunmetal: { name: "发蓝钢", color: "#59666a", pattern: "metal" },
    steel: { name: "磨光钢", color: "#b5c4c7", pattern: "metal" },
    ivory: { name: "象牙白", color: "#fff2dc", pattern: "metal" },
    bronze: { name: "古铜", color: "#8f4c39" },
    copper: { name: "红铜", color: "#d97b4b", pattern: "metal" },
    brass: { name: "黄铜", color: "#ffbd69", pattern: "metal" },
    teal: { name: "深铜绿", color: "#16534f" },
    verdigris: { name: "铜锈", color: "#429e88" },
    pulse: { name: "气流", color: "#25f7c1", glow: 0.65 },
    lamp: { name: "弧光", color: "#8bffed", glow: 0.85 },
    flame: { name: "焰心", color: "#ff8643", glow: 0.95 },
    sun: { name: "电火花", color: "#fff0ae", glow: 1 },
  },
  fills: {
    bore: {
      name: "湿缸套",
      preview: "iron",
      apply({ local: [x] }) {
        return Math.abs(x) < 4 ? "gunmetal" : Math.abs(x) > 8 ? "teal" : "iron"
      },
    },
    aluminium: {
      name: "铝活塞裙",
      preview: "steel",
      apply({ local: [x] }) {
        if (Math.abs(x) > 8.5) return "iron"
        if (Math.abs(x + 4) < 2) return "ivory"
        if (x > 2 && x < 6) return "gunmetal"
        return "steel"
      },
    },
  },
  build() {
    const parts: Node[] = [
      { id: "barrel", name: "散热片与剖切缸套", kind: "group", children: barrel() },
      { id: "drive", name: "曲柄与输出齿轮", kind: "group", children: crank() },
      { id: "stroke", name: "活塞与连杆", kind: "group", children: cylinder() },
      { id: "head", name: "配气机构", kind: "group", children: valves() },
      { id: "combustion", name: "点火与压力波", kind: "group", children: ignition() },
    ]
    return [{ id: "mechanism", kind: "group", transform: { translate: origin }, children: grouped(parts) }]
  },
  cameras: [
    {
      id: "cycle",
      name: "做功冲程",
      eye: [132, 174, 560],
      target: [100, 154, 472],
      ortho: 81,
      fov: 44,
      rect: [0, 0, 1, 1],
    },
    {
      id: "front",
      name: "剖视",
      eye: [100, 154, 572],
      target: [100, 154, 472],
      ortho: 72,
      fov: 44,
      rect: [0, 0, 1, 1],
    },
    {
      id: "cam",
      name: "双顶置凸轮",
      eye: [82, 233, 498],
      target: [100, 154, 472],
      ortho: 85,
      fov: 44,
      rect: [0, 0, 1, 1],
    },
  ],
})
