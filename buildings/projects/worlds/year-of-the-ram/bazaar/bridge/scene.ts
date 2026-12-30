import { defineBuilding, type Sample } from "astra-canvas"
import { box, cells, clamp } from "../joinery.ts"
import { stone, festival, timber, tiles } from "../materials.ts"

// 岸顶与最低一级同高。中间几级用双格踏面，半砖高差可直接走过。
function arch(s: Sample) {
  const [x, y, z] = cells(s)
  const { run, half, tone } = s.params
  const i = run - Math.abs(x), edge = Math.abs(z) === half
  const rise = Math.min(6, Math.ceil(i * 0.63))
  const top = Math.ceil(rise / 2)
  const foot = i <= 3 || Math.abs(x) === 3
  const post = edge && (Math.abs(x) % 5 === 0 || i === 0)
  if (y === top && !edge) {
    if (rise % 2 !== 0) return tone ? "ginger" : "marble"
    if (Math.abs(z) === half - 1) return i % 4 === 0 ? "wick" : tone ? "jamb" : "stone"
    return tone ? "cedar" : i % 3 === 0 ? "ivory" : "stone"
  }
  if (y <= top) {
    if (!foot && y < top - 1) return
    if (edge && y === top - 1) return foot ? "wick" : "gold"
    return y === top ? "crimson" : "beam"
  }
  if (!edge) return
  if (y <= top + 1) return post ? "jamb" : "rail"
  if (y === top + 2) return post ? "gold" : "ginger"
  if (post && y === top + 3) return i === 0 || !x ? "lamp" : "gilt"
}

export default defineBuilding({
  name: "水巷 · 双鲤桥", namespace: "ram-fair-bridge",
  palette: { ...timber, ...tiles, ...festival, ...stone },
  params: { run: 12, half: 3, tone: 0 },
  normalize(p) { return { run: clamp(p.run, 9, 20), half: clamp(p.half, 2, 6), tone: +!!p.tone } },
  fills: { arch: { name: "朱栏石券", preview: "cedar", apply: arch } },
  build({ params: p }) {
    return [box("deck", "arch", [-p.run, 0, -p.half], [p.run, 6, p.half], p)]
  },
})
