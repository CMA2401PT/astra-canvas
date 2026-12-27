import { Form, abs, sq, cos, smooth, bell, sin, max } from "../atelier.ts"
import { screen, tone } from "./enamel.ts"
import { fall, silver, sweep, type Layer, type Wash } from "./strand.ts"

function cap(g: Form) {
  // 后脑沿中分缝分向两侧，白发在耳后卷入深色的里层。
  const wash: Wash = ({ side: s, width: w, edge, height: z, t }, u, v) => {
    if (edge < 2.15 || t < 0.006) return "key"
    const k = abs(s)
    const offset = abs(u - 835)
    const arc = v - 68 + 0.12 * offset - 0.0062 * sq(offset)
    const seam = 2 + sq(v - 68) * 0.0028
    if (z < 0) return tone(2.38 + 5 * k + 3 * bell(k, 0.77, 0.064) + (screen(u, v, 0.44, 6) ? -2.1 : 1.2))
    let shade = 14.6 - 3.1 * sq(k) - 2.5 * smooth(0.17, 0.41, t) - 5 * smooth(0.27, 0.55, t)
    if (z < 0.22) shade -= 4
    if (offset < seam && v < 142) shade -= 1.86
    if (arc < 45) {
      shade += smooth(1, 5, arc) * 0.77
      const y = arc - 0.02 * offset
      if (y < 1) shade -= 4
      if (y > 1 && y < 3) shade += 1.8
      if (abs(y - 11) < 1.1 || abs(y - 26) < 0.95 || abs(y - 33) < 0.75) shade -= 3.04
      if (abs(y - 13) < 1 || abs(y - 28) < 1.5) shade += 1.53
      shade -= 0.9 * cos(0.84 * (y + 1))
      if (offset < 45) shade -= screen(u, v, 0.42, 5) ? 1.6 : 0
    }
    if (w > 5 && edge < 5.46) shade -= 4.5
    if (edge > 5.46 && edge < 7.24) shade += 1.75
    return tone(shade)
  }
  fall(
    g,
    "helmet",
    [
      [68, 833, 841, 108, 2, 0],
      [69, 820, 860, 108, 10, -1],
      [76, 792, 886, 105, 33, -1],
      [92, 763, 914, 104, 57, -1],
      [120, 737, 940, 100, 79, -1],
      [150, 715, 958, 95, 93, -2],
      [202, 698, 979, 91, 95, 0],
      [233, 694, 984, 78, 90, 1],
      [276, 696, 981, 69, 83, 2],
      [314, 711, 967, 56, 62, 0],
      [362, 744, 932, 48, 50, 1],
      [409, 783, 892, 45, 31, 0],
      [423, 824, 852, 44, 12, 1],
    ],
    wash,
    "后髻 · 中分与月轮",
    64,
  )
}

