import type { Leaf, Node, Point } from "astra-canvas"
import { curve, mix, surface, xyz, type UVH } from "../form.ts"

// 宽袖从掌腕背后翻起。每圈第 4 号点是向前突出的斜襟角。
const lip: UVH[] = [
  [386, 344, 90],
  [381, 355, 107],
  [380, 369, 121],
  [385, 388, 126],
  [394, 403, 126],
  [420, 395, 126],
  [443, 383, 123],
  [453, 369, 114],
  [456, 357, 99],
  [455, 349, 83],
  [440, 346, 65],
  [420, 345, 55],
  [398, 345, 66],
]
const bevel: UVH[] = [
  [385, 344, 84],
  [378, 355, 98],
  [376, 371, 109],
  [378, 394, 109],
  [386, 408, 106],
  [414, 401, 112],
  [442, 388, 115],
  [455, 372, 105],
  [458, 358, 92],
  [456, 350, 77],
  [440, 344, 59],
  [420, 344, 49],
  [397, 344, 60],
]
const bend: UVH[] = [
  [365, 357, 18],
  [364, 366, 27],
  [356, 385, 35],
  [370, 402, 39],
  [381, 408, 41],
  [419, 407, 40],
  [448, 403, 39],
  [464, 392, 35],
  [475, 382, 28],
  [469, 371, 20],
  [443, 369, 7],
  [420, 370, 2],
  [394, 362, 10],
]
const hem: UVH[] = [
  [338, 371, -14],
  [337, 385, 0],
  [331, 412, 16],
  [362, 439, 30],
  [377, 453, 33],
  [414, 449, 35],
  [461, 445, 30],
  [477, 433, 25],
  [492, 412, 12],
  [487, 397, -8],
  [449, 398, -17],
  [420, 403, -20],
  [386, 390, -17],
]

function between(a: UVH, b: UVH, t: number): UVH {
  return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
}

function welt(id: string, name: string, fill: string, ring: UVH[], from: number, to: number, rise = 0): Leaf {
  const points = Array.from({ length: Math.round(12 * (to - from)) + 1 }, (_, i) => {
    const [u, v, h] = curve(ring, from + i / 12, true)
    return xyz(u, Math.min(v, 408.8), h + rise)
  })
  return { id, name, fill, points, kind: "line" }
}

function join(
  id: string,
  name: string,
  fill: string,
  a: UVH[],
  b: UVH[],
  from: number,
  to: number,
  limit = false,
): Leaf {
  return surface(id, name, fill, Math.ceil((to - from) * 6), 2, (s, f) => {
    const t = mix(from, to, s),
      p = curve(a, t, true),
      q = curve(b, t, true)
    const [u, v, h] = between(p, q, f)
    return xyz(u, limit ? Math.min(v, 408.8) : v, h)
  })
}

function jewel(id: string, material: string, w: number, h: number, lift: number): Leaf {
  const u = 393,
    v = 402,
    y = 129
  const p = (x: number, z: number, d: number): Point => xyz(u + x + z * 0.28, v + z - x * 0.29, y + d)
  return {
    kind: "face",
    fill: material,
    name: "袖扣",
    id,
    points: [p(-w, 0, lift), p(0, -h, lift), p(w, 0, lift), p(0, h, lift), p(0, 0, lift + 2)],
    triangles: [
      [0, 1, 4],
      [1, 2, 4],
      [2, 3, 4],
      [3, 0, 4],
    ],
  }
}

