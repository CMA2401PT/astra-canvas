import { defineBuilding } from "astra-canvas"
import { Detail } from "../../works.ts"

function hart(kind: number, feed: boolean) {
  const d = new Detail(),
    stag = kind === 0,
    young = kind === 2
  const fur = young ? "honey" : "deer",
    neck = stag ? "chestnut" : "deer"
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      const x = 0.5 + s,
        z = 0.5 + t * (young ? 1 : 2),
        step = t === 1 ? s : 0.5 - s
      const key = s + "-" + t
      const height = young ? 3.5 : 5.5
      d.tube(
        "leg" + key,
        "chestnut",
        [
          [x, height, z],
          [x, height * 0.49, z + step * 0.6],
          [x, 0.5, z + step],
        ],
        0.77,
      )
      d.box("hoof" + key, "black", [x, 0.5, z + Math.round(step)], [1, 1, 1])
      if (!young) d.box("shoulder" + key, fur, [x, 5, z], [1, 2, 1])
    }
  const y = young ? 4 : 6
  d.sphere("rib", fur, [0.5, y + 0.5, 0.5], [young ? 1.5 : 1.86, young ? 1.4 : 1.97, young ? 2.17 : 3.84])
  d.box("belly", "wheat", [0.5, y - 0.5, 0.5], [1, 1, young ? 3 : 5])
  d.box("tail", "cream", [0.5, y + 0.5, young ? 2.5 : 3.5], [1, 1, 1])
  if (!young)
    for (const s of [-1, 1]) {
      d.box("flank" + s, "honey", [0.5 + s, 7.5, 0.5], [1, 1, 3])
      if (!stag) d.box("spot" + s, "cream", [0.5 + s, 7.5, 0.5 - s], [1, 1, 1])
    }
  const a = feed ? y - 2.5 : y + (stag ? 3.5 : 2.5),
    b = young ? -2.5 : feed ? -4.5 : -3.5
  d.tube(
    "neck",
    neck,
    [
      [0.5, y + 0.5, young ? -0.5 : -1.5],
      [0.5, y + 0.5, b + 1],
      [0.5, a, b],
    ],
    young ? 0.81 : 1.3,
  )
  d.box("head", fur, [0.5, a, b], [young ? 1 : 2.5, young ? 1 : 2, 2.7])
  d.box("muzzle", "wheat", [0.5, feed ? a - 1 : a - 1, b - 1], [1, 1, 2])
  d.box("nose", "black", [0.5, a - 1, b - 2], [1, 1, 1])
  for (const s of [-1, 1]) {
    d.box("ear" + s, "chestnut", [0.5 + s, a + 1, b + 1], [1, 1, 1])
    if (young) d.box("brow" + s, "honey", [0.5 + s, a, b + 1], [1, 1, 1])
    if (!young) d.box("eye" + s, "black", [0.5 + s, a, b - 1], [1, 1, 1])
    if (stag) {
      d.tube(
        "antler" + s,
        "horn",
        [
          [0.5 + s, a + 1, b],
          [0.5 + 2 * s, a + 2, b],
          [0.5 + 3 * s, a + 3, b + 1],
          [0.5 + 3 * s, a + 5, b + 1],
        ],
        0.84,
      )
      d.tube(
        "tine" + s,
        "horn",
        [
          [0.5 + 2 * s, a + 2, b],
          [0.5 + 2 * s, a + 4, b - 1],
        ],
        0.78,
      )
      d.tube(
        "fork" + s,
        "horn",
        [
          [0.5 + 3 * s, a + 3, b + 1],
          [0.5 + 4 * s, a + 4, b + 2],
        ],
        0.85,
      )
    }
  }
  return d
}
function rabbit() {
  const a = new Detail()
  a.box("coat", "cream", [0.5, 0.5, 0.5], [1, 1, 2])
  a.box("cheek", "cream", [0.5, 1.5, -0.5], [1, 1, 1])
  a.box("tail", "cream", [0.5, 1.5, 0.5], [1, 1, 1])
  a.box("ear", "wheat", [0.5, 2.5, -0.5], [1, 1, 1])
  return a
}
function fox(rest: boolean) {
  const a = new Detail()
  a.box("coat", "fox", [0.5, 1.5, 0.5], [2, 2, 4])
  a.box("collar", "cream", [0.5, 1.5, -1.5], [1, 2, 1])
  const y = rest ? 2.5 : 3.5
  a.box("head", "fox", [0.5, y, -1.5], [3, 2, 2])
  a.box("cheeks", "cream", [0.5, y - 1, -2.5], [3, 1, 1])
  a.box("nose", "black", [0.5, y - 1, -3.5], [1, 1, 1])
  for (const s of [-1, 1]) {
    a.box("ear" + s, "black", [0.5 + s, y + 1, -1.5], [1, 1, 1])
    a.box("eye" + s, "black", [0.5 + s, y, -2.5], [1, 1, 1])
    a.box("front" + s, "black", [0.5 + s, 0.5, -0.5], [1, 1, 1])
    a.box("back" + s, "black", [0.5 + s, 0.5, 1.5], [1, 1, 1])
  }
  a.tube(
    "brush",
    "fox",
    [
      [0.5, 1.5, 1.5],
      [1.5, 1.5, 3.5],
      [2.5, 1.5, 4.5],
    ],
    0.85,
  )
  a.box("white", "cream", [3.5, 1.5, 4.5], [1, 1, 1])
  return a
}
function wader(stand: boolean) {
  const c = new Detail(),
    y = stand ? 3.5 : 2.5
  c.tube("stilt", "black", [
    [0.5, -0.5, 0.5],
    [0.5, y, 0.5],
  ])
  c.box("breast", "cream", [0.5, y, 0.5], [1, 1, 3])
  c.box("plume", "black", [0.5, y, 1.5], [1, 1, 1])
  c.tube(
    "neck",
    "cream",
    [
      [0.5, y, -0.5],
      [0.5, y + 1, -0.5],
      [0.5, y + 2, -1.5],
    ],
    0.78,
  )
  c.box("cap", "red", [0.5, y + 2, -1.5], [1, 1, 1])
  c.box("bill", "honey", [0.5, y + 2, -2.5], [1, 1, 1])
  return c
}

export default defineBuilding({
  name: "鹿、赤狐、野兔与涉禽",
  namespace: "spring-herd",
  params: { species: 0, pose: 0, yaw: 0 },
  palette: {
    chestnut: { name: "栗色", color: "#703b2b" },
    wheat: { name: "麦色", color: "#edbe83" },
    deer: { name: "鹿皮", color: "#b2683d" },
    honey: { name: "蜜褐", color: "#df8f44" },
    horn: { name: "叉角", color: "#704329" },
    black: { name: "炭黑", color: "#19172a" },
    cream: { name: "象牙", color: "#ffefd3" },
    fox: { name: "赭红", color: "#ee611c" },
    red: { name: "丹红", color: "#ef4736" },
  },
  build({ params: { species, pose, yaw } }) {
    const d =
      species < 3
        ? hart(species, pose > 0.5)
        : species === 3
          ? fox(pose > 0.5)
          : species === 4
            ? rabbit()
            : wader(pose > 0.5)
    return [{ id: "body", kind: "group", children: d.list, transform: { rotate: yaw, translate: [0, 0, 0] } }]
  },
})