// [纵坐标, 左右轮廓, 脊线进深, 半厚, 截面高差的一半]。
// 两侧有微小的转头差，垂至下颌时发梢一长一短。
function side(g: Form, mirror: boolean) {
  const tag = mirror ? "r" : "l"
  const sign = mirror ? -1 : 1
  const flip = (points: Layer[], axis = 837, shift = 0): Layer[] =>
    mirror
      ? points.map(([v, l, r, h, d, e]) => {
          const s = smooth(135, 311, v),
            m = 2 * axis + s * 3
          return [v + s * shift, m - r, m - l, h + sin(s * 4), d, -e]
        })
      : points
  const white = (k: number, base = 15.7, weight = 1.35) => silver({ pattern: k, base, weight, mirror: sign })
  const outline = white(4, 15.65, 1.43)
  // 太阳穴外层，前缘位于鬓饰之后。圆拱式分缝逐级变尖。
  fall(
    g,
    tag + "-temple",
    flip(
      [
        [113, 806, 815, 170, 6, 2],
        [119, 784, 830, 173, 13, 7],
        [128, 766, 836, 171, 24, 10],
        [132, 759, 831, 171, 25, 12],
        [137, 752, 817, 172, 25, 12],
        [150, 740, 793, 175, 23, 11],
        [172, 725, 774, 175, 23, 11],
        [199, 714, 762, 169, 23, 9],
        [233, 708, 751, 167, 21, 10],
        [266, 708, 744, 167, 22, 8],
        [294, 715, 745, 162, 22, 8],
        [316, 723, 746, 161, 20, 7],
        [339, 733, 752, 153, 18, 3],
        [355, 747, 759, 147, 11, 2],
        [366, 764, 771, 148, 6, 2],
        [373, 776, 777, 151, 0.75, 0],
      ],
      836.2,
      -3,
    ),
    ({ t, side, height, width, edge }, u, v, h) => {
      const k = sign * side
      if (edge < 1.55 && v > 132) return "key"
      if (edge < 0.94 && v < 132 && h > 178) return "grey"
      if (height < 0.55) return outline({ t, side, height, width, edge }, u, v, h)
      const line = 0.54 * cos(t * 5 + 0.75)
      if (abs(k - line - 0.18) * width < 0.6 && v > 167 && v < 327 && h > 169) return v < 238 ? "plaster" : "pewter"
      if (abs(k - line - 0.31) * width < 0.73 && v < 320) return "snow"
      const a = sin((k + 0.16 * sin(t * 6)) * 49)
      return tone(15.5 - 2 * k * k + 0.55 * a - (screen(u, v, 0.29, 6) ? 0.96 : 0))
    },
    "顺着颊面下弯的鬓发",
  )
  const soft = white(-0.8, 15.5, 1.04)
  fall(
    g,
    tag + "-fringe",
    flip(
      [
        [137, 826, 834, 189, 5, 1],
        [140, 808, 837, 193, 13, 4],
        [146, 794, 837, 196, 17, 6],
        [162, 780, 823, 196, 23, 6],
        [184, 765, 811, 198, 24, 7],
        [210, 755, 801, 201, 22, 6],
        [230, 750, 795, 198, 23, 9],
        [248, 748, 786, 195, 20, 8],
        [269, 747, 768, 188, 16, 6],
        [281, 748, 758, 185, 10, 5],
        [290, 749.3, 750, 182, 1, 0],
      ],
      835.9,
      -1,
    ),
    (b, u, v, h) => {
      if (b.edge < 0.93 && b.t > 0.28) return "key"
      const a = sign * b.side
      if (b.height > 0.2 && v < 215 && a > 0.25 && b.edge < 3) return "under"
      if (b.height > 0.51 && v < 192 && abs(a) < 0.6) return screen(u, v, 0.28, 6) ? "milk" : "cream"
      return soft(b, u, v, h)
    },
    "掠过眉梢的银发",
  )
  fall(
    g,
    tag + "-filament",
    flip(
      [
        [205, 790, 795, 199, 4, 1],
        [231, 784, 795, 202, 9, 1],
        [253, 778, 786, 200, 8, 2],
        [273, 773, 777, 197, 5, 0],
        [292, 768, 769, 191, 2, 1],
        [298, 764.3, 765, 186, 0.8, 0],
      ],
      836.2,
      -1,
    ),
    white(1, 15.3, 0.76),
    "眉间细缕",
    26,
  )
  fall(
    g,
    tag + "-cheek",
    flip(
      [
        [208, 720, 744, 156, 16, 5],
        [249, 712, 747, 170, 28, 6],
        [275, 715, 747, 176, 26, 6],
        [297, 721, 750, 176, 24, 5],
        [313, 729, 754, 174, 22, 4],
        [328, 741, 760, 170, 16, 3],
        [340, 755, 769, 169, 12, 2],
        [348, 768, 777, 169, 7, 2],
        [352, 781.5, 782.3, 170, 0.5, 0],
      ],
      837.5,
      -2,
    ),
    (b, u, v, h) => {
      if (v < 276 && h > 172 && b.edge < 2) return "ash"
      if (v < 296 && b.height > 0.45) return tone(15.25 + 0.49 * cos(11 * b.side))
      if (v > 293 && b.height > 0.45 && abs(sign * b.side + 0.11 - 0.12 * sin(12 * b.t)) < 0.22) return "cream"
      return whiteCheek(b, u, v, h)
    },
    "向内卷的鬓梢",
  )
  function whiteCheek(b: Parameters<Wash>[0], u: number, v: number, _h: number) {
    if (b.edge < 1.19) return "key"
    if (b.height < 0.26) return "smoke"
    if (b.height < 0.48 || b.edge < 2.65) return "ash"
    if (mirror && b.side < -0.45) return "under"
    return screen(u, v, 0.2, 6) ? "milk" : "cream"
  }
}

