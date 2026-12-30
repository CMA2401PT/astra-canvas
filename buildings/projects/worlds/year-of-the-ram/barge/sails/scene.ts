import { defineBuilding, type Sample } from "astra-canvas"
import { camera, clamp, Workshop } from "../../joinery.ts"
import { enamels } from "../../lacquer.ts"

// 左右舷分别落笔，岸上两个来向看到的都是正读的“福”。
const blessing = [
  ".##....########",
  "..##...........",
  ".......########",
  "#####..##....##",
  "....#..##....##",
  "...##..########",
  "..##...........",
  ".###..#########",
  "####..##..#..##",
  "#.###.##..#..##",
  "..#.#.#########",
  "..#...##..#..##",
  "..#...##..#..##",
  "..#...#########",
  "..#...##.....##",
]
function brush(u: number, v: number) {
  return blessing[v]?.[u] === "#"
}

// 白帆的横枝就着帆骨生长。
const plum = [
  ".........P......",
  ".......pRRR..p..",
  "....p...R*Pr.#..",
  "....#...RRr.##..",
  "..r.###..p..#..P",
  "...RP..##..##...",
  "..RRr...####....",
  ".rR*R.#....##.r.",
  "..rrP##..RP.##..",
  "...#....R*R..##.",
  ".P......pRR...##",
  ".............P.#",
]
const petals: Record<string, string> = {
  "#": "bark",
  R: "red",
  r: "velvet",
  P: "rose",
  p: "pink",
  "*": "lamp",
}

function borders(x: number, y: number, small: boolean) {
  const h = clamp((y - (small ? 23 : 18)) / (small ? 14 : 25))
  const tip = small ? 36.7 + 0.25 * (x + 16) : 40.7 + 0.217 * x
  const lower = small ? 23.2 - 0.08 * (x + 23) : 20.1 - 0.22 * x + 1.35 * ((x - 2) / 14) ** 2
  const t = clamp((y - lower) / (tip - lower))
  const tucks = t * (small ? 4 : 5)
  const flutter = Math.sin(tucks * Math.PI) ** 2
  const left = (small ? -31.1 : -11.7) + (small ? 5.4 : 7.4) * h ** 1.55 - 0.75 * flutter
  const right = (small ? -14.4 : 14.9) + (small ? 1.1 : 2.6) * h + 0.28 * flutter
  const across = (x - left) / (right - left)
  return { tip, lower, left, right, t, tucks, across }
}

function sail({ local: [X, Y, Z], params: { wind, plumSail } }: Sample) {
  const x = Math.floor(X),
    y = Math.floor(Y),
    z = Math.floor(Z)
  const small = !!plumSail
  const { tip, lower, left, right, t, tucks, across } = borders(x, y, small)
  const rim = Math.min(Math.round(tip) - y, y - Math.round(lower), x - Math.round(left), Math.round(right) - x)
  if (rim < 0) return
  const batten = Math.round(tucks),
    rib = Math.abs(tucks - batten) < (small ? 0.143 : 0.11)
  const arch = Math.sin(Math.PI * across) * (0.93 - 0.13 * Math.cos(t * Math.PI * 2))
  const billow = Math.round((small ? 0.72 : 1) * wind * arch)
  const layer = z - billow
  if (Math.abs(layer) > 1) return
  const mast = small ? -18 : 12
  if (x === mast && z === 0) return y % 5 ? "wood" : "ochre"
  if (rim === 0) {
    if (rib || (x + y * 2) % 9 === 0) return "candle"
    return small ? "ochre" : "brass"
  }
  if (small) {
    const blossom = petals[plum[35 - y]?.[x + 30]]
    if (blossom) return blossom
    if (rib && rim < 2) return "ochre"
    return rib ? "sand" : (x + 3 * y) % 11 === 0 ? "candle" : "silk"
  }

  const u = 7 + Math.sign(layer) * (x - 3),
    v = 38 - y
  if (layer && brush(u, v)) return "candle"
  if (layer && (brush(u - 1, v - 1) || brush(u, v - 1))) return "wine"
  const border = Math.min(Math.abs(x - 3), Math.abs(31 - y))
  if (rib && (Math.abs(x - 3) > 8 || Math.abs(31 - y) > 8)) return rim === 1 ? "lamp" : "ochre"
  if (rim === 1) return (x + y) % 6 === 0 ? "lamp" : "wine"
  if ((Math.abs(x - 3) === 10 && y === 31) || (Math.abs(x - 3) === 11 && y === 32)) return "lamp"
  if (rib && border >= 5) return "berry"
  return Math.floor(tucks) % 2 === 0 ? "red" : "velvet"
}

function mast(s: Workshop, name: string, x: number, top: number, span: number, wind: number) {
  s.box(name, "wood", [x, 5, 0], [x, top, 0])
  for (let i = 5; i < top; i += 5) s.box(name + "-brace" + i, "brass", [x, i, 0])
  s.box(name + "-pearl", "candle", [x, top, 0])
  s.box(name + "-crown", "brass", [x, top - 1, 0])
  // 上金下朱两股燕尾，金线上挑。
  for (let i = 1; i <= span; ++i) {
    const z = Math.round(Math.min(1.08, 0.42 * wind) * Math.sin(i * 0.58))
    const prev = Math.round(Math.min(1.08, 0.42 * wind) * Math.sin((i - 1) * 0.58))
    const y = top - 1 - Math.round(0.52 + 0.55 * Math.sin(i * 0.68 - 0.6))
    const h = top - 1 - Math.round(0.52 + 0.55 * Math.sin((i - 1) * 0.68 - 0.6))
    const id = name + "-flag" + i
    s.box(id + "-rod", i % 5 ? "brass" : "candle", [x - i, y, z], [x - i, h, prev])
    if (i < span - 1) s.box(id + "-fold", "red", [x - i, y - 1, z], [x - i, y - 1, prev])
    if (i < span) s.box(id + "-fall", "velvet", [x - i, y - 2, z], [x - i, y - 2, prev])
  }
}

export default defineBuilding({
  name: "双桅 · 福字与红梅",
  namespace: "meiting-sails",
  environment: "ink",
  palette: enamels("bark berry brass candle lamp ochre pink red rose sand silk velvet wine wood"),
  params: { wind: 2.5 },
  normalize({ wind }) {
    return { wind: clamp(wind, 0, 3) }
  },
  fills: {
    silkwork: { name: "五道帆骨 · 双面刺绣", preview: "red", apply: sail },
  },
  build({ params: { wind } }) {
    const s = new Workshop()
    mast(s, "rear", -18, 41, 11, wind)
    mast(s, "main", 12, 47, 15, wind)
    s.box("blossoms", "silkwork", [-32, 22, -1], [-12, 38, 5], { wind, plumSail: 1 })
    s.box("blessing", "silkwork", [-13, 16, -1], [19, 45, 5], { wind, plumSail: 0 })
    return s.parts
  },
  cameras: [
    camera("shore", "水岸", [0, 25, 67], [0, 25, 0], 40, 50),
    camera("pier", "码头", [21, 19, -60], [0, 26, 0], 45),
  ],
})
