import { defineBuilding, type Sample } from "astra-canvas"
import { stone, finish, clamp } from "../../../parts/stone-arch/forum-portico/stone.ts"

// Roman City B6 的圆厅中心是 X16 Z15，墙外贴柱、瓦顶层层退进，中间留方形天窗。
const defaults = { radius: 15, height: 16, tone: 0, glass: 0 }
export function rotundaPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const r = clamp(p.radius, 11, 31),
    h = clamp(p.height, 12, 30)
  const eye = Math.max(2, Math.round(r * 0.2))
  const rise = Math.round(r * 0.4),
    oculus = h + rise
  const count = 4 * Math.max(2, Math.round((Math.PI * (r - 1)) / 15))
  return {
    r,
    h,
    eye,
    rise,
    count,
    oculus,
    tone: +!!p.tone,
    glass: +!!p.glass,
    width: r * 2 + 3,
    depth: r * 2 + 3,
    height: oculus + 3,
  }
}

function hall({ local, params: p }: Sample) {
  const [u, y, v] = local.map(Math.floor)
  const x = Math.abs(u),
    z = Math.abs(v),
    { r, h, eye, oculus, rise, count } = p
  const d = Math.hypot(x, z),
    ring = Math.round(d),
    square = Math.max(x, z)
  // 由半径决定开间数。按到最近窗心的弧长排贴柱、窗框和圆头拱。
  const angle = Math.atan2(x, z),
    k = (angle * count) / (2 * Math.PI)
  const bay = Math.abs(k - Math.round(k)),
    arc = (2 * Math.PI * (r - 1)) / count
  const pier = (0.5 - bay) * arc < 1.15
  const main = v > 0 && x <= 3
  if (y === 0) {
    if (ring > r + 1) return
    if (main && ring > r - 4) return x === 3 ? "ocean" : "iris"
    if (ring >= r - 3) return ring === r - 2 ? "gold" : "cut"
    if (ring === r - 4 || ring === eye + 2) return "ocean"
    if (ring <= eye + 1) return ring === eye + 1 ? "gold" : Math.abs(x - z) <= 1 ? "ocean" : "cream"
    return bay < 0.1 ? "gold" : (x + z) % 3 ? "wall" : "cut"
  }
  if (y < h) {
    if (ring < r - 3 || ring > r || (main && y <= 9)) return
    const line = ring === r - 2 || ring === r - 1
    if (y < 3 || y >= h - 2) {
      if (!line && !pier && y === 2) return
      return y === 1 ? "bevel" : y === 2 ? "cut" : y === h - 1 ? "gold" : "cut"
    }
    if (main || (v > 0 && x === 4)) {
      if (!line && ring < r - 1) return
      if (x === 4) return y === 10 || y === 3 ? "gold" : "bevel"
      if (y === 10) return !x ? "honey" : "band"
      if (y === 11) return "ocean"
      const seal = x + Math.abs(y - Math.floor((h + 9) / 2))
      if (seal <= 1) return "light"
      if (seal === 2) return "gold"
      return ring === r ? undefined : "cut"
    }
    if (pier) {
      if (ring === r - 3) return y === 3 || y === h - 3 ? "bevel" : undefined
      return y === 3 || y === h - 3 ? "bevel" : ring === r ? "wall" : "cut"
    }
    if (!line) return
    const a = bay * arc
    const arch = Math.hypot(a, Math.max(0, y - h + 7))
    if (y === 4) return "gold"
    if (y > 4 && arch < 2) {
      if (ring === r - 2) return "glass"
      if (y === h - 7) return "gold"
      if (a < 0.55) return "rail"
      return
    }
    if (arch < 3 && y > 4) return y === h - 5 && a < 0.6 ? "gold" : "cream"
    return y === h - 3 ? "ocean" : "wall"
  }
  if (ring > r + 1) return
  if (square <= eye + 1) {
    if (square < eye) return y === oculus && p.glass ? "glass" : undefined
    if (y === oculus + 2 && x === z && square === eye) return "honey"
    if (y === oculus + 1 && square === eye) return x === z ? "red" : "rail"
    if (y === oculus) return square === eye ? "red" : "brickHalf"
    if (y === oculus - 1) return "ocean"
    if (y === oculus - 2) return "iris"
    if (y === oculus - 3) return "gold"
    return
  }
  const t = Math.min(1, (d - eye) / (r - eye))
  const top = h + Math.round((rise - 1) * (1 - t ** 1.45))
  const below = top - y
  if (below < 0) return
  if (ring >= r) return y === h ? (ring === r ? "band" : "cut") : "red"
  if (!below) return (top - h) % 2 ? "red" : "brick"
  if (below === 1) return "band"
  if (below === 2) return bay < 0.09 ? "bevel" : "ocean"
}

export default defineBuilding({
  namespace: "shared-forum-rotunda",
  name: "天光 · 铜窗圆厅",
  params: defaults,
  environment: "ink",
  palette: stone,
  fills: {
    drum: {
      name: "环列壁柱与拱窗",
      preview: "wall",
      apply(s) {
        return finish(s.params.tone, hall(s))
      },
    },
    roof: {
      name: "环阶穹顶与天窗",
      preview: "red",
      apply(s) {
        return finish(s.params.tone, hall(s))
      },
    },
  },
  cameras: [
    {
      id: "hall",
      name: "天窗",
      eye: [65, 61, 90],
      target: [0, 11, 0],
      ortho: 38,
      fov: 43,
      rect: [0, 0, 0.7, 1],
    },
    {
      id: "large",
      name: "大殿",
      eye: [-70, 66, 101],
      target: [0, 15, 0],
      ortho: 54,
      fov: 40,
      rect: [0.7, 0, 0.3, 1],
    },
  ],
  build({ params }) {
    const p = rotundaPlan(params)
    return [
      {
        id: "drum",
        kind: "box",
        fill: "drum",
        params: p,
        center: [0.5, p.h / 2, 0.5],
        size: [p.width, p.h, p.depth],
      },
      {
        id: "lantern",
        kind: "box",
        fill: "roof",
        params: p,
        center: [0.5, (p.h + p.height) / 2, 0.5],
        size: [p.width, p.height - p.h, p.depth],
      },
    ]
  },
})
