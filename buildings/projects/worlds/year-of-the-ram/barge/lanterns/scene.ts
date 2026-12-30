import { defineBuilding, type Point } from "astra-canvas"
import { camera, Workshop } from "../../joinery.ts"
import { enamels } from "../../lacquer.ts"

// 腰上嵌两道透光朱纱，视线正对灯壳时能看到里面的橘色火光。
function lantern(s: Workshop, id: string, x: number, y: number, z: number, tail = 1) {
  s.box(id + "-silk", "lantern-body", [x - 1, y - 1, z - 1], [x + 1, y + 1, z + 1], { x, y, z })
  s.box(id + "-cap", "brass", [x, y + 2, z])
  s.box(id + "-base", "brass", [x, y - 2, z])
  if (tail) s.box(id + "-tassel", "rail", [x, y - 3, z], [x, y - 2 - tail, z])
}

function eaves(s: Workshop, side: number) {
  const z = 8 * side
  for (const x of [-19, -13, -7]) {
    const id = "upper" + side + "." + x
    lantern(s, id, x, 14, z, 0)
    s.box(id + "-cord", "cord", [x, 17, z])
    s.box(id + "-small", "knot", [x, 9, z - side])
    s.box(id + "-lamp", "lamp", [x, 8, z - side])
    s.box(id + "-pendant", "rail", [x, 7, z - side])
  }
  s.wire(
    "web" + side,
    "brass",
    [
      [-7, 16, z],
      [-3, 14, z],
      [1, 13, z],
      [6, 13, z],
      [11, 12, z],
      [14, 12, z],
    ],
    0.78,
    true,
  )
  lantern(s, "entry" + side, 0, 11, z)
  lantern(s, "fore" + side, 6, 10, z)
  lantern(s, "jib" + side, 12, 10, z)
  for (const x of [6, 12]) s.box("forward" + side + "-" + x, "wood", [x, 12, z - side], [x, 12, z])
}

function stays(s: Workshop) {
  const halyard: Point[] = [
    [12, 46, 0],
    [18, 41, 0],
    [21, 36, 0],
    [24, 29, 0],
    [26, 18, 0],
  ]
  s.wire("stay", "wood", halyard, 0.84, true)
  for (const [x, y] of [
    [21, 33],
    [24, 26],
  ])
    lantern(s, "bow" + x, x, y, 0)
  s.wire(
    "line",
    "ochre",
    [
      [-18, 40, 0],
      [-25, 36, 0],
      [-30, 27, 0],
      [-31, 18, 0],
    ],
    0.8,
    true,
  )
  s.wire(
    "lift",
    "brass",
    [
      [-18, 39, 0],
      [-12, 37, 0],
      [-6, 38, 0],
      [12, 45, 0],
    ],
    0.81,
    true,
  )
  lantern(s, "star", -11, 34, 0, 3)
}

export default defineBuilding({
  name: "满舷灯火",
  namespace: "meiting-silk",
  environment: "ink",
  palette: enamels("brass cord knot lamp ochre rail red redGlass velvet wood"),
  fills: {
    "lantern-body": {
      name: "八片红纱",
      preview: "velvet",
      apply({ local: [X, Y, Z], params }) {
        const x = Math.abs(Math.floor(X) - params.x),
          y = Math.abs(Math.floor(Y) - params.y),
          z = Math.abs(Math.floor(Z) - params.z)
        if (!x && !z) return "lamp"
        if (y && x && z) return
        if (x && z) return "red"
        if (y) return x ? "red" : "velvet"
        return x ? "redGlass" : "lamp"
      },
    },
  },
  build() {
    const s = new Workshop()
    for (const side of [-1, 1]) eaves(s, side)
    stays(s)
    return s.parts
  },
  cameras: [camera("bands", "舷灯", [0, 21, -67], [0, 20, 0], 40)],
})
