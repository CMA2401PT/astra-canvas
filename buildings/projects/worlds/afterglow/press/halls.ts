import type { Fill, Point } from "astra-canvas"
import { Joinery, seq } from "@/shared/lib/joinery.ts"
import { lantern, roses } from "./ornament.ts"

interface Hall {
  wall: number
  eave: number
  rise: number
  front: number
  back: number
  west: number
}

const ivory: Hall = { wall: 21, eave: 43, rise: 13, front: 161, back: 121, west: 1 }
const kiln: Hall = { wall: 19, eave: 36, rise: 12, front: 156, back: 120, west: 0 }

// 等厚的弧顶沿着横肋扫到后窗。西车间的两片瓷瓦向天窗卷起，沿水槽烫金。
function roofline(x: number, p: Hall): number {
  const u = Math.abs(x) / (p.wall + 3)
  const rib = 1 - u * u
  return p.eave + p.rise * rib * (1 + .14 * u * u)
}

function roof(p: Hall): Fill {
  return {
    name: p.west ? "象牙瓷拱顶" : "红陶拱顶",
    preview: p.west ? "paper" : "rose",
    apply({ local: [x, y, z], random }) {
      const a = Math.abs(x), pitch = p.wall + 3 - a
      const d = roofline(x, p) - y
      const border = Math.min(p.front + 4 - z, z - p.back + 3)
      if (d > 2.04 + a / 31 || d < 0) return
      if (border < 1) return d < 1 ? "gold" : "bronze"
      if (pitch < .5) return d < 1.2 ? "gold" : "copper"
      if (d > 1.42 + a / 34) return "keel"
      const glass = p.west ? 6 : 4
      if (a <= glass && border >= 5) {
        if (a === glass || !a) return "green"
        if (a === glass - 1) return "gold"
        return Math.floor(z) % 5 ? "lake" : "iron"
      }
      if (p.west) {
        if (pitch === 2 || a === 8 || border < 2) return "edge"
        if (border < 4 && pitch > 3) return "vellum"
        return random(1) < .11 ? "paper" : "chalk"
      }
      if (a % 5 === 1) return "wine"
      return random(2) < .33 ? "persimmon" : "coral"
    },
  }
}

// 拱口保留完整净空，玻璃只封门头。上下两条弧的中心不同，形成一弯蜂蜜色的扇窗。
function fanlight(p: Hall): Fill {
  return {
    name: "机房顶窗", preview: "sun",
    apply({ local: [x, y, z] }) {
      const a = Math.abs(x), w = p.wall - 1
      const head = p.eave - 4 + (p.rise - .5) * Math.sqrt(Math.max(0, 1 - (a / w) ** 2))
      const top = roofline(x, p)
      if (y > top || y < Math.min(head, p.eave - 2)) return
      if (a >= w) return "cream"
      if (y < p.eave - .64) return "iron"
      if (Math.abs(y - head) < 1.14) return "bronze"
      if (y > head) return top - y < 3 ? "copper" : "cream"
      if (z > p.front + 1) return
      const r = Math.hypot(x, y - p.eave + 2)
      const t = Math.atan2(y - p.eave + 2, x)
      if (r < 2.8) return "flame"
      if (r < 3.9) return "gold"
      if (Math.abs(Math.sin(t * 8)) * r < 3.3) return "ink"
      return r > 8 ? "sun" : "amber"
    },
  }
}

export const roofs = {
  enamel: roof(ivory),
  clay: roof(kiln),
  tallFan: fanlight(ivory),
  lowFan: fanlight(kiln),
}

// 同一根屋架在室内是三角拉杆，在门外是镶铜券。每根椽都落在两侧的石墩上。
function truss(g: Joinery, p: Hall, z: number, face: boolean): void {
  const w = p.wall, spring = p.eave - 4
  const arch = (height: number, depth: number): Point[] => seq(32, t => [
    (w - 1) * Math.cos(t * Math.PI),
    spring + height + (p.rise - .5) * Math.sin(t * Math.PI), z + depth,
  ])
  g.line("beam", "iron", arch(0, 0), 1.29)
  g.box("tie", "iron", [0, p.eave - 1.5, z], [w * 2 + 1, 1.5, 2])
  for (const s of [-1, 1]) {
    g.line("brace-" + s, "bronze", [[s * w, spring - 6, z], [s * (w - 7), p.eave - 1, z]], 1.19)
    g.line("strut-" + s, "gold", [[s * w, spring - 3.5, z + .6], [s * (w - 3), p.eave - 1, z + .6]], .82)
  }
  if (face) {
    g.line("beading", "gold", arch(.15, 1.28), .95)
    g.line("voussoirs", "paper", arch(1.61, .9), .96)
    g.line("lip", "edge", arch(2.72, 1.5), .83)
    g.box("rail", "gold", [0, p.eave - 1.5, z + 1.1], [w * 2, 1, 1.11])
    g.box("key", "copper", [0, spring + p.rise + .9, z + 2], [4, 5, 2])
    g.oval("seal", "gold", [0, spring + p.rise + .87, z + 3.6], [1.9, 2.2, 1.1])
  } else {
    g.box("king", "copper", [0, p.eave + 3, z], [2, 11, 1.43])
    for (const side of [-1, 1])
      g.line("link-" + side, "iron", [[0, p.eave + 6.6, z], [w * .59 * side, p.eave - 1, z]], 1)
    lantern(g.group("pendant"), 0, p.eave - 5.4, z)
  }
}

