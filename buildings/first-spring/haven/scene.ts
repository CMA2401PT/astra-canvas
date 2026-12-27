import { defineBuilding } from "astra-canvas"
import { assembly, Detail, range } from "../works.ts"
import { dist, hash } from "../survey.ts"
import cherry from "../wilds/orchard/scene.ts"

function lodge() {
  const l = new Detail()
  l.rect("floor", "dark", -22, 7, -17, 18, 9, 15)
  l.rect("tatami", "plank", -20, 9, -16, 19, 10, 16)
  for (let n = 0; n < 8; n++) l.rect("joist" + n, "wood", -20 + n * 5, 9, -15, -19 + n * 5, 10, 15)
  for (const [i, [x, r, z, len, h]] of [
    [-5, 10, -17, 25, 20],
    [9, 6, -13, 19, 12],
    [-17, 5, -10, 14, 9],
  ].entries()) {
    const b = new Detail()
    // 陡坡折板。翼尖逐檩抬起，在三角窗上形成出挑的屋檐。
    for (let u = -r - 1; u <= r + 1; u++) {
      const top = Math.max(13, Math.round(12 + h * (1 - Math.abs(u) / (r + 1))))
      const bottom = Math.max(12, top - 2)
      b.rect("roof" + u, "teal", u, bottom, -2, u + 1, top + 1, len + 4)
      b.rect("edge" + u, "brass", u, bottom, len + 3, u + 1, top + 1, len + 4)
      b.rect("rib" + u, "wood", u, bottom, len + 1, u + 1, top, len + 2)
      b.rect("inside" + u, "birch", u, bottom - 1, -1, u + 1, bottom, len + 2)
      for (const side of [0, len]) {
        const id = u + "-end" + side
        b.rect(
          "pane" + id,
          u % 4 === 0 ? "wood" : side === len ? "amberLight" : "screen",
          u,
          10,
          side,
          u + 1,
          bottom,
          side + 1,
        )
        b.rect("wainscot" + id, "trim", u, 10, side, u + 1, 11, side + 1)
        if (bottom > 17) b.rect("transom" + id, "wood", u, 16, side, u + 1, 17, side + 1)
      }
      if (Math.abs(u) > r - 3 && hash(u, i, 18) < 0.8)
        b.rect("gutter" + u, "leaf", u, top + 1, 1, u + 1, top + 2, len)
    }
    for (const side of [-1, 1]) {
      const a = side * r
      b.rect("sill" + side, "trim", a, 10, 0, a + 1, 12, len)
      b.rect("light" + side, "cream", a, 12, 0, a + 1, 13, len)
      b.rect("edge" + side + "-wall", "teal", a, 13, 0, a + 1, 14, len)
      for (let j = 3; j < len; j += 6) {
        b.tube(
          "beam" + side + "-" + j,
          "trim",
          [
            [a, 12, j],
            [0.5, h + 12, j],
          ],
          0.83,
        )
        b.tube(
          "rivet" + side + "-" + j,
          "gilt",
          [
            [a, 13, j],
            [0.5, h + 13, j],
          ],
          0.7,
        )
      }
    }
    b.rect("liner", "brass", 0, h + 12, -3, 1, h + 14, len + 5)
    b.rect("door", "air", -1, 10, len, 2, 14, len + 1)
    b.rect("frame", "birch", -2, 14, len, 3, 15, len + 2)
    b.rect("mat", "teal", -1, 9, len, 2, 10, len + 3)
    b.rect("step", "dark", -2, 9, len + 3, 3, 10, len + 4)
    b.tube("cord", "brass", [
      [0.5, h + 12, len + 3.5],
      [0.5, 16, len + 3.5],
    ])
    for (const s of [-1, 1]) {
      b.rect("post" + s, "wood", s * 2, 10, len + 1, s * 2 + 1, 14, len + 2)
      b.box("lamp" + s, "cream", [s * 2 + 0.5, 14.5, len + 2.5], [1, 1, 1])
    }
    l.add("roof" + i, b, { translate: [x, 0, z] })
  }
  l.rect("counter", "wood", -7, 10, 1, -3, 11, 2)
  l.rect("copper", "amber", -7, 11, 1, -3, 12, 2)
  for (let i = -7; i <= -4; i += 2) l.box("stool" + i, "trim", [i + 0.5, 10.5, 3.5], [1, 1, 1])
  l.box("carpet", "rug", [-4.5, 9.5, -4], [7, 1, 7])
  l.box("daybed", "stripe", [-0.5, 10.5, -4], [2, 1, 6])
  l.box("headrest", "silk", [-0.5, 11.5, -6.5], [2, 1, 1])
  l.rect("books", "trim", -9, 10, -14, -1, 14, -13)
  for (let i = 0; i < 7; i++)
    l.box("spine" + i, ["pipe", "teal", "amber", "leaf"][i % 4], [-8.5 + i, 12, -12.5], [1, 2, 1])
  l.rect("chimney", "dark", -12, 10, -7, -9, 32, -4)
  l.box("heater", "fire", [-10.5, 11.5, -3.5], [3, 3, 1])
  l.box("ember", "lightPipe", [-10.5, 11, -3.5], [1, 2, 1])
  l.box("fireguard", "wire", [-10.5, 10.5, -2.5], [3, 1, 1])
  l.box("hood", "brass", [-10.5, 13, -4], [5, 2, 4])
  l.box("band", "gilt", [-10.5, 31.5, -5.5], [4, 1, 4])
  l.box("flue", "carbon", [-10.5, 33, -5.5], [2, 2, 2])
  l.box("lid", "brass", [-10.5, 34.5, -5.5], [4, 1, 4])
  l.tube("pendant", "gilt", [
    [-4.5, 31, 1.5],
    [-4.5, 17.5, 1.5],
  ])
  for (const i of [-1, 1])
    l.tube(
      "yoke" + i,
      "brass",
      [
        [-4.5, 20, 1.5],
        [-4.5 + 3 * i, 17.5, 1.5],
      ],
      0.79,
    )
  l.circle("chandelier", "brass", [-4.5, 17.5, 1.5], 3, 0.7)
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3
    l.box("wick" + i, "cream", [-4.5 + 3 * Math.cos(a), 17.5, 1.5 + 3 * Math.sin(a)], [1.15, 2, 1.15])
  }
  for (const x of [8, 10, -18]) {
    l.box("bunk" + x, "leaf", [x + 0.5, 10.5, -5.5], [1, 1, 4])
    l.box("pillow" + x, "silk", [x + 0.5, 10.5, -7.5], [1, 1, 1])
  }
  return l
}
function jetty() {
  const b = new Detail()
  b.rect("platform", "dark", 16, 17, -6, 23, 20, 6)
  b.rect("top", "silk", 15, 19, -6, 23, 20, 6)
  for (const z of [-4, 3]) b.rect("foot" + z, "bone", 17, 8, z, 21, 18, z + 2)
  b.rect("fence", "goldRail", 16, 20, -6, 17, 21, 6)
  b.rect("entry", "wood", 13, 8, 5, 22, 10, 18)
  for (let j = 0; j < 10; j++) {
    b.rect("bracket" + j, "dark", 17, 17 - j, 5 + j, 22, 19 - j, 6 + j)
    b.rect("treads" + j, "plank", 17, 19 - j, 5 + j, 22, 20 - j, 6 + j)
    b.box("stringer" + j, "trim", [16.5, 19 - j, 5.5 + j], [1, 2, 1])
    for (const s of [16, 21]) b.box("rail" + s + "-" + j, "fence", [s + 0.5, 20.5 - j, 5.5 + j], [1, 1, 1])
  }
  b.tube(
    "feed",
    "pipe",
    [
      [19, 22.5, -3.5],
      [18, 22.5, -3.5],
      [18, 13, -3.5],
      [18, 13, -17],
      [-2, 13, -17],
    ],
    1.5,
  )
  for (let j = 0; j < 3; j++) b.post("flange" + j, "amber", 18, 14 + 3 * j, -3.5, 2, 1)
  b.post("header", "dark", 18, 9, -15, 3.7, 10)
  b.post("sleeve", "brass", 18, 11, -15, 4.1, 6)
  b.post("bonnet", "silk", 18, 19, -15, 3.4, 3, 1)
  b.box("level", "cyan", [21.5, 14, -14], [1, 4, 1])
  b.rect("boardwalk", "wood", -5, 8, 14, 20, 10, 18)
  b.rect("turn", "plank", 4, 8, 16, 9, 10, 25)
  for (let j = 0; j < 3; j++) b.rect("down" + j, "birch", 4, 7, 24 + j, 9, 10 - j, 25 + j)
  return b
}

