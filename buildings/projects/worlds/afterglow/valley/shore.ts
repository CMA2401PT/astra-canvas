import type { Fill, Part } from "astra-canvas"
import { Joinery, grain, wave } from "@/shared/lib/joinery.ts"
import { hillside, index } from "./relief.ts"

// 层理沿山腰倾斜。小礁只露出湿润的青石，大礁上能长出向海的一丛花。
function rockTop(x: number, z: number, a: number, b: number, h: number, key: number): number {
  const r = Math.hypot(x / a, z / b)
  const edge = .85 + .25 * wave(x / 5, z / 7, key) + .15 * (wave(x / 3, z / 2, key + 1) - .5) - r
  if (edge < 0) return edge * Math.min(a, b)
  return Math.floor(h * (1 - (1 - edge) ** 3) * (.75 + .52 * wave(x / 6, z / 8, key + 14)))
}

export const reef: Fill = {
  name: "潮痕", preview: "rock2",
  apply({ local: [x, yy, z], params: { a, b, h }, seed }) {
    const y = Math.floor(yy), top = rockTop(x, z, a, b, h, seed)
    const fleck = grain(Math.floor(x), Math.floor(z), seed)
    if (top < 0) {
      if (y !== -1 || top < -2.65 || fleck > .84) return
      return top < -1.3 ? "pond" : fleck < .13 ? "pearl" : "rivulet"
    }
    if (y > top + 1) return
    const crest = top > 4 && h > 8 && top > h * .62
    if (y === top + 1) {
      if (!crest || fleck > .45) return
      const bloom = wave(x / 6, z / 4, 652)
      return bloom < .26 ? "coral" : bloom < .4 ? "sakura" : bloom < .66 ? "foliage" : bloom < .77 ? "wisteria" : "ivory"
    }
    if (crest && y === top) return fleck < .68 ? "grass" : "meadow"
    if (y < top - 2) {
      const base = Math.min(
        rockTop(x - 1, z, a, b, h, seed), rockTop(x + 1, z, a, b, h, seed),
        rockTop(x, z - 1, a, b, h, seed), rockTop(x, z + 1, a, b, h, seed),
      )
      if (y < base) return
    }
    if (y <= 0) return fleck < .25 ? "deep" : "rock0"
    const strata = wave((x + y * .39) / 5, z / 11, seed + 41) + .2 * fleck
    return strata < .31 ? "rock0" : strata < .58 ? "rock1" : strata < .85 ? "rock2" : "rock3"
  },
}

export const cypress: Fill = {
  name: "意大利柏", preview: "laurel",
  apply({ local: [x, y, z], params: { height }, seed, random }) {
    const t = y / height
    const radius = 3.1 * Math.sin(Math.PI * (.07 + t * .89)) ** .5 * (1.05 - t * .44)
    const r = Math.hypot(x + .33 * Math.sin(y * .41), z - .27 * Math.sin(y * .64))
    if (r < 1 && t < .79) return "oak"
    if (t < .15 || r > radius + .84 * (random(4) - .46)) return
    const tip = wave(x + z, y / 2.41, seed) + t * .41 + x * .025
    return tip < .42 ? "firDark" : tip < .73 ? "laurel" : tip < 1.01 ? "firGreen" : "foliage"
  },
}

/** 九重葛沿窗台和城墙向下爬。主枝先定长度，再让间隙里露出深绿的叶子。 */
export const flowers: Fill = {
  name: "垂枝", preview: "rose",
  apply({ local: [x, y, z], params: { a, b, len, tone }, seed, random }) {
    const d = Math.hypot(x / a, z / b)
    const cluster = wave(x / 4, z / 2, seed)
    const tip = .25 + .72 * cluster + .26 * grain(Math.floor(x), Math.floor(z), seed)
    const height = -y / len
    if (d > 1.08 || height > tip * Math.sqrt(Math.max(0, 1 - d * d)) || y > 1.6 - .9 * d) return
    const sun = wave((x + z) / 2, y / 3, seed + 9) + .27 * random(2)
    if (sun < .45) return "laurel"
    if (sun < .65) return "foliage"
    if (sun < .74) return "fern"
    if (sun < .86) return tone ? "iris" : "ruby"
    return tone ? sun < .98 ? "wisteria" : "sakura" : sun < .99 ? "coral" : "rose"
  },
}

/** 让港前的海风穿过下层拱券。顶面留出住户从后门到露台的一条石板路。 */
export const colonnade: Fill = {
  name: "向海的走廊", preview: "stone",
  apply({ local: [xx, yy, zz] }) {
    const x = Math.floor(xx), y = Math.floor(yy), z = Math.floor(zz)
    const porch = Math.abs((x + 7) % 14 - 7), r = Math.hypot(7 - porch, Math.max(0, y - 9))
    if (y >= 21) {
      if (z === 182 && y < 23) return y === 21 ? "stone" : porch === 0 ? "gold" : "brassRail"
      return "air"
    }
    if (y === 20) return z >= 181 || x % 7 === 0 ? "chalk" : "stone"
    if (y === 19 && z > 176) return z === 182 ? "gold" : "copper"
    if (z < 178) return
    if (y < 3 && porch < 3) return y === 2 ? "copper" : "rock1"
    if (r > 5.32 && z < 182) {
      if (porch === 0 && z >= 180) return "chalk"
      if (r < 6.66) return z === 181 ? "silk" : "stone"
      if (r < 7.1 && z === 181) return "gold"
      if (y < 10) return "chalk"
      return z === 181 ? "sand" : "stone"
    }
    if (z === 179 && porch === 7 && y > 8) return y <= 10 ? "amber" : "iron"
  },
}

