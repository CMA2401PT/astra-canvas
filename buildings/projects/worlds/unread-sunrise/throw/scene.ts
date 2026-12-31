import { defineBuilding, type Node, type Point } from "astra-canvas"
import { box, cyl, enamel, line, orb, paint, path, tau } from "../atelier.ts"

export const childAt: Point = [-224, 43, 317]
export const ballAt: Point = [51, 71, -1]
export const release: Point = [childAt[0] + ballAt[0], childAt[1] + ballAt[1], childAt[2] + ballAt[2]]

function scarf() {
  const parts: Node[] = []
  const wind = (u: number, v: number): Point => [-6 - 67 * u + 3 * v, 43 + 5 * Math.sin(u * 7) + 7 * u + 7 * v,
    2 + 9 * Math.sin(u * 4) + 3 * Math.cos(u * 8) * v]
  for (let i = 0; i < 6; i++) {
    const stripe = path(40, t => wind(t, i / 5))
    parts.push(line("ribbon-" + i, stripe, 1.24, i ? "paint" : "russet"))
    parts.push(line("hem-" + i, [stripe[34], stripe[35]], 1.3, "ivory"))
    parts.push(line("fringe-" + i, [stripe[40], wind(1.06 + 0.015 * (i % 2), i / 5)], 0.84, "orange"))
  }
  parts.push(line("fork", [[-6, 44, 0], [-21, 41, -2], [-37, 32, -5], [-50, 33, -1]], 2.7, "russet", true))
  return parts
}

function child() {
  const nodes: Node[] = [...scarf()]
  for (const side of [-1, 1]) {
    const x = side * 11, z = -side * 5
    nodes.push(line("trousers-" + side, [[side * 4, 26, z * 0.6], [x + 1, 16, z], [x, 6, z]], 4.35, "indigo", true),
      orb("sole-" + side, [x + 2, 1.3, z], [7.2, 2, 5.3], "midnight"),
      orb("boot-" + side, [x + 2, 4.3, z], [7.2, 3.8, 5.2], "cedar"),
      cyl("cuff-" + side, [x, 8, z], 4.8, 3, "walnut"),
      cyl("sock-" + side, [x, 11, z], 4.3, 3, "ivory"))
  }
  nodes.push(
    cyl("coat", [0, 31, 0], 13.4, 24, "rain", 8.9),
    cyl("trim", [0, 20.25, 0], 13.8, 2.4, "orange"),
    orb("hood", [-5, 39, 0], [12, 7, 10], "orange"),
    line("sleeve-back", [[-4, 38, -5], [-15, 29, -10], [-27, 26, -7]], 4.3, "rain", true),
    orb("left-wrist", [-27, 26, -7], 4.7, "ivory"), orb("left-mitten", [-31, 26, -7], 4.3, "paint"),
    line("sleeve-front", [[5, 39, 5], [16, 43, 5], [27, 54, 3]], 4.7, "rain", true),
    orb("sleeve-hem", [27, 54, 3], 4.9, "ivory"),
    line("right-mitten", [[29, 56, 2], [35, 59, 1]], 3.7, "paint"),
    orb("thumb", [30, 60, 2], 2.2, "paint"),
    orb("bag", [-12, 30, 2], [6, 9, 10], "walnut"),
    box("pocket", [-17, 29, 1], [4, 9, 13], "cedar"), box("buckle", [-19, 31, 2], [2, 3, 4], "gilt"),
    line("strap", [[-10, 35, 8], [0, 41, 8], [2, 30, 11], [-6, 26, 10], [-14, 27, 9]], 1.43, "cedar", true),
    orb("face", [4, 56, 0], [12.1, 12.6, 12.3], "skin"),
    orb("nose", [15, 56, 0], [2.9, 2.35, 2.4], "cheek"),
    orb("hair", [-3.5, 58, 0], [12.3, 13.2, 13.4], "hairInk"),
    orb("collar", [1, 45, 0], [12.5, 4, 13.2], "paint"),
    orb("knot", [-9, 45, 4], 5, "russet"),
    orb("cap", [-2, 66, 0], [15, 11, 15.25], "paint"),
    orb("wool", [-6, 76, 0], 5.45, "ivory"),
  )
  for (const s of [-1, 1]) {
    nodes.push(orb("ear" + s, [1, 53, s * 11.4], [3.1, 3.5, 2], "cheek"),
      orb("eye" + s, [11.6, 58.5, s * 9], [1.55, 2.5, 1.7], "soot"),
      orb("eye-lit" + s, [12, 59.5, s * 10.5], 0.96, "pearl"),
      orb("freckles" + s, [8.5, 53.5, s * 11.15], [2.1, 1.32, 1.1], "cheek"),
      orb("curl" + s, [5, 61, s * 11.5], [2.8, 5.4, 2.7], "hairInk"))
  }
  for (const [i, [y, r]] of [[62, 15.5], [64, 15.8], [66, 15.2]].entries()) {
    nodes.push(line("stripe" + i, path(60, t => [-1 + Math.cos(tau * t) * r, y + 0.18 * Math.cos(tau * t) * r, Math.sin(tau * t) * r]), 1.45, i === 1 ? "ivory" : "paint"))
  }
  return nodes
}

export default defineBuilding({
  name: "再远一点 · 第一次松手", namespace: "unread-sunrise-child", environment: "ink",
  palette: { ...enamel, rain: paint("雨衣黄", "ffbd18", 0.12), skin: paint("肤色", "ffcca1"),
    cheek: paint("脸颊", "fb8764"), hairInk: paint("发梢", "392039"), tangerine: paint("橘子球", "ff631a", 0.45) },
  fills: {
    leather: {
      name: "一颗带白缝线的球", preview: "orange", apply({ local: [x, y, z] }) {
        x -= ballAt[0]
        y -= ballAt[1]
        z -= ballAt[2]
        if (Math.abs(y + x * 0.43) < 1.2) return "pearl"
        if (Math.abs(x - y * 0.43 + z * 0.42) < 0.84) return "lamp"
        return y > 2 ? "gilt" : "tangerine"
      },
    },
  },
  build() {
    const nodes = child()
    nodes.push(orb("ball", ballAt, 7.8, "leather"))
    for (const [row, distance] of [76, 191].entries()) {
      const count = row ? 21 : 13
      for (let k = 1; k <= count; k++) {
        const t = k / count
        const y = 71 + (row ? 197 : 56) * t - (row ? 310 : 169) * t * t
        const point: Point = [51 + t * distance, y, -1 - t * (row ? 169 : 54)]
        if (k === count) {
          for (const r of [5, 10, 17]) nodes.push({ id: "splash" + row + "-" + r, kind: "ring", center: point,
            radius: r, tube: 0.84, fill: r === 10 ? "lamp" : "mist" })
        } else nodes.push(orb("drop-" + row + "-" + k, point, 1.13 + t * 0.48, row ? "lamp" : "ivory"))
      }
    }
    return nodes
  },
})
