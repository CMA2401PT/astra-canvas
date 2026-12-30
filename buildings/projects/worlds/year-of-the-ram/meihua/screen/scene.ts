import { defineBuilding, type Sample } from "astra-canvas"
import { festival, timber, stone } from "../../bazaar/materials.ts"
import { box, cells, clamp } from "../../bazaar/joinery.ts"
import { porcelain } from "../materials.ts"

// 横轴为墙长，月洞门在当地 x=0。墙的两面都作包边，入口可从园外辨认。
function fretwork(p: Sample) {
  const [x, y, z] = cells(p)
  const { left, right, gate } = p.params
  const length = x < 0 ? left : right
  const u = Math.abs(x), v = Math.abs(z)
  const end = length - u
  if (gate && u <= 6) {
    if (y <= 8) {
      const opening = [0, 1, 2, 3, 3, 3, 2, 1, -1][y]
      const edge = [0, 3, 4, 4, 4, 4, 4, 3, 2][y]
      if (u <= opening) return
      if (u <= edge) {
        if (v < 2) return y === 1 ? "tileGrey" : "charcoal"
        return
      }
      if (v === 2 && u === 5) {
        if (y === 8) return "carve"
        if (y === 7 || y === 5) return "crimson"
        if (y === 6) return "flame"
        if (y === 4) return "tassel"
      }
      if (v === 1 && u === 5) {
        if (y === 1) return "ring"
        if (y === 8) return "beam"
        return "tileAsh"
      }
      if (v === 0) return y === 1 ? "tileGrey" : "wall"
      return
    }
    const rise = u === 6 ? 1 : 0
    if (y === 9 && v < 2) return v ? "beam" : "tileGrey"
    if (y === 10 && v === 2 && !rise) return "flatGrey"
    if (y === 10 && v < 2) return "tileGrey"
    if (y === 10 && rise) return "beam"
    if (y === 11) return rise ? v ? "capGrey" : "tileAsh" : !v ? "lipHalf" : undefined
    if (y === 12 && !v && rise) return "lipHalf"
    return
  }
  // 方胜、海棠两种漏窗，留出真空隙，可透墙望水。
  if (v > 1) return
  const next = u - (gate ? 11 : 0)
  const center = Math.round(next / 9)
  const d = Math.abs(next - center * 9)
  const tall = Math.abs(y - 4)
  const bay = next - center * 9 + end >= 3 && (!gate || center >= 0)
  if (y === 9 && !v) return end === 0 ? "tileAsh" : "lipHalf"
  if (y === 8) return v ? "flatGrey" : "tileGrey"
  if (y > 7) return
  if (end === 0) {
    if (v) return y === 1 ? "flatGrey" : y === 7 ? "capGrey" : undefined
    return "ash"
  }
  if (v) return
  if (y === 1) return "tileGrey"
  if (d <= 2 && tall <= 2 && bay) {
    if (center % 2 && d + tall > 3) return "wall"
    if (tall === 2 || d === 2) return "beam"
    if (!tall && d === 0) return (center % 2) ? "rattan" : "wick"
    return "screen"
  }
  return "wall"
}

export default defineBuilding({
  name: "梅坞 · 月洞漏窗", namespace: "ram-plum-moon",
  params: { left: 17, right: 17, gate: 1 },
  normalize: p => ({ left: clamp(p.left, 7, 42), right: clamp(p.right, 7, 42), gate: +!!p.gate }),
  palette: { ...festival, ...timber, ...stone, ...porcelain },
  fills: { gatework: { name: "月洞与抱框", preview: "wall", apply: fretwork } },
  build({ params: p }) {
    return [box("wall", "gatework", [-p.left, 1, -2], [p.right, 12, 2], p)]
  },
  cameras: [
    { id: "moon", name: "月洞门", eye: [9.5, 6, 33.5], target: [0.5, 5, 0.5], fov: 37, rect: [0, 0, 1, 1] },
  ],
})