// 将袖口的两条细滚边顺着布纹放下去。背光面与领口相交，正面只露一线锡灰色。
function piping(id: string, peak: UVH[], trough: UVH[], bright: string): Node[] {
  const hem = surface(id + "-velvet", "滚边背面", "tone2", 42, 3, (s, t) =>
    xyz(...between(curve(peak, s * 6), curve(trough, s * 6), t)),
  )
  const seam = (suffix: string, tone: string, begin: number, end: number): Leaf => ({
    id: id + suffix,
    name: "细滚边",
    kind: "line",
    fill: tone,
    points: Array.from({ length: 21 }, (_, i) => xyz(...curve(peak, mix(begin, end, i / 20)))),
  })
  return [
    hem,
    seam("-shine", bright, 0, 1.8),
    seam("-steel", "lead", 1.8, 3.63),
    seam("-ink", "charcoal", 3.63, 5.67),
  ]
}

export function cuff(): Node {
  const inside: UVH[] = lip.map((p) => between(p, [419, 374, 83], 0.17))
  const throat: UVH[] = lip.map((p) => between(p, [419, 377, 59], 0.71))
  const seam = lip.map((p, i) => between(p, bevel[i], 0.34))
  const children: Node[] = [
    join("lining", "袖里", "abyss", inside, throat, 0, 13),
    join("lining-turn", "里布翻口", "blueInk", lip, inside, 0, 13),
    join("collar-outer", "袖领外侧", "tone1", bevel, bend, 0, 4, true),
    join("collar-mid", "袖领正面", "tone0", bevel, bend, 4, 7, true),
    join("collar-inner", "袖领内侧", "ink", bevel, bend, 7, 13, true),
    join("bell-outer", "袖身外褶", "tone2", bend, hem, 0, 3),
    join("bell-mid", "袖身前襟", "tone0", bend, hem, 3, 7),
    join("bell-inner", "袖身内褶", "blueInk", bend, hem, 7, 9),
    join("bell-back", "袖身背褶", "abyss", bend, hem, 9, 13),
    join("braid", "牙白包边", "frost", lip, seam, 0, 13, true),
    join("left-facet", "折银外侧", "tone6", seam, bevel, 0, 4, true),
    join("right-facet", "折银内侧", "ash", seam, bevel, 4, 9, true),
    join("back-facet", "折银背侧", "lead", seam, bevel, 9, 13, true),
    welt("inner-edge", "内缘墨线", "abyss", inside, 0, 13),
    welt("outer-edge", "外缘墨线", "abyss", bevel, 0, 13, 0.7),
    welt("brilliant", "银口高光", "frost", lip, 0, 9, 0.48),
    welt("seam", "银口接线", "pewter", seam, 2.25, 6.77, 0.32),
    {
      id: "fold-tip",
      name: "折角",
      kind: "line",
      fill: "charcoal",
      points: [xyz(386, 408, 107), xyz(394, 403, 128)],
    },
    ...piping(
      "piping-out",
      [
        [386, 344, 91],
        [376, 355, 93],
        [365, 375, 71],
        [356, 401, 34],
        [351, 429, 27],
        [352, 457, 25],
        [360, 477, 17],
      ],
      [
        [384, 346, 64],
        [371, 355, 47],
        [359, 375, 39],
        [348, 402, 27],
        [342, 430, 21],
        [347, 458, 21],
        [359, 478, 15],
      ],
      "ash",
    ),
    ...piping(
      "piping-in",
      [
        [455, 349, 86],
        [460, 359, 84],
        [464, 373, 69],
        [466, 397, 34],
        [466, 422, 33],
        [463, 443, 31],
        [455, 474, 14],
      ],
      [
        [456, 350, 78],
        [463, 360, 63],
        [471, 375, 41],
        [479, 399, 28],
        [480, 424, 22],
        [475, 446, 11],
        [456, 474, 12],
      ],
      "silver",
    ),
    jewel("pin-base", "abyss", 5.1, 6.6, -1.4),
    jewel("pin-rim", "frost", 3.8, 5.3, 0.3),
    jewel("pin-setting", "charcoal", 2.7, 4.3, 1.6),
    jewel("pin-stone", "mint", 1.5, 2.7, 3),
  ]
  return { id: "cuff", name: "翻银袖口", kind: "group", children }
}
