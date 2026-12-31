import { patch, type Group, type Leaf, type Point } from "astra-canvas"
import { height, inner, length, station, steps, strip, width } from "./plan.ts"
import { column, cube, line } from "./style.ts"

function sample(n: number, at: (t: number) => Point) {
  return Array.from({ length: n + 1 }, (_, i) => at(i / n))
}

function deck(): Group {
  const parts: Leaf[] = []
  for (let i = 0; i < steps.length - 1; ++i) {
    const [a, top] = steps[i], b = steps[i + 1][0]
    const tile = strip("tread-" + i, "tread", a, b, inner, width, Math.ceil(top) - 3, Math.ceil(top))
    tile.params = { top }
    parts.push(tile)
    const railHeight = Math.ceil(top)
    // 入廊桥留一段净宽，外栏到桥头止。朝阳段只留低矮的白石压边。
    parts.push(strip("inside-" + i, "porcelain", a, b, inner, s => inner(s) + 1.08, railHeight, railHeight + 1))
    for (const [left, right, side] of [[a, Math.min(b, 122.4), "a"], [Math.max(130.5, a), b, "b"]] as const) {
      if (right <= left) continue
      parts.push(strip("outside-" + side + i, a < 29 ? "snow" : "porcelain",
        left, right, width - 1.08, width, railHeight, railHeight + 1))
    }
  }
  return { id: "path", name: "半砖折返坡", kind: "group", children: parts }
}

function bridge(): Group {
  const parts: Leaf[] = [
    cube("bridge-deck", "tile", [-33, 0.5, 0.5], [12, 1, 7]),
    cube("bridge-stone", "bone", [-33, -0.5, 0.5], [12, 1, 7]),
    cube("bridge-underside", "shadow", [-33, -1.5, 0.5], [12, 1, 5]),
  ]
  for (const side of [-1, 1]) {
    const z = 0.5 + 3 * side
    parts.push(
      cube("bridge-trim-" + side, "gilt", [-35, -0.5, z], [8, 1, 1]),
      cube("bridge-rail-" + side, "porcelain", [-35.5, 1.5, z], [7, 1, 1]),
      cube("bridge-cap-" + side, "brass", [-38.5, 1.5, z], [1, 1, 1]),
      line("bridge-brace-" + side, "brass", [[-38.5, -1, z], [-34, -2, z], [-31, -5, z]], 0.68),
    )
  }
  return { id: "pont", name: "云岸入口", kind: "group", children: parts }
}

function foundations(): Group {
  const parts: Leaf[] = []
  // 双列拱脚在转角各有自己的跨长。圆弧的两端随两座桥墩的高度走。
  const bays = 22, pitch = length / bays
  for (let i = 0; i < bays; ++i) {
    const start = i * pitch
    for (const side of [-1, 1]) {
      const name = (side > 0 ? "outer-" : "inner-") + i
      const d = 3 * side
      const y0 = height(start) - 3.3
      const [x, , z] = station(start, d, 0)
      const base = -8.6 + 0.9 * Math.cos(i * 1.7)
      parts.push(
        column("pillar-" + name, "colonnade", x, z, base, y0 + 1.5, 1.01),
        column("foot-" + name, "shadow", x, z, base + 0.7, base + 1.8, 1.52),
        column("neck-" + name, "bone", x, z, y0 - 0.6, y0 + 0.6, 1.55),
        line("arch-" + name, "porcelain", sample(14, t => {
          const s = start + t * pitch
          return station(s, d, height(s) - 6 + 3.25 * Math.sqrt(4 * t * (1 - t)))
        }), 0.91),
        line("gilding-" + name, "brass", sample(14, t => {
          const s = start + t * pitch
          return station(s, 3.6 * side, height(s) - 6.25 + 3.1 * Math.sqrt(4 * t * (1 - t)))
        }), 0.64),
      )
    }
    parts.push(line("lintel-" + i, "shadow", [station(start, -3, height(start) - 3), station(start, 3, height(start) - 3)], 1))
  }
  return { id: "viaduct", name: "双券桥基", kind: "group", children: parts }
}

