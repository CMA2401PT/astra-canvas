import { defineBuilding, type Node, type Sample } from "astra-canvas"
import { box, cells, sit } from "../joinery.ts"
import { festival, timber, stone, tiles } from "../materials.ts"
import lantern from "../lantern/scene.ts"

// “象”的三撇各留一行红纸，因而这一格略长。上下联的四个字仍逐一对齐。
const glyphs: Record<string, string[]> = {
  三: [
    ".#########.",
    "...........",
    "...........",
    "..#######..",
    "...........",
    "...........",
    "###########",
  ],
  阳: [
    "...........",
    "####.######",
    "#..#.#....#",
    "#.#..#....#",
    "##...#....#",
    "#.#..######",
    "#..#.#....#",
    "#..#.#....#",
    "###..#....#",
    "#....#....#",
    "#....######",
    "#..........",
  ],
  开: [
    "...........",
    ".#########.",
    "...#...#...",
    "...#...#...",
    "...#...#...",
    "###########",
    "...#...#...",
    "...#...#...",
    "..#....#...",
    ".#.....#...",
    "#......#...",
  ],
  泰: [
    ".....#.....",
    ".#########.",
    ".....#.....",
    "..#######..",
    "....#......",
    "###########",
    "...#.#.#...",
    ".##..#..##.",
    "#..#.#.#..#",
    "..#..#..#..",
    ".#..##...#.",
  ],
  万: [
    "###########",
    "....#......",
    "....######.",
    "....#....#.",
    "...#.....#.",
    "..#......#.",
    ".#.....###.",
  ],
  象: [
    "....#......",
    "...#####...",
    "..#...#....",
    ".#########.",
    ".#...#...#.",
    ".#########.",
    "...##...#..",
    ".##..#.#...",
    "#..#.##....",
    ".##..#.#...",
    "...#.#..#..",
    "###.##...##",
  ],
  更: [
    "###########",
    ".....#.....",
    ".#########.",
    ".#...#...#.",
    ".#########.",
    ".#...#...#.",
    ".#########.",
    "..#..#.....",
    "...##......",
    "..##.##....",
    "##.....####",
  ],
  新: [
    "..#......##",
    "#####..##..",
    ".#.#...#...",
    "..#....#...",
    "#####..####",
    "..#....#.#.",
    "#####..#.#.",
    "..#....#.#.",
    "#.#.#..#.#.",
    "#.#..##..#.",
    ".##..#...#.",
  ],
}

const scrolls = ["万象更新", "三阳开泰"].map((s) => [...s].flatMap((c) => [...glyphs[c], "..........."]))

// 上联在入街者的右手。反面再排一次，回首读时仍是右起。
function brocade(p: Sample) {
  const [x, y, z] = cells(p)
  const u = Math.abs(x)
  if (y < 3) {
    if (y === 1) return "slate"
    if (u < 7) return (u % 4 === 0 && z) ? "wick" : "ring"
    return
  }
  if (!z) return u === 7 ? "beam" : "plum"
  if (u === 7) return y % 11 === 3 ? "light" : "gold"
  if (y === 3 || y === 50) return "gold"
  if (u > 5 || y > 48) return "crimson"
  const sign = Math.sign(z)
  const ink = scrolls[+(p.params.side * sign > 0)][48 - y][5 + x * sign]
  return ink === "#" ? "light" : "crimson"
}

export default defineBuilding({
  name: "三阳开泰 · 万象更新", namespace: "ram-fair-couplet",
  params: { side: 1 },
  normalize(p) { return { side: p.side > 0 ? 1 : -1 } },
  palette: { ...timber, ...festival, ...tiles, ...stone },
  fills: { brush: { name: "双面描金幡", preview: "crimson", apply: brocade } },
  build({ params }) {
    const parts: Node[] = [
      box("text", "brush", [-7, 1, -1], [7, 50, 1], params),
      box("bar", "beam", [-9, 51, -2], [9, 51, 2]),
      box("tiles", "teal", [-8, 52, -1], [8, 52, 1]),
      box("binding", "gold", [-8, 53, 0], [8, 53, 0]),
      box("peak", "light", [0, 54, 0]),
    ]
    for (const i of [-1, 1]) {
      parts.push(
        box("foot-" + i, "ivory", [-7, 1, 2 * i], [7, 1, 2 * i]),
        box("base-" + i, "marble", [-7, 2, 2 * i], [7, 2, 2 * i]),
        box("cap-" + i, "ridge", [-8, 52, 2 * i], [8, 52, 2 * i]),
        box("horn-" + i, "gold", [i * 9, 52, -2], [i * 9, 52, 2]),
        box("tip-" + i, "gold", [i * 9, 53, -1], [i * 9, 53, 1]),
        box("pin-" + i, "rattan", [i * 9, 54, 0]),
        sit("fringe-" + i, lantern, i * 9, 50, 0, 0, { kind: 1 }),
        box("jack-" + i, "case", [i * 7, 1, -1], [i * 7, 2, 1]),
      )
    }
    return parts
  },
  cameras: [{ id: "ink", name: "金榜", eye: [10, 29, 62], target: [0, 27, 0], fov: 52, rect: [0, 0, 1, 1] }],
})
