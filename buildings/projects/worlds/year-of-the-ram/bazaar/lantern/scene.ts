import { defineBuilding, type Sample } from "astra-canvas"
import { box, cells, clamp } from "../joinery.ts"
import { festival, timber } from "../materials.ts"

// 锚点是灯绳最下面一格。整串向下垂，正面与背面都能看见灯芯。
function porcelain(p: Sample) {
  const [x, y, z] = cells(p)
  const { kind, tone } = p.params
  const u = Math.abs(x), v = Math.abs(z)
  const k = -y
  const axis = !u && !v
  const cloth = tone ? "ribbon" : "scarlet"
  const glow = tone ? "ice" : "flame"
  if (kind === 0) return ["chain", "crimson", glow, "crimson", "tassel", "hook"][k]
  if (kind === 1) {
    if (axis) return ["chain", "gold", glow, "light", glow, "gold", "tassel", "tassel"][k]
    if (k === 3) return u + v === 2 ? "crimson" : glow
    if (k === 2 || k === 4) return u + v === 1 ? cloth : undefined
    return
  }
  if (kind === 2) {
    const ring = Math.max(u, v), r = u + v
    if (!k) return axis ? "chain" : undefined
    if (k === 1 || k === 7) return r <= 1 ? "gold" : undefined
    if (k === 2 || k === 6) return ring <= 1 ? (axis ? glow : cloth) : undefined
    if (k <= 5) {
      if (r > 3) return
      if (ring < 2) return "light"
      if (k === 4) return r === 2 ? "light" : tone ? "ribbon" : "glaze"
      return r === 2 ? (tone ? "ice" : "tangerine") : cloth
    }
    if (k === 8 && r === 1 && !v) return "tassel"
    if (axis) return k === 10 ? "hook" : "tassel"
    return
  }

  // 梅花结下，每一截爆竹分成红纸、金箍、引线三段。
  if (k < 5) {
    const r = u + Math.abs(k - 2)
    if (v) return r === 0 ? "gold" : undefined
    if (r > 2) return
    if (!r) return "light"
    return r === 1 ? "crimson" : cloth
  }
  if (axis) return k === 5 || k === 12 ? "gold" : k === 13 ? "flame" : k > 13 ? "tassel" : "chain"
  if (kind === 4 || k > 12 || !u) return
  const cycle = Math.floor((k - 5) / 2)
  if (u === 1 && z === 0 && k % 2) return "scarlet"
  if (z !== (cycle % 2 === 0 ? 1 : 0)) return
  if (u === 1) return k % 2 ? "scarlet" : "crimson"
  if (u === 2) return k % 2 ? undefined : (cycle % 2 ? "flame" : "gold")
}

export const drop = [6, 8, 11, 17, 11]

export default defineBuilding({
  name: "一绳春色 · 宫灯与爆竹", namespace: "ram-fair-lantern",
  params: { kind: 2, tone: 0 },
  palette: { ...timber, ...festival },
  normalize(p) { return { kind: clamp(p.kind, 0, 4), tone: +!!p.tone } },
  fills: { lightbox: { name: "灯笼与流苏", preview: "scarlet", apply: porcelain } },
  build({ params: p }) {
    const r = Math.min(2, p.kind)
    const depth = p.kind > 2 ? 1 : r
    return [box("lamp", "lightbox", [-r, 1 - drop[p.kind], -depth], [r, 0, depth], p)]
  },
  cameras: [{ id: "lamp", name: "彩灯", eye: [6, -1, 18], target: [0.5, -5, 0.5], fov: 37, rect: [0, 0, 1, 1] }],
})
