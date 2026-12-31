import type { Fills, Leaf, Palette, Point } from "astra-canvas"
import { inner, locate, width } from "./plan.ts"

const colors = ["#142547", "#1c3764", "#2d5387", "#4c6f9e", "#8090b1", "#b3abc1", "#daaf9f", "#f4a679", "#ffbf84", "#ffcf8b", "#ffe6ab"]
export const palette = {
  ...Object.fromEntries(colors.map((color, i) => ["air" + i, { color, name: "曦色 " + i, glow: 0.76, texture: 0.05 }])),
  porcelain: { name: "象牙瓷", color: "#fff0d3", pattern: "tile", texture: 0.16 },
  snow: { name: "釉白", color: "#fff9e9", texture: 0.08 },
  bone: { name: "暖灰石", color: "#d6c6ac", pattern: "brick", texture: 0.21 },
  shadow: { name: "鸽蓝", color: "#8194ae", texture: 0.19 },
  deep: { name: "暗面珐琅", color: "#344762", pattern: "metal", texture: 0.17 },
  brass: { name: "老黄铜", color: "#aa6533", pattern: "metal", texture: 0.17 },
  gilt: { name: "蜜金", color: "#edb257", pattern: "metal", texture: 0.13 },
  sunlit: { name: "薄金", color: "#ffe19d", glow: 0.25 },
  ribbon: { name: "一线朱红", color: "#e34826", texture: 0.07 },
  lamp: { name: "琥珀窗", color: "#ffbc54", glow: 0.94 },
  light: { name: "乳白灯芯", color: "#ffe1a3", glow: 0.85 },
  tile: { name: "廊下石", color: "#f2e4c7", pattern: "tile", texture: 0.24 },
  half: { name: "半级石", color: "#f2e4c7", pattern: "tile", shape: "slab", texture: 0.24 },
  halfEdge: { name: "半级阴线", color: "#9dabc1", shape: "slab", texture: 0.12 },
  glint: { name: "露水蓝", color: "#72baba", pattern: "water", texture: 0.18 },
  jade: { name: "孔雀釉", color: "#236c78", pattern: "water", texture: 0.22 },
  mint: { name: "浅水", color: "#a3d0c3", texture: 0.13 },
  sky: { name: "云影", color: "#8193b0", texture: 0.09 },
  rain: { name: "云底", color: "#526384", texture: 0.1 },
  dove: { name: "背光面", color: "#b3bfd4", texture: 0.07 },
  pale: { name: "湿云", color: "#dddfea", texture: 0.06 },
  vapor: { name: "晴云", color: "#fff5ed", texture: 0.07 },
  lip: { name: "受光云缘", color: "#ffe0bd", glow: 0.16 },
  sun: { name: "试景日心", color: "#ffec99", glow: 1 },
  rim: { name: "试景日缘", color: "#ffa63e", glow: 1 },
} satisfies Palette

export const fills: Fills = {
  tread: {
    name: "行进的半级", preview: "tile",
    apply({ local: [x, y, z], params, random }) {
      const { s, d } = locate(x, z)
      const margin = Math.min(d - inner(s), width - d)
      const layer = Math.ceil(params.top) - Math.ceil(y)
      if (layer >= 2) return margin < 0.95 ? "brass" : "shadow"
      if (layer === 1) return margin < 0.9 ? "gilt" : "bone"
      if (params.top % 1) return margin < 1.58 ? "halfEdge" : "half"
      if (margin < 0.8) return "porcelain"
      if (margin < 1.6) return "shadow"
      if (s > 118 && s < 173) {
        const u = Math.abs((s + 3) % 8 - 4)
        if (Math.abs(d) > 1.8) return u < 0.68 ? "gilt" : "deep"
        const seam = u + Math.abs(d)
        if (seam < 0.6) return "gilt"
        if (seam < 1.7) return "shadow"
      } else if (Math.abs(d) < 0.42 && Math.cos(s * Math.PI / 4) > 0.95) return "gilt"
      return random() > 0.93 ? "porcelain" : "tile"
    },
  },
  colonnade: {
    name: "石柱铜箍", preview: "porcelain",
    apply({ uvw: [, v] }) {
      if (v < 0.14) return "brass"
      if (v > 0.78) return v < 0.91 ? "gilt" : "deep"
      return "porcelain"
    },
  },
  fog: {
    name: "临海云调", preview: "pale",
    apply({ local: [x, y, z], uvw: [, v], random, params }) {
      if (params.vault) {
        const { d } = locate(x, z)
        if (y > 0 && y < 10.6 && Math.abs(d) < 4.62) return
      }
      if (params.bank && y > 10.7 + Math.min(0, (x - z - 45) * 0.46)) return
      const light = v * 0.67 + (y + 8) * 0.017 + (random() - 0.5) * 0.09 + (params.bright ?? 0)
      return light > 0.95 ? "lip" : light > 0.78 ? "vapor" : light > 0.65 ? "pale"
        : light > 0.49 ? "dove" : light > 0.31 ? "sky" : "rain"
    },
  },
  goldCloud: {
    name: "薄金云堤", preview: "vapor",
    apply({ local: [x, y, z], random }) {
      if (y > 10) return "lip"
      const v = y + Math.sin((x + z) * 0.37) * 0.78 + random()
      return v > 8 ? "vapor" : v > 6 ? "pale" : v > 4 ? "dove" : "sky"
    },
  },
  pool: {
    name: "一滴水", preview: "jade",
    apply({ local: [x, , z], random }) {
      const r = Math.hypot(x - 0.5, z - 0.5)
      const blend = Math.cos(r * 2.2) + Math.sin(z * 0.83) * 0.27 + random() * 0.39
      return blend > 1.12 ? "mint" : blend > 0.6 ? "glint" : "jade"
    },
  },
  atmosphere: {
    name: "试景日晕", preview: "air4",
    apply({ local: [x, y, z], random }) {
      const scale = 254 / ((x - z) / Math.SQRT2 - 20)
      const v = scale * (x + z - 1) / Math.SQRT2 - 18
      const h = (y - 4) * scale - 130
      const r = Math.hypot(v, h * 0.96)
      const band = 4.1 - 0.038 * h + 0.24 * Math.cos(v * 0.055 + h * 0.12)
      const halo = 8.4 * Math.exp(-Math.max(0, r - 16) / 48)
      const rays = Math.pow(Math.cos(10 * Math.atan2(h, v)), 12) * 0.13 * halo
      return "air" + Math.max(0, Math.min(10, Math.floor(band + halo + rays + random() * 1.25 - 0.63)))
    },
  },
  solar: {
    name: "日轮试景", preview: "sun",
    apply({ uvw: [u, v, w] }) {
      return (u - w) * 0.64 + v * 0.42 < 0.04 ? "sun" : "rim"
    },
  },
}

export function line(id: string, fill: string, points: Point[], radius = 0.68): Leaf {
  return { id, kind: "line", fill, radius, points }
}
export function cube(id: string, fill: string, center: Point, size: Point): Leaf {
  return { id, kind: "box", fill, center, size }
}
export function column(id: string, fill: string, x: number, z: number, y0: number, y1: number, r: number): Leaf {
  return { id, kind: "cylinder", fill, center: [x, (y0 + y1) / 2, z], height: y1 - y0, radius: r }
}
