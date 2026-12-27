import { Detail, assembly } from "../works.ts"
import { foundation } from "./stations.ts"

const X = -399,
  Z = -445,
  Y = 172

// 悬空的雪檐把山上落下的积雪引向两侧，南面山墙整面开窗望向冰川。
const eave = (x: number) => Math.round(20 - Math.max(0, -3 - x) * 1.1 - Math.max(0, x + 3) * 0.745)

function envelope(g: Detail) {
  const house = new Detail()
  for (let x = -12; x < 12; x++) {
    const top = eave(x + 0.5)
    const hue = x === -12 || x === 11 ? "trim" : (x + 1) % 5 === 0 ? "wood" : "plank"
    const jamb = [-12, -8, -3, 2, 7, 11].includes(x)
    const y = x >= -2 && x < 2 ? 5 : 0
    house.rect("gable" + x, hue, x, 0, -8, x + 1, top, -7)
    house.rect("window" + x, jamb ? "trim" : "honey", x, y, 6, x + 1, top, 7)
    if (y === 0) house.rect("skirt" + x, "wood", x, 0, 6, x + 1, 1, 7)
  }
  for (const s of [-1, 1]) {
    const x = s === -1 ? -12 : 11,
      h = eave(x + 0.5)
    house.rect("side" + s, "wood", x, 0, -7, x + 1, h, 6)
    house.rect("stripe" + s, "trim", x, 5, -7, x + 1, 6, 6)
    for (let j = 0; j < 3; j++) {
      const z = j * 4 - 6
      house.rect("slit" + s + "-" + j, "honey", x, 2, z, x + 1, 5, z + 3)
      house.rect("shutter" + s + "-" + j, "claret", x, 0, z - 1, x + 1, 6, z)
    }
    const u = 10 * s
    house.rect("rear" + s, "honey", u - 2, 1, -8, u + 1, 5, -7)
    house.rect("ring" + s, "cream", u - 2, 5, -8, u + 1, 6, -7)
    house.rect("jamb" + s, "wood", s === -1 ? -3 : 2, 0, 7, s === -1 ? -2 : 3, 6, 8)
    house.box("sconce" + s, "cream", [s * 3.5, 4, 7.5], [1, 2, 1])
    house.box("shelter" + s, "trim", [s * 3.5, 5.5, 7.5], [1, 1, 1])
    house.tube(
      "truss" + s,
      "trim",
      [
        [s * 11.5, 0.5, 7.5],
        [s * 11.5, 6.6, 7.5],
        [-2.5, 18.8, 7.5],
      ],
      0.94,
    )
    house.tube(
      "shoe" + s,
      "gilt",
      [
        [s * 11.5, 0.5, 7.5],
        [s * 11.5, 2.5, 7.5],
      ],
      0.87,
    )
    house.tube("web" + s, "wood", [
      [s * 7.5, 1.2, 7.5],
      [s * 2.4, 7, 7.5],
    ])
    house.tube("stile" + s, "birch", [
      [s * 2.5, 7.5, 7.5],
      [-2.5, 15.5, 7.5],
    ])
    for (const z of [-6.5, 0.5, 5.5]) {
      const id = "rib" + s + "-" + z
      house.tube(
        id,
        "trim",
        [
          [s * 10.5, 0.4, z],
          [s * 10.5, 8, z],
          [-2.5, 19.4, z],
        ],
        1,
      )
      house.tube(id + "-brace", "wood", [
        [s * 10.5, 4.5, z],
        [s * 7.5, 8.5, z],
      ])
    }
  }
  house.box("sill", "trim", [0, 7.5, 7.5], [23, 1, 1])
  house.box("door", "trim", [0, 5.5, 7.5], [6, 1, 1])
  house.box("over", "cream", [0, 5.5, 8.5], [4, 1, 1])
  house.box("awning", "claret", [0, 6.5, 9], [9, 1, 4])
  house.box("flashing", "snow", [0, 7.5, 9], [9, 1, 3])
  house.box("sillRear", "trim", [0, 7.5, -7.5], [24, 1, 1])
  house.box("rearSky", "honey", [-3, 11, -7.5], [10, 6, 1])
  for (let i = -8; i <= 2; i += 5) house.box("mullion" + i, "trim", [i + 0.5, 11, -7.5], [1, 6, 1])
  house.box("keel", "trim", [-3, 19.5, -0.5], [3, 2, 20])
  for (let x = -15; x < 15; x++) {
    const h = eave(x + 0.5)
    const r = new Detail()
    r.rect("soffit", "wood", x, h - 1, -10, x + 1, h, 10)
    r.rect("felt", "claret", x, h, -10, x + 1, h + 1, 10)
    r.rect("edge", "stripe", x, h - 1, 9, x + 1, h + 1, 10)
    r.rect("lamp", "cream", x, h - 2, 8, x + 1, h - 1, 9)
    if (x >= 4 && x <= 10) {
      r.rect("solar", "carbon", x, h + 1, -6, x + 1, h + 2, 5)
      for (const z of [-5, 0]) r.rect("cell" + z, x === 7 ? "steel" : "solar", x, h + 1, z, x + 1, h + 2, z + 4)
      r.rect("drift", "snow", x, h + 1, -9, x + 1, h + 2, -6)
      r.rect("coat", "snow", x, h + 1, 5, x + 1, h + 2, 10)
    } else {
      r.rect("coat", "snow", x, h + 1, -10, x + 1, h + 2, 10)
      if (x >= -10 && x <= -4) r.rect("drift", "snow", x, h + 2, -9, x + 1, h + 3, -2 - (x % 3))
    }
    if (x % 4 === 1 || x % 5 === -3) r.rect("ice", "aqua", x, h - 3, 9, x + 1, h - 1, 10)
    house.add("roof" + x, r)
  }
  house.rect("ridge", "fire", -4, 21, -11, -2, 22, 11)
  house.rect("crest", "snow", -4, 22, -10, -2, 23, 10)
  g.add("house", house, undefined, "南向玻璃山墙与光伏屋顶")
}