function rockpool() {
  const b = new Detail()
  for (const [i, [a, c, w, d]] of [
    [-6, 20, 10, 6],
    [14, 19, 5, 4],
  ].entries()) {
    const spring = new Detail()
    spring.list.push({
      id: "basin",
      kind: "box",
      center: [0, 9.5, 0],
      size: [2 * w + 5, 5, 2 * d + 5],
      fill: "pool",
      params: { w, d },
    })
    for (let k = 0; k < 17; k++) {
      const t = k * 2.4,
        x = Math.sin(t) * w,
        z = Math.cos(t) * d
      if (z < 0 || x > w * 0.76) continue
      const r = hash(k, i, 101) + 1.5
      spring.sphere("rock" + k, k % 3 ? "stone" : "basalt", [x, 9.5, z], [r, r * 1.43, r * 0.92])
      if (k % 2 === 0) spring.sphere("leaves" + k, "fern", [x, 9 + r, z], [r, 1.6, r + 1])
    }
    b.add("pool" + i, spring, { translate: [a, 0, c] })
  }
  for (let j = -14; j < 5; j += 3) {
    const h = 15 - 0.004 * (j + 4) ** 2
    b.tube("drape" + j, "fence", [
      [j + 0.5, 17.5, 14.5],
      [j + 0.5, h - 0.8, 14.5],
    ])
    b.box("lantern" + j, j % 2 ? "cream" : "lightPipe", [j + 0.5, Math.floor(h) - 0.5, 14.5], [1, 1, 1])
  }
  b.tube(
    "cord",
    "trim",
    [
      [-16.5, 17, 14.5],
      [-5, 15, 14.5],
      [6.5, 17, 14.5],
    ],
    0,
    "center",
    true,
  )
  for (const x of [-17, 6]) b.rect("stave" + x, "wood", x, 8, 14, x + 1, 18, 15)
  for (let j = 0; j < 5; j++) {
    if (j === 4) continue
    b.box("bed" + j, "sod", [-20 + j * 4, 10.5, 13], [3, 1, 2])
    b.box("flowers" + j, j % 2 ? "poppy" : "daisies", [-20 + j * 4, 11.5, 13], [3, 1, 2])
  }
  return b
}
export default defineBuilding({
  name: "折枝 · 归雁汤屋",
  namespace: "spring-haven",
  seed: 11,
  palette: {
    ...range(
      "chalk",
      "bone",
      "dark",
      "wood",
      "trim",
      "plank",
      "teal",
      "steel",
      "brass",
      "gilt",
      "amber",
      "lightPipe",
      "fire",
      "birch",
      "silk",
      "leaf",
      "screen",
      "cream",
      "wire",
      "goldRail",
      "stripe",
      "carbon",
      "pipe",
      "fence",
      "cyan",
      "basalt",
      "stone",
      "fern",
      "sod",
      "poppy",
      "daisies",
      "bed",
      "water",
    ),
    amberLight: { name: "琥珀窗", color: "#ffb25b", pattern: "glass", opacity: 0.5, glow: 0.34 },
    rug: { name: "花毯", color: "#cd5956", pattern: "plank" },
  },
  fills: {
    pool: {
      name: "围石暖池",
      preview: "water",
      apply({ local: [x, y, z], params: { w, d }, random }) {
        const r = dist(x / w, z / d)
        if (r > 1.16) return
        if (y < 9) return "bed"
        if (r < 0.8) return y < 10 ? "water" : undefined
        if (y < 10) return "basalt"
        if (y < 11) return random() < 0.43 ? "stone" : "basalt"
      },
    },
  },
  build({ place, seedFor }) {
    return [
      assembly("refuge", lodge().list),
      assembly("pier", jetty().list),
      assembly("spa", rockpool().list),
      place("pear", cherry, {
        transform: { translate: [-23, 8, 9] },
        params: { species: 2, height: 13 },
        seed: seedFor("pear"),
      }),
      place("sakura", cherry, {
        transform: { translate: [-19, 8, 19] },
        params: { species: 1, height: 18 },
        seed: seedFor("sakura"),
      }),
      place("lilac", cherry, {
        transform: { translate: [0, 8, -22] },
        params: { species: 4, height: 12 },
        seed: seedFor("lilac"),
      }),
      place("willow", cherry, {
        transform: { translate: [23, 8, 8] },
        params: { species: 0, height: 13 },
        seed: seedFor("willow"),
      }),
    ]
  },
  cameras: [
    { id: "tea", name: "春水暖", eye: [34, 30, 58], target: [0, 17, 0], fov: 39, rect: [0, 0, 1, 0.6] },
    { id: "veranda", name: "檐下", eye: [-9, 13, 27], target: [-5, 15, 8], fov: 71, rect: [0, 0.6, 1, 0.4] },
  ],
})
