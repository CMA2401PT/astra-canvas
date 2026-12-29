import { defineBuilding } from "astra-canvas"
import { cover, joinedTiles, roofPalette, type Bay } from "./tiles.ts"
export { cover, joinedTiles, roofPalette, roofField, type Bay } from "./tiles.ts"

export const defaults = { form: 0, width: 75, depth: 25, wing: 19, reach: 30, rise: 0, tone: 0 }

// form 0 丁字、1 曲尺、2 十字、3 三合、4 回字。主屋正中格作原点，抱厦朝南。
export function eaves(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const half = (v: number, min: number, max: number) => Math.max(min, Math.min(max, Math.floor((v - 1) / 2)))
  const a = half(p.width, 21, 90),
    b = half(p.depth, 8, 25),
    c = half(p.wing, 8, Math.min(b, Math.floor((a - 5) / 2)))
  const form = Math.max(0, Math.min(4, Math.round(p.form)))
  const end = b + Math.max(form === 4 ? 2 * c + 9 : 5, Math.min(110, Math.round(p.reach)))
  const bays: Bay[] = [[-a, -b, a, b]]
  if (form === 0 || form === 2) bays.push([-c, form === 2 ? -end : -b, c, end])
  else {
    bays.push([-a, -b, 2 * c - a, end])
    if (form >= 3) bays.push([a - 2 * c, -b, a, end])
    if (form === 4) bays.push([-a, end - 2 * c, a, end])
  }
  return bays
}

export default defineBuilding({
  name: "连檐 · 合坡瓦顶",
  environment: "ink",
  params: defaults,
  palette: roofPalette,
  fills: { joinedTiles },
  build({ params }) {
    return [cover("roof", eaves(params), params)]
  },
})
