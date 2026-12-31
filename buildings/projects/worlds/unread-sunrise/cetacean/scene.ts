import { defineBuilding, type Node, type Point, type Sample } from "astra-canvas"
import { box, clamp, enamel, group, hoop, line, mix, orb, paint, path, section, star } from "../atelier.ts"

// x, centre height, vertical radius, half breadth, displacement towards the observer.
// The tail stock flexes twice. The pectorals and flukes each have their own camber.
const hull = [
  [0, 15, 4, 5, 31], [3, 15, 14, 19, 31], [12, 14, 25, 31, 31],
  [34, 11, 42, 49, 30], [73, 7, 59, 63, 27], [115, 3, 66, 65, 20],
  [157, -1, 62, 56, 12], [203, -9, 51, 44, -2], [253, -18, 36, 32, -21],
  [294, -17, 24, 20, -40], [330, -5, 16, 14, -54], [362, 19, 13, 10, -60],
  [384, 50, 9, 7, -65], [389, 54, 1, 1, -67],
]
function anatomy(x: number) {
  return { y: section(hull, x, 1), h: section(hull, x, 2), w: section(hull, x, 3), z: section(hull, x, 4) }
}
const sections = Array.from({ length: 390 }, (_, i) => anatomy(i + 0.5))
function skin(x: number, angle: number, side: number, lift = 1): Point {
  const { y, h, w, z } = anatomy(x)
  return [x, y + Math.sin(angle) * (h + lift), z + side * Math.cos(angle) * (w + lift)]
}

function whale({ local: [x, y, z], random }: Sample) {
  const s = sections[Math.floor(x)]
  if (!s) return
  const u = (y - s.y) / s.h, v = (z - s.z) / s.w
  const rr = u * u + v * v
  const wall = Math.min(s.h, s.w)
  if (rr > 1 || rr < Math.max(0, 1 - 2.9 / wall) ** 2) return
  const a = Math.atan2(u, Math.abs(v))
  const mouth = 0.025 - 0.0026 * x + 0.065 * Math.sin(x / 24)
  const seam = (a - mouth) * s.h
  if (x < 119 && Math.abs(seam) < 1.7) return "soot"
  if (x < 114 && Math.abs(seam + 2.8) < 1.45) return "gilt"
  // Ventral grooves converge towards the tail. Each has a warm leading edge.
  const lip = mouth - 0.14 - clamp((x - 105) / 85) * 0.33
  if (a < lip && x < 315) {
    const groove = (a - lip) / (Math.PI / 2 + lip) * 10
    const d = groove - Math.floor(groove)
    if (d < 0.17) return x < 185 ? "slate" : "depth"
    if (d < 0.29 && x < 165) return "ivory"
    return x < 80 ? "porcelain" : x < 165 ? "ice" : x < 227 ? "pale" : "blue"
  }
  const tile = Math.floor(x / 5) * 23 + Math.floor(a * 13) * 17
  const wave = a + 0.11 * Math.sin(0.036 * x) + 0.06 * Math.cos(tile) + 0.025 * random()
  if (x > 192 && Math.abs(Math.sin(a * 11 + 0.034 * x)) < 0.12 && (x % 37) < 29) return "lagoon"
  if (wave > 1.24) return "azure"
  if (wave > 0.88) return "ocean"
  if (wave > 0.56) return "blue"
  if (wave > 0.1) return "depth"
  return "night"
}

