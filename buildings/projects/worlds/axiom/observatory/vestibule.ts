import { abs, hypot, min, sin, cos, PI, tau, sample, round } from "../atelier.ts"
import { Bay, radial, p } from "./joinery.ts"

const star = [
  "......*......",
  ".....***.....",
  ".....***.....",
  "....*.+.*....",
  "***+..@..+***",
  "....*.+.*....",
  ".....***.....",
  ".....***.....",
  "......*......",
]
// 13 × 9 是原版地图拼画背板。单独载入建筑时，封面显示一颗嵌银的罗盘星。
function wall(g: Bay) {
  g.box(
    "tympanum",
    (x, y, _z) => {
      const a = abs(x),
        b = abs(y - 198)
      const d = hypot(a, b),
        s = radial(12, x, y - 198)
      if (d > 17.82 || (a < 6 && y < 199)) return
      if (d > 16.23) {
        if (s < 0.72) return "ochre"
        if (d > 17.12) return "copper"
        return "brass"
      }
      if (d > 15.1) return "teal"
      if (d > 13.58 && s < 0.94) return "lamp"
      if (s < 0.54) return "iron"
      if (d < 13 && d > 10.3) return "smoked"
      return d < 8 ? "peacock" : "ravine"
    },
    [-18, 193, 446],
    [18, 216, 446],
    "peacock",
    "十二道放射的分度盘",
  )
  for (const r of [11.7, 14.8, 18.2])
    g.ring(
      "ring-" + round(r),
      r < 13 ? "lamp" : r > 17 ? "brass" : "teal",
      p(0, 198, 447),
      r,
      0,
      2,
      -0.24,
      PI + 0.24,
    )
  for (const s of [-1, 1]) {
    const id = s > 0 ? "right-" : "left-"
    g.box(id + "jamb", "ebony", [8 * s, 192, 448], [10 * s, 204, 451])
    g.box(id + "foot", "iron", [7 * s, 193, 448], [11 * s, 193, 453])
    g.box(id + "base", "peacock", [7 * s, 194, 450], [10 * s, 194, 452])
    g.box(id + "slit", "lamp", [9 * s, 195, 452], [9 * s, 201, 452])
    g.box(id + "rim", "brass", [8 * s, 194, 452], [8 * s, 203, 452])
    g.box(id + "edge", "amber", [10 * s, 194, 452], [10 * s, 204, 452])
    g.box(id + "canopy", "copper", [8 * s, 202, 449], [10 * s, 204, 453])
    g.box(id + "cap", "brass", [7 * s, 204, 449], [11 * s, 204, 453])
    g.box(id + "point", "ochre", [9 * s, 205, 451], [9 * s, 206, 451])
    g.box(id + "ray", "peacock", [9 * s, 207, 451], [9 * s, 209, 451])
    g.box(id + "top", "brass", [9 * s, 210, 451])
    g.box(id + "shank", "teal", [11 * s, 199, 449], [12 * s, 199, 451])
    g.rod(
      id + "pier",
      "copper",
      [p(13 * s, 191, 448), p(13 * s, 203, 448), p(9 * s, 209, 448), p(3 * s, 213, 448)],
      0.91,
    )
    g.rod(
      id + "curve",
      "peacock",
      [p(11 * s, 194, 450), p(11 * s, 201, 450), p(7 * s, 208, 450), p(s, 211, 450)],
      0.86,
    )
    g.rod(
      id + "pillar",
      "amber",
      [p(17 * s, 192, 449), p(16 * s, 202, 449), p(12 * s, 209, 449), p(5 * s, 214, 449)],
      1.24,
    )
    g.box(id + "knuckle", "brass", [16 * s, 193, 448], [18 * s, 195, 450])
    g.box(id + "end", "lamp", [16 * s, 196, 448], [18 * s, 196, 450])
    g.cable(id + "tension", "grille", [p(11 * s, 204, 450), p(15 * s, 207, 450), p(22 * s, 221, 444)])
  }
  g.box("stand", "voidsteel", [-7, 193, 448], [7, 203, 450])
  g.box("frost", "teal", [-7, 193, 451], [7, 203, 451])
  g.row("polar-star", -6, 202, 451, star, { "*": "shell", "+": "crystal", "@": "lamp", ".": "vinyl" })
  g.box("foot-cap", "white", [-7, 193, 451], [7, 193, 451])
  g.box("title", "white", [-7, 203, 451], [7, 203, 451])
  for (const side of [-1, 1]) {
    g.box("panel-" + side, "white", [side * 7, 194, 451], [side * 7, 202, 451])
    g.box("cornice-" + side, "lamp", [side * 7, 203, 451])
    g.box("margin-" + side, "ochre", [side * 7, 193, 451])
  }
  g.box("crown", "peacock", [-6, 204, 449], [6, 204, 451])
  g.box("tab", "brass", [-3, 205, 449], [3, 205, 451])
  g.row("dial-flare", -3, 211, 451, ["...+...", "..+O+..", ".+oOo+.", "+OOfOO+", ".+oOo+.", "..+O+..", "...+..."], {
    "+": "brass",
    O: "lamp",
    o: "teal",
    f: "pearl",
  })
  g.box("projector", "ebony", [-2, 193, 444], [2, 198, 447])
  g.box("projection", "crystal", [-1, 196, 444], [1, 197, 444])
  g.box("gate", "brass", [-3, 194, 443], [3, 194, 443])
}

