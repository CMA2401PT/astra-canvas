import { defineBuilding, type Point } from "astra-canvas"
import { paint, ceramic, indigo, library, lights, garden } from "../paints.ts"
import { Frame, clamp, eye, gallery, radial, steps, tau } from "../shape.ts"
import { desk, flowerBed, lamp, reading, trim } from "../reading.ts"
import { plant } from "../tree/scene.ts"

function dome(g: Frame, r: number, h: number, high: boolean) {
  const spring = Math.round(h * 0.42),
    crown = Math.round(h * 0.88)
  const bays = high ? 16 : 20
  const at = (a: number, t: number, p = 0): Point => {
    const q = Math.PI * 0.5 * t
    const d = (0.22 + 0.78 * Math.cos(q)) * r
    return radial([0, spring + (crown - spring) * Math.sin(q), 0], d + p, a)
  }
  g.disc("plinth", "pavement", [0, -1, 0], r + 1)
  for (let i = 0; i < bays; i++) {
    const a = (i * tau) / bays,
      b = ((i + 1) * tau) / bays
    const pane = g.group("pane-" + i, "天窗")
    const x = r * Math.sin(a),
      z = r * Math.cos(a)
    pane.skin("wall", i % 4 === 1 ? "aqua" : "clear", 2, 1, (u, t) =>
      radial([0, t * spring, 0], r, a + u * (b - a)),
    )
    pane.skin("dome", i % 3 ? "glass" : "aqua", 2, 9, (u, v) => at(a + u * (b - a), v))
    pane.disc("column", "rim", [x, 0, z], 0.94, spring + 1)
    pane.disc("shaft", "ivory", [x, 0, z], 1.57, 4, 1.13)
    pane.disc("cap", "gold", [x, spring - 1, z], 1.4, 2)
    pane.line(
      "mullion",
      "brass",
      steps(11, (t) => at(a, t)),
      0.86,
    )
    pane.line(
      "flashing",
      "gold",
      steps(11, (t) => at(a, t, 0.64)),
    )
    if (!(i % 2)) {
      pane.bulb("lamp", "lamp", [x, spring - 2, z], [0.98, 0.96, 0.96])
      const block = radial([0, 0, 0], r - 0.2, a)
      pane.disc("base", "ivory", block, 1.56, 1)
    }
  }
  for (const t of [0, 0.29, 0.56, 0.82, 1]) {
    g.line(
      "tire-" + Math.round(t * 100),
      t === 0 ? "ivory" : "rim",
      steps(bays * 2, (a) => at(tau * a, t)),
      t === 0 ? 1.08 : 0,
    )
  }
  g.arc("stripe", "gold", [0, spring + 1, 0], r)
  g.arc("sill", "ivory", [0, 1, 0], r)
  g.arc("crossbar", "rim", [0, spring * 0.54, 0], r)
  g.disc("crown", "gold", [0, crown, 0], r * 0.23, 1)
  g.disc("light", "lamp", [0, crown + 1, 0], r * 0.14, 2)
  if (high) {
    const radius = r * 0.27
    g.bulb("skylight", "glass", [0, crown + 3, 0], [radius, radius, radius])
    g.arc("band", "gold", [0, crown + 3, 0], radius)
    for (let i = 0; i < 8; i++) {
      g.line(
        "rib-" + i,
        "rim",
        steps(7, (t) =>
          radial(
            [0, crown + 3 + radius * Math.sin(t * tau * 0.25), 0],
            radius * Math.cos(t * tau * 0.25),
            (i * tau) / 8,
          ),
        ),
      )
    }
    g.disc("finial", "honey", [0, crown + radius + 3, 0], 0.88, 3)
  }
  // 四向拱廊，敞开入口让外桥和花房在同一标高衔接。
  for (let j = 0; j < 4; j++) {
    const side = g.group("entry-" + j, "观叶门", [0, 0, 0], 90 * j)
    side.box("cut", "air", [-3, 0, r - 3], [3, 7, r + 2])
    side.line(
      "arch",
      "gold",
      steps(13, (t) => [4 * Math.cos(t * Math.PI), 5 + 4 * Math.sin(t * Math.PI), r]),
    )
    for (const s of [-1, 1]) {
      side.box("pier-" + s, "ivory", [4 * s, 0, r], [4 * s, 5, r])
      side.box("lamp-" + s, "lamp", [4 * s, 4, r + 1])
    }
  }
}