// Each section defines two edges and a thickness. A twist gives the tapered blade
// a different profile from above, from the pier and from the other side of the sea.
function blade(id: string, controls: number[][], fluke: boolean, side: number) {
  const nodes: Node[] = []
  const steps = 36, length = controls.at(-1)![0]
  function at(t: number, across: number, bulge = 0): Point {
    const d = length * t
    const x = mix(section(controls, d, 1), section(controls, d, 2), across)
    const y = section(controls, d, 3), z = section(controls, d, 4)
    const rise = section(controls, d, 5) * (Math.sin(Math.PI * across) * bulge - 0.5 * across)
    return fluke ? [x, y + rise, z + side * (across - 0.5) * (1 - t) * 16] : [x, y + rise, z + side * rise]
  }
  for (const face of [-1, 1]) {
    const points: Point[] = [], triangles: [number, number, number][] = []
    for (let i = 0; i <= steps; i++) {
      for (let k = 0; k <= 10; k++) {
        const j = points.length
        points.push(at(i / steps, k / 10, face))
        if (i && k) {
          triangles.push([j - 12, j - 11, j])
          if (!fluke || i !== steps) triangles.push([j - 12, j, j - 1])
        }
      }
    }
    nodes.push({ kind: "face", id: id + "-foil" + face, points, triangles, thickness: 2,
      fill: face === 1 ? "blue" : "pale" })
  }
  for (const [k, u] of [0, 0.075, 0.29, 0.36, 0.7, 0.96].entries()) {
    const seam = path(steps, t => at(t, u, side === 1 && fluke ? -1.05 : 1.05))
    nodes.push(line(id + "-stripe-" + k, seam, k < 2 ? 1.65 : 0.93, ["gilt", "ice", "lagoon", "aqua", "azure", "depth"][k]))
  }
  for (let k = 2; k < 12; k++) {
    nodes.push(orb(id + "-stud-" + k, at(k / 13, 0.042, side === 1 && fluke ? -1.2 : 1.2), 1.85 + 0.82 * Math.cos(k), k % 3 ? "pearl" : "gilt"))
  }
  return nodes
}

function eye(side: number) {
  const id = "iris" + side
  const iris: Node[] = [
    orb(id + "-housing", [0, 0, 0], [18, 18, 6], "night"),
    hoop(id + "-setting", [0, 0, 3], 15.2, 1.7, "gilt", [90, 0, 0]),
    hoop(id + "-edge", [0, 0, 4], 12.6, 0.92, "aqua", [90, 0, 0]),
    orb(id + "-glass", [0, 0, 5], [12, 12, 4], "pupil"),
    orb(id + "-sun", [-3, 1, 9], [6.2, 6.2, 1.7], "orange"),
    orb(id + "-light", [-3, 1, 10], [4.8, 4.8, 1.2], "lamp"),
    line(id + "-horizon", [[-9, -0.5, 11], [3.5, -0.5, 11]], 0.87, "paint"),
    ...star(id + "-catch", [5.5, 5.5, 9.5], 3.8, "pearl"),
    orb(id + "-speck", [7.5, 0.5, 9], 1.3, "mist"),
  ]
  return group(id, iris, skin(102, 0.014, side, 0), [0, side * 4, 0], [1, 1, side])
}

function constellation(side: number) {
  const nodes: Node[] = [eye(side)]
  const id = "synapse" + side + "-"
  // Routes stay on the ovoid surface, including the return path on the far side.
  for (let k = 0; k < 8; k++) {
    const x0 = [77, 116, 34, 64, 95, 115, 136, 156][k], x1 = 345 - (k % 3) * 19
    const seam = (x: number) => 1.38 - 0.208 * k - 0.075 * Math.sin(x * 0.032) +
      0.15 * clamp((x - 141 - k * 11) / 11) - 0.23 * clamp((x - 203 - 9 * k) / 14)
    const p = path(115, t => {
      const x = mix(x0, x1, t)
      return skin(x, seam(x), side, 0.75)
    })
    const shade = k === 2 || k === 6 ? "gilt" : k % 2 ? "lagoon" : "azure"
    nodes.push(line(id + k, p, k === 2 || k === 6 ? 1.35 : 0.88, shade))
    for (let j = 0; j <= 4; j++) {
      const i = j ? Math.round(18 + j * 19 + Math.sin(k * 4 + j * 3.7) * 13) : 0
      const r = j === 0 ? 2.9 : 2.1
      nodes.push(orb(id + k + "-pin" + j, p[i], r, j % 2 ? "pearl" : "aqua"))
      if ((j + 2 * k) % 5 === 1) nodes.push(orb(id + k + "-bead" + j, p[i], r + 1.8, "gilt"),
        orb(id + k + "-dot" + j, skin(p[i][0], seam(p[i][0]), side, 3.8), 2.05, "pearl"))
    }
  }
  for (let j = 0; j < 6; j++) {
    const x = 20 + j * 10
    for (let k = 0; k < 3; k++) {
      nodes.push(orb(id + "freckle" + j + "-" + k, skin(x + k * 2, 0.125 + k * 0.14, side), 1 + k * 0.37, "mist"))
    }
  }
  return nodes
}