function pavilions(g: Bay) {
  // 面向来宾的两个 5 × 3 发光小画框。正前方留五格看画，拐角通往两翼。
  for (const s of [-1, 1]) {
    const id = s > 0 ? "east-" : "west-"
    const x = s * 18
    g.box(id + "stand", "teal", [x, 193, 455], [x + s, 199, 463])
    g.box(id + "body", "vinyl", [x, 195, 457], [x, 197, 461])
    g.row(
      id + "screen",
      x,
      197,
      457,
      s === 1 ? [".ooo.", "ogago", ".ooo."] : ["o...o", ".gag.", "..o.."],
      { o: "lamp", g: "white", a: "brass" },
      0,
    )
    for (const y of [194, 198]) {
      g.box(id + "rim-" + y, "brass", [x - s, y, 456], [x - s, y, 462])
      g.box(id + "edge-" + y, "white", [x, y, 455], [x + s, y, 463])
    }
    for (const z of [456, 462]) {
      g.box(id + "strip-" + z, "amber", [x - s, 193, z], [x - s, 199, z])
      g.box(id + "lamp-" + z, "ochre", [x - s, 195, z], [x - s, 197, z])
      g.box(id + "spine-" + z, "peacock", [x, 199, z], [x + s, 201, z])
      g.rod(id + "cable-" + z, "grille", [p(x + s, 201, z), p(x + s * 7, 220, z)])
    }
    g.box(id + "horn", "teal", [x - s, 199, 455], [x + s, 199, 463])
    g.box(id + "spot", "lamp", [x, 199, 458], [x, 199, 460])
    g.box(id + "table", "basalt", [x - s * 2, 193, 457], [x - s * 2, 193, 461])
    g.box(id + "desk", "copper", [x - s * 2, 193, 458], [x - s * 2, 193, 460])
    g.box(id + "gem", "crystal", [x - s * 2, 194, 459])
  }
}