function hall(g: Joinery, p: Hall): void {
  const w = p.wall, h = p.eave - 12, depth = p.front - p.back, mid = p.back + depth / 2
  const wall = (j: Joinery, width: number, salt: number): void => {
    j.add({
      id: "panes", kind: "box", fill: "windows",
      center: [0, 12 + h / 2, 0], size: [width, h, 2],
      params: { n: 3, pitch: width / 3, h, salt },
    })
    for (const y of [14, 24, 25, p.eave - 2])
      j.box("sill-" + y, y === 25 ? "gold" : "stone", [0, y + .5, 1], [width, 1, 2])
  }
  wall(g.group("rear", { translate: [0, 0, p.back], rotate: 180 }), 2 * w, 1)
  g.box("gable", "cream", [0, p.eave + .5, p.back], [2 * w + 1, 2.4, 2])
  g.box("closure", p.west ? "tallFan" : "lowFan", [0, p.eave + 4, p.back], [w * 2, p.rise + 13, 2.1])
  for (const s of [-1, 1]) {
    const x = w * s
    const row = g.group(s > 0 ? "right" : "left")
    wall(row.group("side", { translate: [x, 0, mid], rotate: 90 * s }), depth, s === 1 ? 2 : 0)
    for (let i = 0; i <= 3; i++) {
      const pier = row.group("pier-" + i)
      const z = p.back + depth * i / 3
      const front = i === 3
      const r = front ? 5.1 : 3.3
      pier.box("shaft", "cream", [x, 12 + h / 2, z], [r, h, r])
      pier.box("shaft-edge", "stone", [x + 1.5 * s, 12 + h / 2, z], [1.4, h, 3.2])
      pier.box("shoe", "ash", [x, 14, z], [r + 1, 4, r + 1])
      pier.box("step", "stone", [x, 16, z], [r + 1.1, 2, r + 1.1])
      pier.box("neck", "bronze", [x, p.eave - 5, z], [r + .7, 3, r + .7])
      pier.box("capital", "paper", [x, p.eave - 3, z], [r + 1.2, 1.1, r + 1.2])
      pier.box("band", "gold", [x, p.eave - 4, z], [r + 1.2, 1, r + 1.2])
      if (!front) continue
      pier.box("channel", "stone", [x, 13 + h / 2, z + 2.43], [3.17, h - 8, 1.3])
      pier.box("reed", "paper", [x, 12 + h / 2, z + 2.78], [1.36, h - 8, 1.7])
      pier.line("arm", "iron", [[x, 27, z + 2], [x, 29, z + 4], [x, 29, z + 6.4]], 1)
      lantern(pier.group("sconce"), x, 26, z + 6.4)
      if (s < 0 || !p.west) roses(pier.group("roses"), x, 20, z + 3.5, 5, 6.4)
    }
    row.box("plate", "iron", [x, p.eave - 1.43, mid], [5, 3, depth + 4])
    row.box("gutter", "copper", [x + 2 * s, p.eave - 1.1, mid], [2.84, 1.73, depth + 7])
    row.box("gilt", "gold", [x + 3 * s, p.eave - 1.31, mid], [1.53, 1.1, depth + 7])
  }
  g.box("barrel", p.west ? "enamel" : "clay", [0, p.eave + 5, mid + .5], [2 * w + 7, p.rise + 9, depth + 7])
  const rib = (z: number, d: number): Point[] => seq(38, t => {
    const x = (2 * t - 1) * (w + 3)
    return [x, roofline(x, p) + d, z]
  })
  for (let i = 0; i <= 3; i++) {
    const z = p.back + i * depth / 3
    truss(g.group("truss-" + i), p, z + (i === 3 ? 1.7 : 0), i === 3)
    g.line("copper-" + i, p.west ? "copper" : "wine", rib(z, -.22), 1.04)
    g.line("crest-" + i, p.west ? "edge" : "persimmon", rib(z, .34), .86)
  }
  g.box("fan", p.west ? "tallFan" : "lowFan", [0, p.eave + 4, p.front], [w * 2, p.rise + 13, 2.1])
  g.line("frieze", "bronze", rib(p.front + 3, -1.1), 1.65)
  g.line("gold", "gold", rib(p.front + 4, -.1), .94)
  g.line("eave", p.west ? "paper" : "coral", rib(p.front + 2, .1), 1)
}

export function machineHalls(g: Joinery): void {
  hall(g.group("porcelain", { translate: [-28.5, 0, 0] }), ivory)
  hall(g.group("terracotta", { translate: [56.5, 0, 0] }), kiln)
}
