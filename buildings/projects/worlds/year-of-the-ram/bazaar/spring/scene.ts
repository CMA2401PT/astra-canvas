import { defineBuilding, type Node, type Point, type Sample } from "astra-canvas"
import { box, cells, clamp, sit } from "../joinery.ts"
import { lotus, grove, festival, timber, stone } from "../materials.ts"
import lantern from "../lantern/scene.ts"

function florets({ uvw: [u, v, w], random, params }: Sample) {
  const shell = (2 * u - 1) ** 2 + (2 * v - 1) ** 2 + (2 * w - 1) ** 2
  if (shell > 0.62 + 0.48 * random(1)) return
  if (params.pine) return random(3) > 0.67 ? "green" : "ivy"
  if (shell < 0.18 && random(2) < 0.18) return "silk"
  if (shell > 0.52 && random(2) < 0.25) return "cherry"
  const y = v + random(2) * 0.55
  if (y > 1.12) return "petalTip"
  if (y < 0.39) return "rose"
  return y > 0.69 ? "blossom" : "petal"
}

function border(p: Sample) {
  const [x, y, z] = cells(p)
  const r = Math.max(Math.abs(x), Math.abs(z))
  if (r === 2) {
    if (Math.abs(x) + Math.abs(z) === 4) return y === 1 ? "ring" : "lamp"
    return y === 1 ? "marble" : undefined
  }
  return y === 1 ? "grass" : p.random() < 0.65 ? "leaves" : undefined
}

export default defineBuilding({
  name: "绽春 · 挑灯梅", namespace: "ram-fair-plum",
  palette: { ...lotus, ...grove, ...festival, ...timber, ...stone },
  seed: 17,
  params: { height: 17, width: 15, pine: 0, lights: 1, pot: 1 },
  normalize(p) {
    return { height: clamp(p.height, 9, 25), width: clamp(p.width, 8, 23), pine: +!!p.pine, lights: +!!p.lights, pot: +!!p.pot }
  },
  fills: {
    flowers: { name: "点绛梅", preview: "blossom", apply: florets },
    winter: { name: "伴松", preview: "ivy", apply: florets },
    base: { name: "梅池", preview: "leaves", apply: border },
  },
  build({ params: p, random }) {
    const { height: h, width: w, pine, lights } = p
    const parts: Node[] = []
    if (p.pot) parts.push(box("pot", "base", [-2, 1, -2], [2, 2, 2]))
    const direction = random("turn") * 2 * Math.PI
    const point = (a: number, r: number, y: number): Point => [0.5 + Math.cos(a) * r, y, 0.5 + Math.sin(a) * r]
    const knot = point(direction - 1.8, w * 0.08, h * 0.32)
    const leader = point(direction, w * 0.1, h * 0.54)
    parts.push(
      { id: "root", fill: "knots", kind: "cylinder", center: [0.5, 1 + h * 0.06, 0.5], radius: h * 0.08, topRadius: 0.7, height: h * 0.12 },
      { id: "trunk", fill: "bark", kind: "line", points: [[0.5, 1.5, 0.5], knot, leader], radius: 0.83, sampling: "touch" },
    )
    for (let i = 0; i < 7; i++) {
      const a = direction + i * 2.4 + random("alpha-" + i) * 0.33
      const r = i === 6 ? 0.12 : i % 2 ? 0.27 : 0.33
      const y = h * (0.5 + 0.068 * i + random("stretch-" + i) * 0.06)
      const branch = point(a - 0.15, w * r, y - h * 0.13)
      const end = point(a, w * r * 0.9, y)
      parts.push({ id: "arm-" + i, kind: "line", fill: i % 3 ? "bark" : "knots", points: [i < 3 ? knot : leader, branch, end] })
      const bloom = (id: string, center: Point, radius: number) => parts.push({
        id, kind: "ellipsoid", center, radii: [radius, Math.min(h * 0.13, radius * 0.82), radius * 0.94],
        fill: pine ? "winter" : "flowers", params: { pine },
      })
      bloom("cloud-" + i, end, w * (i === 6 ? 0.22 : 0.17) + random("size-" + i) * 0.9)
      bloom("bud-" + i, point(a + 0.39, w * r, y - 0.1 * h), 0.13 * w)
      if (lights && (i === 2 || i === 5) && h >= 14) {
        parts.push(sit("lamp-" + i, lantern, Math.floor(branch[0]), Math.floor(branch[1]), Math.floor(branch[2]), 0, { kind: 0 }))
      }
    }
    return parts
  },
})
