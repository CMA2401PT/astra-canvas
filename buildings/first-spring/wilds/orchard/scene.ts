import { defineBuilding, type Palette, type Part, type Point } from "astra-canvas"
import { hash, sat, dist } from "../../survey.ts"
const palette: Palette = {
  trunk: { name: "苔木", color: "#614042", pattern: "plank" },
  limb: { name: "分枝", color: "#88624b", pattern: "grain" },
  silver: { name: "桦皮", color: "#dbcabe", pattern: "plank" },
}
const leaves = [
  ["垂柳", "2c5921", "558524", "7aa523", "a4c525", "c5db47"],
  ["沼樱", "a4345e", "e94f82", "ff82a7", "ffafc8", "ffd6d9"],
  ["雪梨", "78904e", "acc170", "f7ddab", "fff4cc", "fffbe4"],
  ["水杉", "194737", "286c44", "469150", "7fad42", "a2be42"],
  ["流苏藤", "56306e", "8546a3", "ae69ce", "cf94ed", "e9c3fb"],
  ["山杏", "b74239", "e85c4f", "ff875a", "ffa368", "ffd288"],
]
for (const [k, [name, ...colors]] of leaves.entries())
  for (let i = 0; i < colors.length; i++)
    palette["bud" + k + i] = { name: name + (i + 1), color: "#" + colors[i], pattern: "leaf", texture: 0.45 }

export default defineBuilding({
  name: "花汀乔木",
  namespace: "spring-bloom",
  palette,
  params: { height: 16, species: 1, spread: 1 },
  fills: {
    veil: {
      name: "垂丝与花球",
      preview: "bud13",
      apply({ local: [x, y, z], seed, params: { r, h, drop, species: s, k }, random }) {
        const u = Math.floor(x),
          v = Math.floor(z)
        const a = hash(u + k, v, seed),
          d = dist(x, z) / r
        const b = 1 - (d / (0.94 + 0.15 * a)) ** 2
        if (b < 0) return
        const top = h * Math.sqrt(b),
          lip = top * (-0.51 - 0.3 * a)
        const curtain = drop > 0 && a < 0.63 && d > 0.41
        if (y > top + 0.24 * a) return
        if (y < lip && (!curtain || y < lip - drop * (0.29 + hash(u, v, seed + k) * 0.71))) return
        const hue = sat(
          0.41 + 0.27 * (y / h) + 0.45 * (random(3) - 0.36) + 0.24 * a + (y < lip ? 0.13 - y * 0.02 : 0),
        )
        return "bud" + s + Math.min(4, Math.floor(hue * 5))
      },
    },
  },
  build({ params, random }) {
    const children: Part[] = []
    const h = Math.max(6, Math.round(params.height)),
      species = Math.max(0, Math.min(5, Math.floor(params.species)))
    const willow = species === 0 || species === 4,
      r = h * (willow ? 0.41 : 0.46) * params.spread
    const angle = random("axis") * Math.PI * 2,
      bend = 0.1 * h
    const p: Point = [bend * Math.cos(angle), 0.39 * h, bend * Math.sin(angle)]
    const root: Point = [0.5, -0.5, 0.5]
    const fill = species === 2 ? "silver" : "trunk"
    children.push({
      id: "stem",
      kind: "line",
      points: [root, [0.5, h * 0.19, 0.5], p, [p[0] * 0.63, h * 0.75, p[2] * 0.63]],
      radius: Math.max(0.78, 0.073 * h),
      fill,
    })
    const count = Math.floor(4 + random("forks") * 3)
    const crowns: Part[] = []
    for (let i = 0; i <= count; i++) {
      const theta = angle + (i * 6.283) / count,
        a = i === count ? 0 : r * (0.48 + 0.24 * random("arm" + i))
      const x = a * Math.cos(theta),
        z = a * Math.sin(theta),
        y = h * (i === count ? 0.85 : 0.5 + 0.23 * random("dy" + i))
      const tip: Point = [x, y, z]
      const elbow: Point = [0.64 * x, 0.72 * y, 0.64 * z]
      children.push({
        id: "limb" + i,
        kind: "line",
        points: [p, elbow, tip],
        radius: Math.max(0.91, h * 0.042),
        fill: i % 3 ? "limb" : fill,
      })
      const w = r * (0.45 + 0.21 * random("r" + i)),
        rh = Math.max(1.6, h * (0.131 + 0.058 * random("h" + i)))
      const drop = willow ? Math.min(y - rh - 1, h * 0.45) : i % 2 ? 1.8 : 0.15
      crowns.push({
        id: "fall" + i,
        kind: "box",
        transform: { translate: tip },
        size: [w * 2.3, 2 * rh + drop + 1, w * 2.3],
        center: [0, -drop / 2, 0],
        fill: "veil",
        params: { r: w, h: rh, drop, species, k: i * 17 },
      })
    }
    return [...children, ...crowns]
  },
})