function lounge(g: Detail) {
  const q = new Detail()
  // 炉子、短烟道和带挡雪板的帽盖。
  q.box("fender", "stone", [-8, 0.5, -3], [5, 1, 5])
  q.box("stove", "dark", [-8, 2.5, -3], [4, 3, 3])
  q.box("flame", "lightPipe", [-8, 2, -1.5], [2, 2, 1])
  q.box("mantel", "steel", [-8, 4.5, -3], [4, 1, 4])
  q.box("flue", "carbon", [-8, 13, -3], [2, 18, 2])
  q.box("band", "brass", [-8, 20.5, -3], [3, 1, 3])
  q.box("cap", "dark", [-8, 22.5, -3], [4, 1, 4])
  q.box("capSnow", "snow", [-8, 23.5, -3], [3, 1, 3])
  q.box("bench", "trim", [-7, 0.5, 4.5], [5, 1, 2])
  q.box("cushion", "brickWool", [-7, 1.5, 5.5], [5, 2, 1])
  for (const s of [-1, 1]) q.box("rest" + s, "wood", [-7 + s * 2.5, 1, 4.5], [1, 2, 3])
  // 测量台上缩微的冰舌，角落一株采样回来保温的杜鹃。
  q.rect("top", "birch", 1, 0, -2, 6, 1, 2)
  q.rect("map", "teal", 2, 0, -1, 5, 1, 2)
  q.rect("model", "aqua", 3, 1, -1, 5, 2, 2)
  q.rect("glacier", "cyan", 4, 0, 0, 5, 1, 1)
  q.rect("peak", "snow", 4, 2, -1, 5, 3, 0)
  q.box("console", "dark", [3, 1, -5.5], [5, 2, 2])
  q.box("data", "screen", [3, 2.5, -4.5], [4, 2, 1])
  q.box("meter", "cyan", [4.5, 2.5, -4.5], [1, 1, 1])
  q.box("keys", "steel", [3, 1.5, -4], [4, 1, 2])
  q.box("pot", "brass", [-9.5, 1, 3.5], [1, 2, 1])
  q.sphere("plant", "fern", [-9.5, 2.3, 3.5], [1.8, 1.25, 1.34])
  q.box("bloom", "rose", [-9.5, 3.5, 3.5], [2, 1, 2])
  for (const x of [-4, 3]) {
    q.tube("drop" + x, "wire", [
      [x + 0.5, 8.5, 3.5],
      [x + 0.5, eave(x + 0.5), 3.5],
    ])
    q.box("lantern" + x, "cream", [x + 0.5, 7.5, 3.5], [1, 2, 1])
    q.box("rim" + x, "gilt", [x + 0.5, 8.5, 3.5], [2, 1, 2])
  }
  // 观测员的夜班铺位，贴东墙走楼梯。
  q.rect("loft", "wood", -7, 6, -7, 8, 7, -1)
  q.rect("rail", "fence", -7, 7, -2, 7, 8, -1)
  q.rect("soffit", "wood", -6, 5, -7, 1, 6, -2)
  q.rect("rug", "brickWool", -5, 6, -7, 0, 7, -4)
  q.rect("binding", "gilt", -5, 6, -4, 0, 7, -3)
  q.rect("shelf", "trim", -6, 7, -7, -5, 10, -3)
  q.rect("records", "books", -6, 8, -7, -5, 10, -3)
  q.rect("capShelf", "wood", -6, 10, -7, -5, 11, -3)
  q.rect("bunks", "wood", 1, 7, -7, 6, 8, -4)
  for (const j of [1, 4]) {
    q.rect("quilt" + j, j === 1 ? "seaWool" : "brickWool", j, 7, -6, j + 2, 8, -4)
    q.rect("pillow" + j, "down", j, 7, -7, j + 2, 8, -6)
    q.rect("reading" + j, "cream", j, 9, -8, j + 1, 10, -7)
    q.rect("shade" + j, "gilt", j, 10, -8, j + 1, 11, -6)
  }
  q.box("cabinet", "wood", [3.5, 8, -6.5], [1, 2, 1])
  q.box("plantPot", "brass", [3.5, 9.5, -6.5], [1, 1, 1])
  q.box("plantLeaf", "leaf", [3.5, 10.5, -6.5], [1, 1, 1])
  for (let j = 0; j <= 6; j++) {
    const z = 3 - j
    q.rect("step" + j, "plank", 7, j - 1, z, 10, j + 1, z + 1)
    if (j !== 6) q.rect("rail" + j, "wire", 6, j + 1, z, 7, j + 2, z + 1)
    if (j !== 6) q.rect("shoe" + j, "wood", 6, j, z, 7, j + 1, z + 1)
  }
  q.rect("landing", "plank", 7, 6, -7, 10, 7, -3)
  g.add("lounge", q, undefined, "炉火、冰样与轮班卧铺")
}

