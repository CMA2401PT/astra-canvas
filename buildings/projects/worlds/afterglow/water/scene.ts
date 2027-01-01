import { defineBuilding, type Fill, type Palette, type Point } from "astra-canvas"
import { Joinery, clamp, grain, lens, swatch, tau, wave } from "@/shared/lib/joinery.ts"
import { mist } from "@/shared/lib/sparse-grid.ts"
import { land } from "../ridge/mass.ts"
import { shore, thrower } from "../stations.ts"
import fleet from "./fleet/scene.ts"

const dyes = [
  "#061c3c",
  "#082a4b",
  "#0c375f",
  "#0a426d",
  "#0b4c79",
  "#145988",
  "#156896",
  "#197aa5",
  "#2388b4",
  "#3198b8",
  "#4db1c4",
  "#74ccd0",
  "#8ae2dd",
  "#b4f1ec",
  "#e5feff",
]
const palette: Palette = Object.fromEntries(
  dyes.map((color, i) => [
    "t" + i,
    swatch(
      "近岸水色 " + i,
      color,
      0.09,
      "water",
      i > 10 ? 0.16 : 0,
      i >= 9 ? { opacity: Number((0.94 - (i - 9) * 0.03).toFixed(2)) } : {},
    ),
  ]),
)

const mirror: Fill = {
  name: "海上的字粒",
  preview: "t5",
  apply({ local: [x, ly, z], seed, random }) {
    const y = Math.floor(ly)
    const r = (x / 723) ** 4 + ((z + 22) / 505) ** 4
    const e = r + 0.016 * mist(x / 22, z / 19, 23) + 0.03 * (random(9) - 0.5)
    if (e > 1.015 || land(x, z) || y > -1) return

    const eddy = mist(x / 64, z / 68, 34) + 0.5 * mist(x / 28, z / 20, 34)
    const X = x + eddy * 9,
      Z = z + eddy * 2.3
    const quay = Math.min(
      Math.hypot((X - 13) / 190, (Z + 5) / 97),
      Math.hypot((X - shore[0]) / 42, (Z - shore[2]) / 41),
      Math.hypot((X - thrower[0]) / 46, (Z - thrower[2]) / 35),
      Math.hypot((X + 478) / 201, (Z - 20) / 198),
      Math.hypot((X - 454) / 175, (Z + 27) / 197),
    )
    const shallow = clamp(1 - (quay - 0.93) * 2.68)

    // 近岸半透明浅海与外海渐隐边缘砌出真实多格厚度；外缘向字粒散落处自然削薄收束
    if (y < -1) {
      const inHarbor = shallow > 0.08 && y >= -4
      const inRimShelf = e > 0.82 && e < 0.985 && y >= -1 - Math.round((0.99 - e) * 22)
      if (!inHarbor && !inRimShelf) return
      if (inHarbor && y === -4) return "t1"
      const depthIdx = clamp(Math.round(2 + shallow * 6 - (-1 - y) * 2.2), 0, 9)
      return "t" + depthIdx
    }

    const dune = mist(X / 156, Z / 94, 28) * 1.15 + mist(X / 67, Z / 65, 10) * 0.67
    const ink = wave(X / 14, Z * 0.71, seed)
    const crest = wave(x / 5 + 3 * eddy, z * 1.1, seed + 4)
    const wake = wave(x / 43, z * 0.18, 44)
    const rim = clamp((e - 0.78) * 4.35)
    const current = Math.sin((Z + Math.sin(X * 0.043) * 5 + 18 * eddy) * 0.32)
    const sparkle = crest * 0.44 + ink * 0.56
    if (rim > 0.19 && random(21) < rim * rim * 0.27) return random() > 0.92 ? "star" : "bit"
    if (sparkle > 0.856 && (wake > 0.7 || current > 0.63)) return "star"
    if (quay > 0.92 && quay < 1.17 && current > 0.93 && ink + crest > 1.32) return "t14"
    const v = 1.02 + ink * 2.28 + crest * 1.32 + wake * 2.02 + dune * 1.25 + 0.4 * current + 4.34 * shallow + 3.4 * rim
    return "t" + clamp(Math.round(v), 0, 13)
  },
}

export default defineBuilding({
  namespace: "first-sea",
  name: "随机之海",
  seed: 240,
  environment: "ink",
  palette: {
    ...palette,
    bit: swatch("尚未说出", "#268afb", 0.08, "water", 0.41),
    star: swatch("字粒", "#98f6ff", 0, undefined, 0.98),
  },
  fills: { mirror },
  build({ place, random }) {
    const g = new Joinery()
    g.box("bay", "mirror", [0, -2, -22], [1476, 4, 1036])
    // 水沿分解成离散的格点。越靠外越疏，像一行还没有写完的字。
    for (let i = 0; i < 2200; i++) {
      const t = random("arc" + i) * tau,
        scatter = random("scatter" + i)
      const r = 0.987 + 0.053 * scatter
      const sign = (n: number) => Math.sign(n) * Math.sqrt(Math.abs(n))
      const x = 723 * sign(Math.cos(t)) * r,
        z = -22 + 505 * sign(Math.sin(t)) * r
      const y = (random("height" + i) - 0.57) * (7 + scatter * scatter * 53)
      const s = grain(i, 34, 209) < 0.89 ? 1 : 2
      const pos: Point = [Math.floor(x) + s / 2, Math.floor(y) + s / 2, Math.floor(z) + s / 2]
      g.box("drop-" + i, i % 8 === 0 ? "star" : i % 3 === 1 ? "bit" : "t" + (i % 9), pos, [s, s, s])
    }
    return [...g.parts, place("ships", fleet)]
  },
  cameras: [lens("coastline", "山海之间", [0, 443, 901], [1, 0, 4], 51), ...fleet.cameras!],
})