function forelock(g: Form) {
  // 一束越过眉心的小发梢从底下折向左。主绺在额前偏向右侧，留出两眼的上弦线。
  fall(
    g,
    "split",
    [
      [135, 832, 842, 198, 5, 0],
      [152, 829, 858, 208, 15, 1],
      [195, 838, 871, 211, 19, -4],
      [220, 839, 876, 209, 21, -2],
      [249, 840, 875, 210, 21, 0],
      [277, 845, 869, 211, 15, 0],
      [304, 837, 853, 210, 11, -3],
      [318, 829, 839, 214, 6, 0],
      [325, 821, 822, 211, 0.67, 0],
    ],
    silver({ base: 14.65, pattern: 2.3, weight: 1.14 }),
    "折返的额发",
  )
  const front = silver({ pattern: 7, base: 16.4, weight: 1.06 })
  fall(
    g,
    "centre",
    [
      [138, 830, 838, 196, 3, 0],
      [140, 821, 845, 203, 10, 0],
      [146, 817, 848, 205, 18, 0],
      [156, 812, 856, 210, 25, -2],
      [174, 805, 864, 214, 28, 0],
      [196, 799, 871, 218, 29, 0],
      [220, 795, 874, 219, 30, 1],
      [239, 797, 876, 221, 28, 2],
      [260, 800, 873, 220, 27, 2],
      [276, 806, 867, 220, 24, -2],
      [292, 814, 859, 221, 19, -3],
      [307, 823, 852, 223, 14, 1],
      [315, 835, 856, 222, 11, 0],
      [321, 851, 863, 219, 7, -2],
      [325, 867, 868, 215, 0.5, 0],
    ],
    (b, u, v, h) => {
      if (b.edge < 1.15 && v > 190) return "key"
      if (b.height < 0.42 || (b.edge < 1.76 && v > 176)) return front(b, u, v, h)
      if (b.edge < 1.1 && v < 192) return v < 159 ? "linen" : "pewter"
      const d = u - 805 - 0.0058 * sq(max(0, v - 191))
      if (v > 210 && v < 281 && abs(d) < 0.74) return "pewter"
      if (v > 217 && abs(d - 7.9) < 0.52 && v < 274) return "linen"
      const i = u - 804 - 0.009 * sq(v - 202)
      if (v > 221 && v < 293 && abs(i) < 0.95) return "ash"
      if (v > 277 && abs(u - 868 + 0.13 * (v - 230)) < 1.25) return "plaster"
      return screen(u, v, 0.29, 6.1) ? (v < 220 ? "under" : "milk") : "cream"
    },
    "刘海 · 交叉点",
    60,
  )
  // 一根游丝从右眉梢弹出。
  sweep(
    g,
    "sail",
    [
      [809, 208, 232, 1, 2],
      [818, 238, 248, 1.64, 2],
      [837, 264, 250, 2.4, 1.8],
      [861, 281, 236, 1.2, 1.1],
      [872, 283, 220, 0.4, 0.5],
    ],
    {
      name: "额前的一根游丝",
      paint: (b) => (b.edge < 0.5 ? "iron" : b.side > 0 ? "snow" : "plaster"),
      sides: 10,
    },
  )
  sweep(
    g,
    "tuft",
    [
      [835, 121, 185, 0.65, 1],
      [850, 106, 206, 4.5, 4],
      [862, 88, 218, 8.6, 7],
      [868, 70, 219, 9.7, 9],
      [862, 52, 216, 7.7, 8],
      [848, 41, 211, 5.6, 6],
      [831, 37.5, 204, 3.65, 4],
      [816, 42, 196, 1.86, 2],
      [806.5, 54, 187, 0.45, 0.6],
    ],
    { name: "翘起的新月", spans: 45, paint: silver({ base: 15.35, pattern: 0, weight: 1.18 }) },
  )
}
export function crown() {
  const g = new Form()
  cap(g)
  side(g, false)
  side(g, true)
  forelock(g)
  return g
}