function observatory(g: Detail) {
  const q = new Detail()
  // 测距镜朝东南，前端蓝色镜片。
  for (let j = 0; j < 3; j++) {
    const a = (j * 2 * Math.PI) / 3
    q.tube(
      "tripod" + j,
      "blueSteel",
      [
        [-10 + 2 * Math.cos(a), 0.5, 10.5 + 1.91 * Math.sin(a)],
        [-10, 3.5, 10.5],
      ],
      0.82,
    )
  }
  q.box("mount", "gilt", [-10, 3.5, 10.5], [2, 1, 2])
  q.tube(
    "scope",
    "chalk",
    [
      [-11, 5, 9],
      [-8.5, 4.5, 13],
    ],
    1.13,
  )
  q.tube(
    "rim",
    "dark",
    [
      [-8.5, 4.5, 13],
      [-8, 4.2, 13.5],
    ],
    1.42,
  )
  q.tube(
    "lens",
    "aqua",
    [
      [-8, 4, 14],
      [-7.7, 4, 14.6],
    ],
    0.91,
  )
  q.box("case", "trim", [4.5, 0.5, 9.5], [3, 1, 2])
  q.box("storage", "dark", [8.5, 1, 8], [3, 2, 2])
  q.box("kit", "stripe", [8.5, 2.5, 8], [2, 1, 2])
  q.box("buckle", "chalk", [8.5, 1.5, 8.5], [1, 1, 1])
  q.box("lid", "brass", [4.5, 1.5, 9.5], [3, 1, 2])
  // 避雷针上的风向袋与航空灯。
  q.box("mast", "blueSteel", [0.5, 23.5, -3.5], [1, 15, 1])
  q.box("boot", "brass", [0.5, 20.5, -3.5], [3, 2, 3])
  q.box("beacon", "red", [0.5, 31.5, -3.5], [1, 1, 1])
  q.tube("line", "wire", [
    [0.5, 29.5, -3.5],
    [2.5, 29.5, -3.5],
  ])
  q.box("cone", "stripe", [3, 29.5, -3.5], [2, 3, 3])
  q.box("white", "silk", [5, 29, -3.5], [2, 2, 2])
  q.box("tip", "stripe", [7, 28.5, -3.5], [2, 1, 1])
  q.box("tail", "silk", [8.5, 28.5, -3.5], [1, 1, 1])
  g.add("weather", q, undefined, "冰舌测距仪与风向袋")
}

