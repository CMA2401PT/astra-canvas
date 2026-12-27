import { Bay, radial, notch, p, polar } from "./joinery.ts"
import { abs, hypot, tau } from "../atelier.ts"

// 横向栈桥恰好穿过飞行井下方。在这一层，访客可以透过圆窗看到头顶另一层的圆窗。
function crossing(g: Bay) {
  g.box(
    "span",
    (x, y, z) => {
      const a = abs(x),
        v = z - 487,
        r = hypot(x, v),
        b = abs(v),
        d = radial(12, x, v)
      if (r < 15.5) {
        if (y === 153) {
          if (r > 14.25) return "brass"
          if (r > 13.18) return d < 0.88 ? "lamp" : "teal"
          if (r > 8.24) return d < 1.23 ? "stone" : "basalt"
          if (r > 7.15) return "copper"
          if (r > 5.96) return "lamp"
          if (r < 1.9) return "white"
          return d < 0.66 ? "brass" : "glass"
        }
        if (y > 153) {
          if (r < 14 || b < 5 || (z >= 495 && a <= 5.6)) return
          return d < 0.88 ? "lamp" : "grille"
        }
        if (r < 6.37) return
        return r > 12 || d < 0.67 ? "peacock" : y > 151 ? "ebony" : undefined
      }
      if (y === 153 && b <= 4) {
        if (b === 4) return "copper"
        if (b === 3) return a % 5 === 1 ? "lamp" : "green"
        if (a % 6 === 1) return "iron"
        if (a % 6 === 0) return "blue"
        if (!b && a % 6 === 4) return "ochre"
        return "basalt"
      }
      if (b === 4 && y === 154 && a < 58) return a % 8 === 1 ? "lamp" : "grille"
      if (y === 152 && b <= 4) return b < 3 ? "ravine" : "peacock"
      if (y === 151 && b === 3) return "brass"
    },
    [-68, 150, 471],
    [68, 154, 503],
    "basalt",
    "井下的横桥",
  )
  // 十道垂直的黄铜桁架，在中跨上方留出视野。
  for (const s of [-1, 1]) {
    for (const z of [482, 492]) {
      const id = "iso-" + s + "-" + z
      g.rod(id + "-beam", "blue", [p(s * 14, 149, z), p(s * 36, 145, z), p(s * 60, 149, z)], 1.54)
      g.rod(id + "-lower", "brass", [p(s * 14, 147, z), p(s * 36, 143, z), p(s * 61, 147, z)])
      for (let j = 0; j < 5; j++) {
        const u = (18 + j * 9) * s,
          code = id + "-" + j
        const h = 145 + abs(2 - j) * 2
        g.rod(code + "-bar", "basalt", [p(u - s * 4, 152, z), p(u, h, z), p(u + s * 5, 152, z)], 1)
        g.sphere(code + "-nut", "teal", p(u, h, z), 1.7)
        g.box(code + "-bulb", j % 2 ? "lamp" : "ochre", [u, h + 1, z])
      }
    }
  }
  g.ring("oculus", "brass", p(0, 149, 487), 11, 1.23)
  g.ring("glow", "lamp", p(0, 148, 487), 9)
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8
    const q = (r: number, y: number) => polar(0.5, y + 0.5, 487.5, r, a)
    g.cable("meridian-" + i, "teal", [q(6, 131), q(8, 137), q(12, 142), q(13, 146), q(11, 150)], 1.24)
    g.rod("arc-" + i, "brass", [q(7, 134), q(11, 140), q(14, 142), q(15, 147), q(13, 150)])
    g.sphere("crown-" + i, "ochre", q(12, 142), 1.1)
  }
  g.ring("keel", "brass", p(0, 131, 487), 6, 0.83)
  g.ring("lamp-ring", "lamp", p(0, 133, 487), 6, 0.83)
  g.sphere("lamp-bulb", "pearl", p(0, 134, 487), [4.3, 6, 4.3])
}