function platform(g: Bay) {
  // 北门是曲轴出口。南端的圆形降落坪和中心六角孔同轴。
  g.box(
    "pier",
    (x, _y, z) => {
      const a = abs(x),
        w = z < 436 ? 5 : z < 446 ? 6 + (z - 436) : z < 470 ? 17 : 17 - (z - 470) * 0.7
      const r = hypot(x, z - 485)
      if (a > w && r > 15.8 && !(a <= 20 && z >= 454 && z <= 463)) return
      if (r <= 15.8) {
        const d = radial(8, x, z - 485)
        if (r > 14) return d < 1 ? "lamp" : "peacock"
        if (r > 12.95) return "brass"
        if (r > 11.2) return d < 0.58 ? "iron" : "basalt"
        if (r > 10.3) return "voidsteel"
        if (r > 7.72) return d < 1 ? "ochre" : "green"
        if (r > 6.83) return "brass"
        if (r > 5.94) return "ebony"
        if (r < 1.71) return "lamp"
        return d < 0.51 ? "crystal" : r < 3.43 ? "teal" : "smoked"
      }
      if (a >= w - 0.87) return "amber"
      if (z < 436) {
        if (a === 4) return z % 4 === 0 ? "lamp" : "green"
        if (a === 3) return "white"
        if (!a && z % 5 === 0) return "ochre"
        return "basalt"
      }
      const l = hypot(x, z - 462)
      if (a === 14 || (a === 12 && z < 455) || (a === 6 && z > 453)) return z % 6 === 0 ? "lamp" : "teal"
      if (a === 15 || (a === 11 && z < 453)) return "brass"
      if (l >= 6.47 && l < 7.59) return radial(8, x, z - 462) < 0.52 ? "ochre" : "brass"
      if (l < 6.47) {
        const d = radial(8, x, z - 462)
        return d < 0.59 ? (l >= 5 ? "iron" : l < 2 ? "peacock" : "teal") : "ebony"
      }
      if (z >= 464 && z <= 472 && a >= 7) {
        if (z === 464 || z === 472) return a % 5 === 0 ? "lamp" : "brass"
        if (a % 5 === 0 || z === 468) return "iron"
        return "stone"
      }
      if ((z % 6 === 0 || a === 0) && a < 7 && z > 453) return a === 0 && z % 6 === 0 ? "pearl" : "blue"
      if (a === 0 && z < 455) return z % 3 === 0 ? "lamp" : "green"
      if (z % 5 === 0 && a % 5 === 0) return "ochre"
      return z % 5 === 0 || a % 5 === 0 ? "basalt" : "ebony"
    },
    [-20, 192, 424],
    [20, 192, 502],
    "blue",
    "序厅甲板 · 星形嵌线",
  )
  g.box(
    "dark-soffit",
    (x, _y, z) => {
      const a = abs(x),
        r = hypot(x, z - 485)
      if (r < 6) return
      if (z > 478 && r > 14) return
      if (z <= 478 && a >= min(16, z - 431)) return
      const d = radial(8, x, z - 485)
      if (r < 7 || (r > 12 && r < 13)) return "brass"
      if (r < 15 && d < 0.61) return "lamp"
      return a % 8 === 0 ? "teal" : "ravine"
    },
    [-16, 191, 433],
    [16, 191, 499],
    "ravine",
  )
  for (const s of [-1, 1]) {
    const code = s > 0 ? "e-" : "w-"
    for (const [i, ps] of [
      [
        [5, 424],
        [5, 436],
        [16, 447],
        [16, 454],
      ],
      [
        [16, 473],
        [13, 480],
        [15, 485],
        [11, 496],
        [6, 499],
        [0, 500],
      ],
    ].entries()) {
      g.rod(
        code + "rail-" + i,
        "grille",
        ps.map(([r, z]) => p(s * r, 193, z)),
      )
      for (const [r, z] of ps) {
        if (!r && s === 1) continue
        g.box(code + "bolster-" + z, "teal", [s * r, 192, z], [s * r, 193, z])
        g.box(code + "luminaire-" + z, "lamp", [s * r, 194, z])
      }
    }
  }
  for (let i = 0; i < 8; i++) {
    const a = (tau * (i + 0.5)) / 8,
      x = round(14.6 * cos(a)),
      z = 485 + round(14.6 * sin(a))
    if (z < 476) continue
    g.box("pin-" + i, "copper", [x, 192, z], [x, 194, z])
    g.box("signal-" + i, "ochre", [x, 195, z])
  }

  // 把来宾的眼平线升到拼画中心。挡边下沉一格，避开对画面下沿的遮挡。
  g.box(
    "dais",
    (x, y, z) => {
      if (z === 458 && y === 196) return
      if (y === 196) {
        if (x === 0 && z === 461) return "lamp"
        if (abs(x) === 3 || z === 458 || z === 464) return "teal"
        if (abs(x) + abs(z - 461) === 3) return "brass"
        return "basalt"
      }
      if (abs(x) === 3 || z === 458 || z === 464) return y === 193 ? "amber" : y === 195 ? "peacock" : "ravine"
    },
    [-3, 193, 458],
    [3, 196, 464],
    "teal",
    "齐平画心的读图台",
  )
  g.box("guard", "brass", [-2, 195, 458], [2, 195, 458])
  for (const s of [-1, 1]) {
    g.box("quill-" + s, "copper", [3 * s, 196, 459])
    g.box("baluster-" + s, "peacock", [3 * s, 197, 464])
    g.box("table-lamp-" + s, "ochre", [3 * s, 197, 459])
    for (let i = 0; i < 4; i++) {
      g.box(
        "stair-" + s + "-" + i,
        s === 1 ? "stepW" : "stepE",
        [(4 + i) * s, 196 - i, 460],
        [(4 + i) * s, 196 - i, 463],
      )
      g.box("step-light-" + s + "-" + i, i === 0 ? "lamp" : "copper", [(4 + i) * s, 196 - i, 459])
      g.box(
        "step-base-" + s + "-" + i,
        i === 2 ? "ochre" : "ebony",
        [(4 + i) * s, 195 - i, 459],
        [(4 + i) * s, 195 - i, 463],
      )
    }
  }
  for (let i = 0; i < 4; i++) {
    g.box("stair-" + i, "stepN", [-2, 196 - i, 465 + i], [2, 196 - i, 465 + i])
    g.box("stair-hull-" + i, "peacock", [-2, 195 - i, 465 + i], [2, 195 - i, 465 + i])
  }
  g.box("reader", "brass", [3, 196, 460])
  g.box("reader-mark", "ochre", [-3, 196, 460])
}