function porch(g: Detail) {
  g.rect("base", "carbon", -13, -2, -8, 13, -1, 8)
  g.rect("floor", "plank", -13, -1, -8, 13, 0, 8)
  g.rect("balcony", "trim", -14, -2, 7, 12, -1, 13)
  g.rect("deck", "wood", -14, -1, 7, 12, 0, 13)
  g.rect("railSouth", "wire", -14, 0, 12, 12, 1, 13)
  g.rect("railWest", "wire", -14, 0, 7, -13, 1, 13)
  for (let j = -13; j < 12; j += 6) {
    g.box("pin" + j, "brass", [j + 0.5, 0.5, 12.5], [1, 1, 1])
    g.box("light" + j, "cream", [j + 0.5, 1.5, 12.5], [1, 1, 1])
  }
  for (const x of [-11, 0, 11]) {
    g.tube(
      "support" + x,
      "dark",
      [
        [x, -14, 6],
        [x, -2, 12],
      ],
      1.24,
    )
    g.tube(
      "stay" + x,
      "blueSteel",
      [
        [x, -7, 6],
        [x, -2, 12],
      ],
      0.92,
    )
    g.box("collar" + x, "brass", [x, -22.5, 6], [4, 1, 4])
    g.tube(
      "ankle" + x,
      "dark",
      [
        [x, -23, 6],
        [x, -16, 0.5],
      ],
      1.1,
    )
  }
  for (const s of [-1, 1]) {
    const end = s === 1 ? 11 : 0
    g.tube(
      "heel" + s,
      "dark",
      [
        [end - 11, -23, 6],
        [end, -15, 6],
      ],
      1.14,
    )
    g.tube(
      "sill" + s,
      "steel",
      [
        [end - 11, -16, 6],
        [end, -23, 6],
      ],
      0.87,
    )
    g.tube(
      "web" + s,
      "blueSteel",
      [
        [end - 11, -18, 6],
        [end, -5, 6],
      ],
      1.13,
    )
    g.tube(
      "truss" + s,
      "blueSteel",
      [
        [end, -18, 6],
        [end - 11, -5, 6],
      ],
      1.13,
    )
    g.tube(
      "brace" + s,
      "dark",
      [
        [11 * s, -17, 6],
        [11 * s, -4, -3],
      ],
      1.03,
    )
  }
}

function stairs(g: Detail) {
  const p = new Detail()
  p.rect("frame", "dark", 18, -13, 6, 23, -12, 13)
  p.rect("top", "plank", 18, -12, 6, 23, -11, 13)
  p.rect("outer", "wire", 22, -11, 7, 23, -10, 13)
  p.rect("lower", "wire", 18, -11, 12, 23, -10, 13)
  for (let j = 0; j < 11; j++) {
    const x = 7 + j,
      y = -j
    p.rect("sole" + j, "trim", x, y - 2, 7, x + 1, y, 13)
    p.rect("planks" + j, "plank", x, y - 1, 8, x + 1, y, 12)
    for (const z of [7, 12]) {
      const id = "post" + j + "-" + z
      p.box(id, "wire", [x + 0.5, y + 0.5, z + 0.5], [1, 1, 1])
      p.box(id + "-shoe", j % 5 === 0 ? "cream" : "brass", [x + 0.5, y - 0.5, z + 0.5], [1, 1, 1])
    }
  }
  for (const z of [7, 12]) {
    p.tube(
      "rail" + z,
      "dark",
      [
        [5, -1, z + 0.5],
        [18, -13, z + 0.5],
      ],
      1.12,
    )
    p.tube(
      "arch" + z,
      "blueSteel",
      [
        [6, -18, 6],
        [16, -11, z + 0.5],
      ],
      1,
    )
  }
  for (const x of [16, 22]) {
    p.tube(
      "knee" + x,
      "dark",
      [
        [16, -20, 4],
        [x, -13, 12],
      ],
      1.16,
    )
  }
  g.add("way", p, { translate: [5, 0, 0] }, "索道站通往观测舍的悬梯")
}

export function refuge() {
  const hut = new Detail(),
    upper = new Detail()
  foundation(hut, X, Z, Y, [-11, 0, 11], [-6, 0, 6], true)
  porch(upper)
  stairs(upper)
  envelope(upper)
  lounge(upper)
  observatory(upper)
  hut.add("deck", upper, { translate: [0, Y, 0] })
  return assembly("refuge", hut.list, { translate: [X, 0, Z] }, "冰川观测舍")
}