function lookout(g: Bay, s: number) {
  const cx = 100 * s,
    id = s < 0 ? "crane-" : "crank-"
  // 左右翼环廊各有一座抬高视线的看台。围栏仅留出楼梯的宽度。
  g.box(
    id + "rise",
    (x, y, z) => {
      const h = 153 + z - 515,
        b = abs(x - cx - s * 6),
        k = y - h
      if (b === 4) {
        if (k === 1) return z % 5 === 2 ? "ochre" : "teal"
        if (k === 0) return "brass"
        if (k >= -3 && k < 0) return "blue"
      }
      if (k === 0) return "stepS"
      if (k === -1) return b === 2 ? "teal" : "ravine"
      if (k === -2 && b === 0) return z % 3 === 0 ? "lamp" : "iron"
    },
    [cx + 2 * s, 149, 515],
    [cx + 10 * s, 172, 532],
    "iron",
    "看台上行梯",
  )
  g.box(id + "cut", "basalt", [cx + 2 * s, 153, 513], [cx + 10 * s, 153, 515])
  // 撤去环外缘一小截护栏，用这段踏步把上下两层接在一起。
  g.box(id + "gate", "air", [cx + 3 * s, 154, 513], [cx + 9 * s, 156, 515])
  g.box(
    id + "deck",
    (x, y, z) => {
      const a = x - cx,
        b = z - 537,
        r = hypot(a - 2 * s, b)
      if ((r > 13.4 && abs(a) > 7) || b > 8) return
      if (y === 170) {
        if (r > 12 || b > 7 || b === -7) return "copper"
        if (r < 1.92) return "lamp"
        if (r < 3 || (r >= 5.44 && r < 6.76)) return "brass"
        if (notch(5, a) < 1 && notch(4, b) < 1) return "ochre"
        if (r > 8 && radial(8, a, b) < 1.1) return "peacock"
        return b % 4 === 0 ? "blue" : "ebony"
      }
      if (y > 170) {
        if (b === -7) {
          if (a * s >= 2 && a * s <= 10) return
          if (y === 171 && abs(a) > 5) return "glass"
        }
        if ((r > 12.2 || b === 8) && b >= -6)
          return y === 171 ? "teal" : r >= 12.7 && x % 5 === 0 ? "lamp" : undefined
        return
      }
      if (r > 10 || y === 169) return "teal"
      if (y === 168 && radial(8, a, b) < 0.91) return "brass"
    },
    [cx - 13, 167, 530],
    [cx + 15, 172, 545],
    "basalt",
    "观测台",
  )
  // 最后三阶齐平看台，镜头中心应落在整座展品上。
  for (let j = 1; j <= 2; j++)
    g.box(id + "tread-" + j, "stepS", [cx + 3 * s, 170 - j, 532 - j], [cx + 9 * s, 170 - j, 532 - j])
  g.box(id + "landing", "iron", [cx + 3 * s, 170, 532], [cx + 9 * s, 170, 533])
  // 靠近来路的上方保留两格净空。
  for (let j = 1; j <= 2; j++)
    g.box(id + "opening-" + j, "air", [cx + 3 * s, 171 - j, 532 - j], [cx + 9 * s, 173, 532 - j])
  for (const dir of [-1, 1]) {
    const x = cx + dir * 10
    g.rod(id + "shore-" + dir, "basalt", [p(cx + dir * 8, 102, 512), p(x, 124, 528), p(x, 169, 537)], 1.56)
    g.rod(id + "fillet-" + dir, "brass", [p(cx + dir * 7, 102, 513), p(x - dir, 124, 529), p(x - dir, 168, 538)])
    g.box(id + "knuckle-" + dir, "copper", [x - 2, 162, 534], [x + 2, 165, 538])
    g.box(id + "lantern-" + dir, "lamp", [x - 1, 163, 533], [x + 1, 164, 539])
    g.rod(id + "arm-" + dir, "peacock", [p(x, 156, 534), p(cx, 168, 534)], 1.05)
  }
}

function descent(g: Bay) {
  // 通往星仪的偏心双梯。低处的访客正对星核，高处的访客可以看到完整轨道。
  for (const sign of [-1, 1]) {
    const id = "south-" + sign + "-"
    const x0 = sign * 49
    g.box(
      id + "case",
      (x, y, z) => {
        const a = abs(x - x0),
          t = z - 492,
          h = 153 - t,
          d = y - h
        if (a === 4) {
          if (d === 1) return z % 5 === 0 ? "lamp" : "teal"
          if (d === 0) return "brass"
          if (d >= -3 && d < 0) return "basalt"
          return
        }
        if (!d) return "stepN"
        if (d === -1) return "ebony"
        if (d === -2 && a === 2) return "copper"
      },
      [x0 - 4, 132, 492],
      [x0 + 4, 155, 509],
      "iron",
      "星仪阶梯",
    )
    g.box(id + "opening", "air", [x0 - 3, 154, 490], [x0 + 3, 156, 492])
    g.box(
      id + "deck",
      (x, y, z) => {
        const w = abs(x - x0),
          r = hypot(x, z - 555)
        if (r > 59 && z > 526) return
        if (y === 136) {
          if (w === 4) return "brass"
          if (w === 3) return z % 5 === 0 ? "lamp" : "teal"
          return z % 4 === 0 ? "stone" : "basalt"
        }
        if (y === 137 && w === 4 && r > 57) return "grille"
        if (y === 135) return w === 0 && z % 6 === 2 ? "ochre" : "peacock"
      },
      [x0 - 4, 135, 510],
      [x0 + 4, 137, 538],
      "teal",
      "侧栈道",
    )
  }
}
export function promenade() {
  const g = new Bay()
  crossing(g)
  descent(g)
  lookout(g, -1)
  lookout(g, 1)
  return g
}
