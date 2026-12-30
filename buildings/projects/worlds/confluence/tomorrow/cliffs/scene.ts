import { defineBuilding, type Point } from "astra-canvas"
import { paint, garden } from "../paints.ts"
import { Frame, eye, clamp, steps } from "../shape.ts"
import { plant } from "../tree/scene.ts"
import { x0, z0, width, depth, index, springs, survey, hash } from "./survey.ts"

function heightTiles(g: Frame, bloom: number, roots: Uint8Array) {
  const { level, bottom } = survey()
  function span(x: number, z: number, w: number, d: number) {
    let low = 200,
      high = 0
    for (let v = z; v < z + d; v++) {
      for (let u = x; u < x + w; u++) {
        const i = index(u, v)
        const h = level[i]
        if (!h) continue
        low = Math.min(low, bottom[i])
        high = Math.max(high, h)
      }
    }
    if (!high) return
    if ((high - low > 14 && Math.max(w, d) > 10) || Math.max(w, d) > 22) {
      const a = w >> 1,
        b = d >> 1
      span(x, z, a, b)
      span(x + a, z, w - a, b)
      span(x, z + b, a, d - b)
      span(x + a, z + b, w - a, d - b)
      return
    }
    // 草皮盖过坡边伸出的树根，树根周围九格留空。每行最多 22 格。
    const mask: Record<string, number> = {}
    for (let v = z; v < z + d; v++) {
      let bits = 0
      for (let u = x; u < x + w; u++) if (roots[index(u, v)]) bits |= 1 << (u - x)
      if (bits) mask["row" + v] = bits
    }
    g.box("bluff-" + x + "-" + z, "bank", [x, low, z], [x + w - 1, high, z + d - 1], { bloom, left: x, ...mask })
  }
  span(x0, z0, width, depth)
}

function falls(g: Frame) {
  for (const [i, [cx, from, to, y, w, low]] of springs.entries()) {
    const g0 = g.group("falls-" + i, "山涧")
    const r = Math.ceil(w * 0.5) - 1
    g0.box("flow", "shallow", [cx - r, y - 1, from], [cx + r, y - 1, to - 1])
    for (let x = -r; x <= r; x++) {
      const dx = cx + x,
        step = 1 + hash(x, i, 111) * 1.9
      const z = to + step
      const t = (v: number): Point => [
        dx + Math.sin(v * 4 + x) * 0.39,
        y - 1 - v * (y - low),
        to - 1 + (z - to + 1) * (1 - (1 - v) ** 4),
      ]
      const shade = hash(x, i, 23)
      g0.line("flow-" + x, shade < 0.27 ? "mist" : shade < 0.64 ? "falls" : "rapids", steps(8, t), 0.93)
      g0.bulb("splash-" + x, "spray", [dx, low, z + 0.84], [1.6, 0.78 + hash(x, i, 293) * 1.4, 2.18])
      if (x % 2 === 0) {
        const k = 2 + hash(x, i, 439) * 3
        g0.line(
          "drop-" + x,
          "mist",
          steps(5, (s) => [dx, low + k * s * (1 - s), z + 3.8 * s]),
        )
      }
    }
  }
}

export default defineBuilding({
  name: "东崖 · 紫藤深处的泉眼",
  namespace: "rookery-cliffs",
  seed: 4287,
  params: { trees: 1, bloom: 1 },
  normalize: (p) => ({ trees: clamp(p.trees), bloom: clamp(p.bloom) }),
  environment: "coast",
  palette: paint(garden, "mussel cliff rock limestone beach shallow pool mist falls rapids"),
  fills: {
    bank: {
      name: "松石与苔衣",
      preview: "moss",
      apply({ local, random, params }) {
        const [x, y, z] = local.map(Math.floor),
          i = index(x, z)
        const { bottom, level, slope, moss, reserve } = survey()
        const h = level[i],
          d = h - y
        if (!h || d < 0 || y < bottom[i]) return
        const grass = h > 2 && slope[i] < 5
        if (!d) {
          if (
            !grass ||
            reserve[i] ||
            random(7) > 0.17 * params.bloom ||
            params["row" + z] & (1 << (x - params.left))
          )
            return
          const c = random(5)
          return c < 0.16
            ? "daisy"
            : c < 0.29
              ? "aster"
              : c < 0.37
                ? "sun"
                : c < 0.45
                  ? "tulip"
                  : c < 0.84
                    ? "leaf"
                    : "fern"
        }
        const value = moss[i] * 0.64 + 0.36 * random()
        if (d === 1 && grass) {
          return value < 0.35 ? "pine" : value < 0.49 ? "moss" : value < 0.66 ? "grass" : "meadow"
        }
        if (h <= 2 && d < 3) return value < 0.37 ? "cliff" : value < 0.5 ? "limestone" : "beach"
        const rock =
          0.44 * value +
          0.23 * hash(x, z, 16) +
          0.12 * Math.sin(y * 0.36 + x * 0.071) +
          0.16 * (d < 4 ? 1 : 0.5) +
          0.06 * (y / 90)
        return rock < 0.31 ? "mussel" : rock < 0.45 ? "rock" : rock < 0.64 ? "cliff" : "limestone"
      },
    },
    spray: {
      name: "碎沫",
      preview: "mist",
      apply({ random }) {
        return random() < 0.52 ? "mist" : random(3) < 0.75 ? "falls" : "shallow"
      },
    },
  },
  cameras: [eye("land", "听泉", [-79, 101, 225], [15, 26, -56], 48)],
  build({ params: { trees, bloom }, random, seedFor }) {
    const g = new Frame()
    const roots = new Uint8Array(width * depth)
    const { level, slope, reserve } = survey()
    for (let z = z0 + 11; z < z0 + depth - 13; z += 9)
      for (let x = x0 + 9; x < x0 + width - 13; x += 9) {
        const id = "tree-" + x + "-" + z
        const a = x + Math.round(random(id + "x") * 5),
          b = z + Math.round(random(id + "z") * 5)
        const i = index(a, b),
          y = level[i]
        if (y < 4 || slope[i] > 4 || reserve[i] || random(id) >= trees * 0.84) continue
        const color = random(id + "kind"),
          back = b < -103
        const kind = color < 0.33 ? 3 : back || color < 0.62 ? 0 : color < 0.81 ? 1 : 2
        const high = 7 + Math.round(random(id + "h") * (kind === 3 ? 14 : 7))
        g.add(plant(id, seedFor(id), [a, y, b], high, kind === 3 ? 5 : high - 1, kind))
        for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) roots[index(a + j, b + k)] = 1
      }
    heightTiles(g, bloom, roots)
    falls(g)
    return g.parts
  },
})