export default defineBuilding({
  name: "Dots · 从随机之海醒来的鲸", namespace: "unread-sunrise-whale", seed: 2027,
  environment: "ink", params: { sparks: 1 },
  palette: {
    ...enamel, depth: paint("钴蓝", "14467d"), blue: paint("宝石蓝", "0c70a5"),
    ocean: paint("天青", "039bc4"), azure: paint("背鳍反光", "35dce8", 0.22),
    night: paint("深靛", "101e48"), pale: paint("腹部银光", "87c9dd"), pupil: paint("瞳", "060b20"),
  },
  fills: { skin: { name: "星鲸的皮肤与腹褶", preview: "blue", apply: whale } },
  build({ random, params }) {
    const nodes: Node[] = []
    for (let x = 0; x < 390; x += 15) {
      const strip = sections.slice(x, x + 15)
      const low = Math.floor(Math.min(...strip.map(s => s.y - s.h))), high = Math.ceil(Math.max(...strip.map(s => s.y + s.h)))
      const back = Math.floor(Math.min(...strip.map(s => s.z - s.w))), front = Math.ceil(Math.max(...strip.map(s => s.z + s.w)))
      nodes.push(box("hull-" + x, [x + 7.5, (low + high) / 2, (back + front) / 2], [15, high - low, front - back], "skin"))
    }
    for (const side of [1, -1]) {
      const fin = [
        [0, 120, 182, -25, 12 + side * 35, 11], [28, 123, 182, -48, 12 + side * 75, 9],
        [64, 146, 192, -79, 12 + side * 111, 7], [102, 182, 210, -105, 12 + side * 146, 5],
        [142, 232, 232, -117, 12 + side * 165, 1],
      ]
      if (side === -1) for (const row of fin) {
        row[1] -= row[0] * 1.06
        row[2] -= row[0] * 1.06
        row[3] -= row[0] * 0.27
      }
      nodes.push(...blade("flipper" + side, fin, false, side), ...constellation(side))
    }
    nodes.push(...blade("fluke-west", [
      [0, 372, 391, 42, -62, 7], [25, 352, 388, 64, -51, 10],
      [51, 323, 373, 85, -33, 8], [83, 306, 342, 105, -9, 5], [111, 298, 298, 122, 9, 0],
    ], true, 1))
    nodes.push(...blade("fluke-east", [
      [0, 377, 401, 44, -62, 7], [25, 387, 435, 55, -86, 10],
      [51, 412, 472, 68, -99, 7], [83, 448, 490, 82, -122, 5], [114, 500, 500, 96, -147, 0],
    ], true, -1))
    nodes.push(...blade("dorsal", [
      [0, 209, 264, 21, -15, 6], [12, 223, 259, 36, -17, 5],
      [25, 247, 264, 50, -20, 4], [40, 282, 282, 63, -26, 0],
    ], true, 1))
    for (let i = 0; i < 400 * clamp(params.sparks); i++) {
      const x = 12 + random("x" + i) * 351, a = 0.14 + random("a" + i) * 2.67
      const lift = i < 125 ? 1.2 : 4 + (7 + x / 6) * random("d" + i) ** 2
      const at = skin(x, a, 1, lift)
      const r = 1.4 + 3.7 * random("r" + i) ** 3
      if (i % 29 === 0) nodes.push(...star("spark" + i, at, r + 4, "pearl"))
      else nodes.push(box("spark" + i, at, [r, r, r], ["aqua", "azure", "gilt", "mist", "lagoon"][i % 5]))
    }
    return nodes
  },
})
