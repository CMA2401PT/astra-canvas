import { defineBuilding, type Point } from "astra-canvas"
import { Detail, range, assembly } from "../works.ts"

// 一台旧除雪车改装的移栽机。履带纹、枝芽和琥珀色雨衣沿同一条中线排布。
function undercarriage() {
  const d = new Detail()
  d.rect("motor", "dark", -2, 1, -3, 3, 4, 3)
  d.rect("bumper", "bone", -2, 2, 2, 3, 3, 4)
  d.rect("window", "teal", -1, 2, 3, 2, 3, 4)
  d.rect("basket", "wood", -2, 3, -5, 3, 6, -2)
  for (const s of [-1, 1]) {
    const u = 2 * s
    d.rect("track" + s, "carbon", u - 1, 0, -3, u + 2, 3, 3)
    d.rect("axle" + s, "blueSteel", u - 1, 1, -3, u + 2, 2, 3)
    for (const z of [-2, 0, 2]) d.box("caps" + s + "-" + z, "brass", [u + s + 0.5, 1.5, z - 0.5], [1, 1, 1])
    d.box("rider" + s, "teal", [u + 0.5, 3.5, 0], [3, 1, 6])
    d.box("headlight" + s, "cream", [u + 0.5, 2.5, 2.5], [1, 1, 1])
    d.box("motor" + s, "gilt", [u + 0.5, 5, -3.5], [1, 4, 1])
    d.box("lid" + s, "rose", [u * 0.67 + 0.5, 6.5, -3.5], [2, 1, 2])
    d.box("trunk" + s, "sod", [u + 0.5, 5.5, -3.5], [1, 1, 2])
    d.box("twig" + s, "fern", [u + s + 0.5, 6.5, -3.5], [1, 1, 1])
  }
  d.rect("carrier", "brass", -1, 3, -3, 2, 6, 3)
  d.rect("belt", "pipe", -2, 4, -2, 3, 5, 2)
  d.rect("neck", "dark", -1, 5, -1, 2, 7, 2)
  return d
}
function hood() {
  const d = new Detail()
  // 挡风罩朝下微倾，壳顶两片光伏叶充作触觉天线。
  d.sphere("cap", "silk", [0.5, 8.4, 1], [4.65, 3.35, 3.54])
  d.sphere("face", "onyx", [0.5, 8.3, 3.1], [3.89, 2.47, 1.88])
  d.rect("visor", "amber", -2, 10, 4, 3, 11, 5)
  d.rect("chin", "chalk", -2, 6, 3, 3, 7, 4)
  for (const s of [-1, 1]) {
    d.box("ear" + s, "gilt", [4 * s + 0.5, 8.5, 0.5], [1, 3, 3])
    d.box("earcap" + s, "teal", [4 * s + 0.5, 8.5, 0.5], [1, 2, 2])
    d.box("eye" + s, "cyan", [2 * s + 0.5, 8.5, 4.5], [1, 2, 1])
    d.box("blush" + s, "lightPipe", [s * 3 + 0.5, 7.5, 3.5], [1, 1, 1])
  }
  d.box("stalk", "teal", [0.5, 11.5, 0.5], [1, 2, 1])
  d.box("leaf", "fern", [-1, 12.5, 0.5], [2, 1, 2])
  d.box("bud", "leaf", [1.5, 13, 0.5], [1, 2, 1])
  d.box("tip", "leaf", [2.5, 13.5, 0.5], [1, 1, 2])
  return d
}
function planting() {
  const d = new Detail()
  const beam = (id: string, a: Point, b: Point, c: Point) => {
    d.tube(id + "-boom", "amber", [a, b], 1.22)
    d.tube(id + "-stick", "steel", [b, c], 0.92)
    d.sphere(id + "-humerus", "dark", b, [1.41, 1.32, 1.32])
    d.sphere(id + "-wrist", "teal", c, [1.09, 1.12, 1.26])
  }
  beam("left", [-2.5, 4.5, 1.5], [-4.5, 5.5, 3.5], [-3.5, 2.5, 6.5])
  beam("right", [3.5, 4.5, 1.5], [5.5, 3.5, 2.5], [4.5, 4.5, 6.5])
  d.rect("finger", "dark", -4, 1, 6, -2, 3, 7)
  d.rect("finger-b", "dark", -4, 1, 8, -2, 2, 9)
  d.rect("knuckle", "steel", -4, 2, 7, -3, 3, 9)
  d.rect("pump", "brass", 3, 2, 5, 6, 5, 8)
  d.rect("rim", "pipe", 3, 4, 5, 6, 5, 8)
  d.rect("line", "dark", 3, 2, 5, 6, 3, 8)
  d.box("lid", "amber", [4.5, 5.5, 6.5], [1, 1, 1])
  d.tube(
    "spout",
    "brass",
    [
      [3.5, 3.5, 7.5],
      [1.5, 4.5, 7.5],
      [0.5, 4.5, 7.5],
    ],
    0.85,
  )
  d.rect("head", "dark", 0, 3, 7, 1, 4, 8)
  d.rect("water", "cyan", 0, 1, 7, 1, 3, 8)
  // 暖水刚刚溶开的第一块土，插入雪线半格。
  for (let i = -2; i <= 1; i++)
    for (let k = 5; k < 10; k++) {
      if ((i + 0.5) ** 2 + (k - 7) ** 2 > 4.8) continue
      const id = "island-" + i + "-" + k
      d.box(id + "-pad", "sod", [i + 0.5, -0.5, k + 0.5], [1, 1, 1])
      if (i !== 0 || k !== 7)
        d.box(
          id + "-petal",
          i === -1 && k === 7 ? "petals" : (i + k) % 2 ? "poppy" : "daisies",
          [i + 0.5, 0.5, k + 0.5],
          [1, 1, 1],
        )
    }
  return d
}
export default defineBuilding({
  name: "豆芽 · 失业的除雪车",
  namespace: "spring-planter",
  palette: range(
    "dark",
    "bone",
    "teal",
    "wood",
    "carbon",
    "blueSteel",
    "brass",
    "cream",
    "gilt",
    "rose",
    "sod",
    "fern",
    "pipe",
    "silk",
    "onyx",
    "amber",
    "chalk",
    "cyan",
    "lightPipe",
    "leaf",
    "steel",
    "petals",
    "poppy",
    "daisies",
  ),
  build() {
    return [
      assembly("tracks", undercarriage().list),
      assembly("mask", hood().list),
      assembly("arm", planting().list),
    ]
  },
  cameras: [
    { id: "seed", name: "移栽", eye: [-15, 11, 25], target: [0, 6.5, 2], fov: 40, rect: [0, 0, 0.61, 1] },
    { id: "arms", name: "浇水", eye: [7, 8, 14], target: [0.5, 3, 7], fov: 58, rect: [0.61, 0, 0.39, 1] },
  ],
})
