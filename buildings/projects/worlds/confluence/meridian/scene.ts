import { defineBuilding } from "astra-canvas"
import { Joinery, roundTrip } from "../craft.ts"
import { palette } from "./palette.ts"
import { relief } from "./relief.ts"

// An alcove in the hollow solar shell. The plate is sampled from this world,
// with the sun left out, so changing the plate does not require infinite recursion.
export default defineBuilding({
  name: "日心室 · 藏在光里的世界",
  namespace: "little-orrery",
  palette,
  fills: {
    drawing: {
      name: "缩景",
      preview: "minid",
      apply({ local: [x, y, z] }) {
        const k = relief[Math.floor(y) - 2][Math.floor(z) + 11][Math.floor(x) + 17]
        return k === "." ? undefined : "mini" + k
      },
    },
    chart: {
      name: "星图地板",
      preview: "board",
      apply({ local: [x, y, z] }) {
        const r = Math.hypot(x - 0.5, z - 0.5)
        if (y < -1) return "board"
        const theta = Math.atan2(z - 0.5, x - 0.5)
        if (r > 23) return "gilt"
        if (r > 21.8 && Math.cos(25 * theta) > 0.75) return "hot"
        if ((r > 20 && r < 21) || Math.cos(theta * 12) > 0.991) return "gold"
        return r > 17 ? "sea" : "board"
      },
    },
  },
  build() {
    const p = new Joinery()
    p.parts.push({
      id: "dial",
      kind: "cylinder",
      center: [0.5, -1.5, 0.5],
      radius: 24.2,
      height: 3,
      fill: "chart",
    })
    p.stone("navel", "board", [0.5, -4, 0.5], [21, 4, 21])
    p.beam("table", "desk", [-16, 0, -10], [16, 0, 8])
    p.beam("frame", "gilt", [-18, 1, -12], [18, 1, 10])
    p.beam("edge", "sea", [-17, 1, -11], [17, 1, 9])
    p.parts.push({ id: "world", kind: "box", center: [0.5, 8, -0.5], size: [35, 12, 21], fill: "drawing" })
    for (const s of [-1, 1]) {
      p.beam("rim" + s, "gold", [-18, 2, -1 + 11 * s], [18, 2, -1 + 11 * s])
      p.beam("rail" + s, "gold", [18 * s, 2, -12], [18 * s, 2, 10])
      p.beam("drawer" + s, "desk", [10 * s, 0, 9], [10 * s, 0, 10])
      p.beam("knob" + s, "lamp", [10 * s, 0, 11])
    }
    for (const [i, t] of roundTrip(25).slice(0, -1).entries()) {
      const x = Math.round(23 * Math.cos(t)),
        z = Math.round(23 * Math.sin(t))
      p.beam("light" + i, "lamp", [x, 0, z])
      const pt = (r: number) => [0.5 + r * Math.cos(t), 0.5 + r * Math.sin(t)] as const
      const [a, b] = pt(25.2)
      if (i % 2 === 0) {
        p.rod(
          "post" + i,
          "gilt",
          [
            [a, 0, b],
            [a, 9, b],
          ],
          1.04,
        )
        p.stone("sphere" + i, "hot", [a, 9, b], [1.46, 1.46, 1.46])
        p.rod(
          "curve" + i,
          "gold",
          [
            [a, 9, b],
            [a, 13, b],
            [0.5 + x * 0.68, 24, 0.5 + z * 0.68],
            [0.5 + x * 0.44, 29, 0.5 + z * 0.44],
          ],
          0.78,
          true,
        )
      }
    }
    for (const [i, [y, r]] of [
      [2, 25],
      [8, 25],
      [10, 25],
      [24, 16],
      [28, 12],
    ].entries())
      p.parts.push({
        id: "atlas" + i,
        kind: "ring",
        center: [0.5, y + 0.5, 0.5],
        tube: 0.84,
        radius: r,
        fill: i % 2 ? "gold" : "board",
      })
    // Shelves leave the southern viewing balcony clear.
    for (let i = -8; i <= 8; i++) {
      const x = i * 2,
        z = Math.round(-Math.sqrt(23 ** 2 - x ** 2))
      p.beam("book" + i, "books", [x, 0, z], [x + 1, 6, z])
      p.beam("sill" + i, "desk", [x, 7, z], [x + 1, 7, z])
      if (!(i % 2)) p.beam("reading" + i, "lamp", [x, 6, z + 1])
    }
    p.beam("staff", "gold", [0, 15, -10], [0, 26, -10])
    p.stone("tiny-sun", "hot", [0.5, 14, -9.5], [2.2, 2.2, 2.2])
    p.parts.push({
      id: "tiny-hour",
      kind: "ring",
      center: [0, 0, 0],
      radius: 4,
      tube: 0.66,
      fill: "gold",
      transform: { translate: [0.5, 14.5, -9.5], rotate: [79, 15, -14] },
    })
    return p.parts
  },
  environment: "ink",
  cameras: [
    { id: "at-the-table", name: "第 25 小时", eye: [4, 13, 25], target: [0, 6, 0], fov: 50, rect: [0, 0, 1, 1] },
  ],
})