export function foreshore(): Part {
  const g = new Joinery()
  const bank = g.group("strand", undefined, "海鸟在这里降落")
  const m = hillside()
  const reefs = [
    [-202, 56, 9, 19, 9], [-198, 94, 12, 18, 7], [-185, 123, 20, 36, 14],
    [-193, 148, 16, 25, 16], [-181, 169, 29, 22, 15], [-154, 170, 14, 13, 9],
    [-211, 160, 12, 17, 7], [-204, 183, 9, 10, 5], [-217, 138, 10, 6, 3],
    [-61, 207, 10, 14, 12], [-56, 219, 8, 14, 5], [-46, 224, 6, 7, 4],
    [-20, 218, 12, 16, 12], [-8, 227, 15, 12, 8], [9, 228, 14, 9, 11], [20, 222, 14, 11, 12],
    [20, 237, 7, 6, 3], [-12, 242, 7, 9, 4], [29, 211, 8, 14, 6], [37, 180, 13, 17, 9],
    [52, 186, 9, 8, 5], [113, 177, 14, 8, 6], [132, 158, 12, 9, 7],
  ]
  for (const [x, z, a, b, h] of reefs) {
    const height = Math.ceil(1.27 * h) + 3
    bank.add({
      id: "ledge-" + x + "-" + z, kind: "box", fill: "reef", seed: Math.floor(grain(x, z, 971) * 1e6),
      center: [0, height / 2 - 1, 0], size: [2.4 * a + 6, height, 2.4 * b + 6],
      transform: { translate: [x, 0, z] }, params: { a, b, h },
    })
  }
  bank.box("arcades", "colonnade", [42.5, 15, 174.5], [85, 32, 17], { translate: [22, 0, 0] })
  const trees = [
    [-139, 1, 19], [-120, 1, 24], [-95, 0, 14], [-63, 1, 21], [-32, -18, 23],
    [-167, 33, 19], [-161, 37, 14], [-136, 34, 23], [-149, 77, 19], [-132, 78, 14],
    [-147, 99, 19], [-99, 101, 20], [-91, 100, 15], [-171, 136, 19], [-167, 132, 25],
    [-185, 159, 22], [-180, 161, 15], [-155, 160, 15], [-146, 171, 23],
    [-81, 117, 21], [-82, 141, 23], [-65, 159, 18], [-63, 179, 24],
    [17, 64, 19], [33, 58, 27], [-14, 25, 24], [39, 31, 17], [33, 3, 18],
    [37, 3, 13], [37, 97, 22], [68, 99, 17], [111, 137, 18],
    [20, 136, 16], [42, 136, 26], [58, 136, 19], [94, 135, 21],
    [15, 166, 19], [111, 163, 22], [116, 159, 16],
  ]
  for (const [x, z, height] of trees) {
    const base = x <= -180 && z > 150 ? 11 : m.height[index(x, z)]
    if (base < 0 || m.kerb[index(x, z)] > -1.5) continue
    bank.add({
      id: "cypress-" + x + "-" + z, kind: "box", fill: "cypress",
      center: [0, height / 2, 0], size: [7, height, 7],
      transform: { translate: [x + .5, base, z + .5] },
      seed: Math.floor(grain(x, z, 145) * 1e6), params: { height },
    })
  }
  const hanging = [
    [-149, 43, 101, 5, 3, 9], [-125, 43, 101, 9, 3, 11], [-111, 43, 101, 4, 2, 7],
    [-91, 43, 101, 8, 3, 9], [-140, 31, 157, 7, 3, 11], [-88, 31, 157, 7, 3, 10],
    [-134, 21, 188, 6, 2, 9], [-98, 21, 188, 8, 2, 11], [-61, 9, 214, 5, 4, 7],
    [-68, 68, 2, 9, 4, 25], [-58, 68, 2, 7, 4, 13], [-36, 68, 2, 5, 4, 21],
    [-12, 43, 57, 5, 2, 9], [36, 43, 57, 4, 2, 22], [90, 25, 134, 6, 2, 6],
    [38, 20, 182, 6, 3, 13], [68, 20, 182, 8, 3, 11], [94, 20, 182, 5, 3, 16],
    [19, 17, 220, 5, 4, 10], [-5, 17, 219, 5, 4, 9], [-27, 13, 201, 4, 3, 11],
  ]
  for (const [x, y, z, a, b, len] of hanging) {
    bank.add({
      id: "blooms-" + x + "-" + z, kind: "box", fill: "flowers",
      center: [0, 1 - len / 2, 0], size: [2.2 * a, len + 2, 2.2 * b],
      transform: { translate: [x, y, z] }, seed: Math.floor(grain(x, z, 732) * 1e6),
      params: { a, b, len, tone: +(grain(x, z, 433) < .41) },
    })
  }
  return g.parts[0]
}