function bridge(g: Bay) {
  // 中心平台的下方是开放的井道，八根弹簧吊杆悬在廊桥上方。
  for (const z of [432, 485]) {
    const r = z === 432 ? 6 : 17
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4,
        x = round(r * cos(a)),
        v = z + round(r * sin(a))
      if (z === 432 && (abs(x) < 5 || v < 424)) continue
      if (z === 485 && (v < 475 || abs(x) < 3)) continue
      const id = "sling-" + z + "-" + i
      g.box(
        id + "-needle",
        (_u, y) => (y % 6 === 0 ? "brass" : y % 6 === 1 ? "lamp" : "teal"),
        [x, 188, v],
        [x, 221, v],
        "teal",
        "拉杆",
      )
      for (const y of [187, 195, 210, 221]) {
        g.box(id + "-hub-" + y, "basalt", [x - 1, y, v - 1], [x + 1, y + 1, v + 1])
        g.box(id + "-coupling-" + y, "amber", [x - 1, y + 1, v - 1], [x + 1, y + 1, v + 1])
      }
      if (z === 485)
        g.cable(
          id + "-coil",
          "copper",
          sample(66, (t) => [x + 0.5 + 1.65 * cos(12 * PI * t), 198 + 11 * t, v + 0.5 + 1.65 * sin(12 * PI * t)]),
        )
    }
  }
  g.box(
    "throat",
    (x, y, z) => {
      const a = abs(x),
        b = abs(z - 485),
        r = hypot(a, b)
      if (r < 9.4 || r > 25.82) return
      const d = radial(16, x, z - 485)
      const slope = y - 214
      if (r > 22.4 && slope < 2) return
      if (r > 20 && slope > 3) return
      if (r > 14.6 && slope > 4.2) return
      if (slope > 6 && r > 12.73) return
      if (d < 0.78) return y === 216 || y === 222 ? "lamp" : "brass"
      if (r < 10.81) return y === 220 ? "ochre" : "teal"
      if (r > 17.4 && slope === 3) return "copper"
      if (r < 12.5 && y >= 220) return "iron"
      if (r < 16 && y === 219) return "copper"
      if (y < 215) return
      return y === 215 ? "teal" : y === 217 && r > 24 ? "peacock" : "ebony"
    },
    [-26, 214, 459],
    [26, 223, 511],
    "peacock",
    "六角孔下方的吊顶",
  )
  for (const y of [214, 219, 223]) g.ring("iris-" + y, "lamp", p(0, y, 485), y === 214 ? 18 : y === 219 ? 13 : 10)
}
export function vestibule() {
  const g = new Bay()
  bridge(g)
  platform(g)
  wall(g)
  pavilions(g)
  return g
}