function gallery(): Group {
  const parts: Leaf[] = []
  // 外檐在云里，内檐向天井。铜拱肋覆着瓷片，回头看时能看到淡蓝的肋底。
  const first = 117, bays = 7, pitch = 8
  const yAt = (d: number) => 7.5 + 3.2 * Math.sqrt(Math.max(0, 1 - (d / 5) ** 2))
  for (let i = 0; i <= bays; ++i) {
    const s = first + pitch * i
    for (const side of [-1, 1]) {
      const d = side * 4, [x, , z] = station(s, d, 0)
      const id = (side < 0 ? "well-" : "sea-") + i
      parts.push(
        column("col-" + id, "colonnade", x, z, 1, 8.5, 0.89),
        column("base-" + id, "bone", x, z, 1, 2.2, 1.37),
        column("cap-" + id, "porcelain", x, z, 6, 7.3, 1.47),
        column("metal-" + id, "gilt", x, z, 7.3, 8.1, 1.32),
      )
      if (i === bays) continue
      const arch = (t: number) => 4.9 + 3.3 * Math.sqrt(4 * t * (1 - t))
      parts.push(
        line("opening-" + id, "porcelain",
          sample(15, t => station(s + pitch * t, d, arch(t))), 0.94),
        line("opening-edge-" + id, "brass",
          sample(15, t => station(s + pitch * t, d - side * 0.48, arch(t) - 0.33)), 0.61),
        line("fascia-" + id, "deep", sample(10, t => station(s + pitch * t, d, 8.7)), 0.85),
        line("cornice-" + id, "gilt", sample(10, t => station(s + pitch * t, 4.75 * side, 8.65)), 0.72),
      )
    }
    parts.push(line("vault-rib-" + i, "deep", sample(18, t => {
      const d = 9 * t - 4.5
      return station(s, d, yAt(d) - 0.68)
    }), 1.01))
    parts.push(line("vault-strip-" + i, "gilt", sample(18, t => {
      const d = 8 * t - 4
      return station(s, d, yAt(d) - 1.36)
    }), 0.74))
    if (i === bays) continue
    // 柱距为八，弯廊中间的截面随弧线抬出一个弦高。
    parts.push({
      id: "vault-" + i,
      fill: "shadow",
      ...patch([s, s + 4, s + 8].map((u, j) => {
        const d = j === 1 ? 0.41 : 0
        return [station(u, -5 + d, 8), station(u, -3 + d, 11.7), station(u, 3 + d, 11.7), station(u, 5 + d, 8)]
      }), { thickness: 1.3, steps: [5, 9] }),
    })
    parts.push(
      line("crest-" + i, "gilt", sample(9, t => station(s + t * 8, 0, 11.1)), 0.7),
      line("sconce-stem-" + i, "brass", [station(s + 4, -3.9, 7), station(s + 4, -3.9, 5)], 0.75),
      column("lantern-" + i, "lamp", station(s + 4, -3.9, 0)[0], station(s + 4, -3.9, 0)[2], 3.6, 5.6, 0.95),
      column("peg-" + i, "brass", station(s + 4, -3.9, 0)[0], station(s + 4, -3.9, 0)[2], 2.8, 3.6, 0.88),
      column("sconce-" + i, "light", station(s + 4, -3.9, 0)[0], station(s + 4, -3.9, 0)[2], 4, 5, 0.84),
    )
  }
  return { id: "vault", name: "鸽蓝半埋廊", kind: "group", children: parts }
}

function sails(): Group {
  const parts: Leaf[] = []
  // 归途的三页薄篷。每页背部开口，让视线重新回到云上。
  for (let i = 0; i < 3; i++) {
    const s = 48 + i * 12, base = height(s)
    const a = s + 0.2, b = s + 11.2
    const controls = [a, s + 4.8, b].map((u, j) => {
      const h = base + (j === 1 ? 7 : 5.5)
      return [station(u, -4, h - 1.1), station(u, -2, h + 4.9), station(u, 2, h + 2), station(u, 5.5, h + (j === 2 ? 6.7 : 2.2))]
    })
    parts.push({ id: "sail-" + i, fill: "snow", ...patch(controls, { thickness: 1.07, steps: [7, 9] }) })
    for (const j of [0, 2]) {
      const u = [a, 0, b][j]
      const d = j === 0 ? -3.8 : 3.9
      const [x, , z] = station(u, d, 0)
      const top = base + (j === 0 ? 4.9 : 11.4)
      parts.push(
        column("pole-" + i + "-" + j, "colonnade", x, z, height(u), top, 0.84),
        column("knot-" + i + "-" + j, "gilt", x, z, top - 0.5, top + 0.6, 1),
        line("sheet-" + i + "-" + j, "gilt", sample(12, t => {
          const w = [Math.pow(1 - t, 3), 3 * t * (1 - t) ** 2, 3 * t ** 2 * (1 - t), t ** 3]
          const at = (k: number) => controls[j].reduce((v, p, a) => v + p[k] * w[a], 0)
          return [at(0), at(1), at(2)]
        }), 0.65),
      )
    }
    parts.push(
      line("strut-" + i, "brass", [station(a, -3.8, base + 3), station(a, -2, base + 6),
        station(a + 2, 2, base + 7)], 0.74),
      line("brace-" + i, "brass", [station(b, 3.9, base + 5), station(b, 2, base + 7),
        station(b, -1.5, base + 7)], 0.72),
    )
    parts.push(line("bright-edge-" + i, "sunlit", sample(8, t => station(a + (b - a) * t, 5.55,
      (1 - t) ** 2 * controls[0][3][1] + 2 * t * (1 - t) * controls[1][3][1] + t ** 2 * controls[2][3][1])), 0.64))
  }
  parts.push(line("return-thread", "ribbon", sample(60, t => {
    const s = 39 + 60 * t
    return station(s, 4.4, height(s) + 0.93)
  }), 0.64))
  return { id: "awnings", name: "三页风帆", kind: "group", children: parts }
}

export function arcade() {
  return [foundations(), deck(), bridge(), gallery(), sails()]
}
