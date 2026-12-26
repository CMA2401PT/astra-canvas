import type { XZ } from "./roads.ts"

export interface Zone {
  id: string
  name: string
  angle: number
  pitch: number
  kind: "tower" | "villa" | "works"
  height: number
  hull: XZ[]
  origin: XZ
  size: XZ
}
function zone(
  id: string,
  name: string,
  kind: Zone["kind"],
  angle: number,
  pitch: number,
  height: number,
  ...hull: XZ[]
): Zone {
  const xs = hull.map((p) => p[0]),
    zs = hull.map((p) => p[1])
  const l = Math.min(...xs),
    r = Math.max(...xs),
    a = Math.min(...zs),
    b = Math.max(...zs)
  return { id, name, kind, angle, pitch, height, hull, origin: [(l + r) / 2, (a + b) / 2], size: [r - l, b - a] }
}

export const zones = [
  zone(
    "exchange",
    "中央交易区",
    "tower",
    2,
    14,
    10,
    [488, 347],
    [507, 294],
    [534, 270],
    [593, 247],
    [849, 237],
    [848, 347],
    [662, 358],
  ),
  zone("east", "东大街", "tower", 3, 13, 8, [849, 235], [928, 233], [951, 247], [928, 348], [850, 342]),
  zone(
    "harbor",
    "小港北站",
    "tower",
    3,
    15,
    9,
    [486, 353],
    [661, 354],
    [628, 418],
    [544, 427],
    [536, 485],
    [465, 483],
  ),
  zone(
    "financial",
    "新金融城",
    "tower",
    25,
    15,
    13,
    [625, 447],
    [643, 394],
    [711, 357],
    [912, 346],
    [947, 397],
    [834, 451],
    [640, 543],
    [626, 523],
  ),
  zone(
    "museum",
    "滨海新城",
    "tower",
    18,
    15,
    11,
    [641, 544],
    [773, 479],
    [955, 400],
    [965, 444],
    [936, 475],
    [914, 537],
    [931, 607],
    [684, 679],
    [664, 671],
  ),
  zone(
    "west",
    "西岸花园城",
    "villa",
    25,
    14,
    3,
    [135, 513],
    [390, 398],
    [391, 327],
    [460, 325],
    [452, 480],
    [388, 521],
    [202, 618],
  ),
  zone(
    "west-bank",
    "运河公寓",
    "tower",
    24,
    14,
    5,
    [388, 521],
    [456, 480],
    [541, 489],
    [531, 525],
    [554, 565],
    [460, 608],
    [411, 543],
  ),
  zone("sports", "运动公园", "villa", 24, 13, 2, [205, 630], [406, 535], [442, 610], [291, 664], [239, 664]),
  zone(
    "estate",
    "南岸里",
    "villa",
    24,
    14,
    4,
    [284, 672],
    [561, 571],
    [551, 707],
    [464, 759],
    [413, 744],
    [322, 754],
  ),
  zone(
    "lake",
    "镜湖小镇",
    "villa",
    3,
    13,
    2,
    [511, 220],
    [552, 134],
    [583, 119],
    [665, 104],
    [689, 148],
    [712, 212],
    [839, 193],
    [843, 227],
    [551, 235],
  ),
  zone(
    "river",
    "河谷镇",
    "villa",
    59,
    14,
    3,
    [931, 334],
    [953, 259],
    [1000, 181],
    [1008, 86],
    [1030, 81],
    [1056, 144],
    [1014, 261],
    [987, 355],
  ),
  zone(
    "old",
    "船坞老街",
    "villa",
    23,
    13,
    3,
    [978, 365],
    [1004, 276],
    [1064, 194],
    [1099, 249],
    [1097, 329],
    [1003, 386],
  ),
  zone(
    "industries",
    "东岸工场",
    "works",
    44,
    17,
    3,
    [996, 392],
    [1079, 335],
    [1112, 393],
    [1179, 435],
    [1265, 516],
    [1267, 603],
    [1198, 610],
    [1194, 565],
    [1150, 584],
    [1077, 521],
  ),
]
export function inside(hull: XZ[], x: number, z: number) {
  let yes = false
  for (let i = 0, j = hull.length - 1; i < hull.length; j = i++) {
    const a = hull[i],
      b = hull[j]
    if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) yes = !yes
  }
  return yes
}
export function reserved(x: number, z: number, pad = 0) {
  return (
    Math.hypot(x - 366, z - 480) < 23 + pad ||
    Math.hypot(x - 881, z - 308) < 34 + pad ||
    (x > 669 - pad && x < 805 + pad && z > 276 - pad && z < 298 + pad) ||
    (x > 783 - pad && x < 863 + pad && z > 578 - pad && z < 650 + pad) ||
    Math.hypot(x - 646, z - 371) < 11 + pad ||
    Math.hypot(x - 535, z - 437) < 8 + pad ||
    Math.hypot(x - 780, z - 490) < 8 + pad ||
    Math.hypot(x - 860, z - 419) < 7 + pad ||
    Math.hypot(x - 328, z - 625) < 30 + pad ||
    Math.hypot(x - 486, z - 534) < 33 + pad ||
    Math.hypot(x - 912, z - 208) < 35 + pad
  )
}