function nave(g: Frame, half: number, length: number) {
  const at = (u: number, t: number): Point => [
    half * Math.cos(Math.PI * u),
    7 + half * Math.sin(Math.PI * u),
    length * t,
  ]
  g.skin("crown", "aqua", 12, 1, at)
  g.box("path", "pavement", [-half, -1, 0], [half, -1, length])
  for (const s of [-1, 1]) {
    g.box("pane-" + s, "clear", [s * half, 0, 1], [s * half, 7, length])
    g.box("band-" + s, "rim", [s * half, 0, 1], [s * half, 1, length])
    g.box("tie-" + s, "gold", [s * half, 7, 1], [s * half, 7, length])
  }
  for (let j = 0; j < 4; j++) {
    const t = j / 3,
      z = t * length
    g.line(
      "arc-" + j,
      j === 3 ? "gold" : "rim",
      steps(14, (u) => at(u, t)),
      j === 3 ? 1.13 : 0,
    )
    for (const s of [-1, 1]) {
      g.disc("stanchion-" + s + "-" + j, "gold", [s * half, 0, z], 0.97, 8)
      g.disc("base-" + s + "-" + j, "ivory", [s * half, 0, z], 1.34, 3, 0.99)
    }
  }
  for (const s of [-1, 1]) {
    flowerBed(g.group("bed-" + s, "滴灌香草", [s * (half - 2), 0, length - 4], 90), [0, 0, 0], 2, s === 1 ? 1 : 2)
    g.box("chandelier-" + s, "honey", [s * (half - 1), 6, length])
  }
}

export default defineBuilding({
  name: "晴窗 · 海上植物馆",
  namespace: "rookery-botany",
  environment: "coast",
  seed: 3310,
  params: { radius: 21, rise: 32, high: 0 },
  normalize: (p) => ({
    radius: Math.round(clamp(p.radius, 17, 24)),
    rise: Math.round(clamp(p.rise, 28, 39)),
    high: +(p.high > 0.5),
  }),
  palette: paint(ceramic, indigo, library, lights, garden, "glass clear aqua"),
  fills: trim,
  cameras: gallery(
    eye("glass", "书与树", [-51, 31, 94], [0, 12, 0], 38),
    eye("house", "琥珀午后", [2, 5, 7], [-2, 8, -9], 83),
  ),
  build({ params: { radius: r, rise: h, high }, seedFor }) {
    const g = new Frame()
    const z = high ? 0 : -5
    const greenhouse = g.group("main", "育苗室", [0, 0, z])
    dome(greenhouse, r, h, high > 0)
    if (!high) {
      for (const d of [-1, 1]) {
        const x = d * 8
        nave(g.group("porch-" + d, "夏日暖廊", [x, 0, r - 13]), 8, 15)
        g.box("pass-" + d, "air", [x - 2, 0, r - 11], [x + 2, 6, r - 3])
      }
    }
    // 主树偏向窗边，四面入口的十字通道可穿过。
    const cx = high ? 6 : -7,
      cz = -5
    greenhouse.disc("root", "ivory", [cx, 0, cz], 4.56, 2)
    greenhouse.arc("trim", "rim", [cx, 1, cz], 4.56)
    greenhouse.disc("grass", "grass", [cx, 1, cz], 3.87)
    greenhouse.add(plant("tree", seedFor("grove"), [cx, 2, cz], Math.floor(h * 0.58), 14, high ? 2 : 0))
    for (const s of [-1, 1]) {
      const x = s * 8
      const bed = greenhouse.group("row-" + s, "培育台", [x, 0, 7], s * 27)
      for (const b of [0, 1]) {
        flowerBed(bed.group("patch-" + b, "插花", [0, 0, b * 4]), [0, 0, 0], 3, b)
        bed.box("rim-" + b, "rim", [-4, 0, b * 4 + 1], [4, 0, b * 4 + 1])
        bed.box("water-" + b, "aqua", [-3, 0, b * 4 - 1], [3, 0, b * 4 - 1])
      }
      lamp(greenhouse.group("torch-" + s, "园灯"), [s * 14, 0, 9], 4)
    }
    reading(greenhouse.group("desk", "辨叶图谱", [-cx, 0, -7]), 4, 4, 5)
    desk(greenhouse.group("table", "分枝台", [-cx, 0, -1]), 2)
    for (let i = 0; i < 6; i++) {
      const [x, , y] = radial([0, 0, 0], r * 0.72, (i * tau) / 6 + tau / 12)
      greenhouse.box("pull-" + i, "cane", [x, 11, y], [x, Math.round(h * 0.75), y])
      greenhouse.disc("pot-" + i, "rim", [x, 10, y], 1.77, 1)
      greenhouse.bulb("flowers-" + i, "blossom", [x, 11, y], [1.92, 1.42, 1.92], { tone: i % 3 })
      greenhouse.line("shoot-" + i, "vines", [
        [x + 1, 11, y + 1],
        [x + 1, 8, y + 1],
      ])
    }
    return g.parts
  },
})
