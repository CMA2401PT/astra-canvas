import { defineBuilding, type Sample } from "astra-canvas"

// 春之小径 B13，从 5 格灯身挑出 7、9、11 格的三道檐。砖柱与发光的灯芯分离。
const defaults = { width: 11, height: 8, tone: 0 }
export function beaconPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const r = Math.max(4, Math.min(9, Math.round((p.width - 1) / 2)))
  const post = Math.round(r * 0.45),
    h = Math.max(5, Math.min(24, Math.round(p.height)))
  const eave = h + r - post - 1,
    peak = eave + r
  return { post, r, h, eave, peak, width: r * 2 + 1, height: peak + 8, tone: +!!p.tone }
}

function lantern({ local, params: p }: Sample) {
  const [x, y, z] = local.map(Math.floor).map(Math.abs)
  const a = Math.max(x, z),
    b = Math.min(x, z)
  const { r, post, h, peak, eave } = p
  const trim = p.tone ? "gold" : "vermilion",
    roof = p.tone ? "jade" : "brown",
    pier = p.tone ? "ink" : "brick"
  if (y >= peak && a <= 1) {
    if (y === peak + 4 || y === peak + 5) return a + b <= 1 ? trim : undefined
    if (!a) return y > peak + 5 ? "pin" : roof
    if (y === peak && a === 1) return roof
    return
  }
  if (y < h) {
    if (a === post && b === post) return !y || y === h - 1 ? "stone" : pier
    const rail = Math.floor(h / 2)
    if (a === post) {
      if (!y || y === h - 1) return pier
      if (y === rail) return trim
      if (b === 0 || (y === rail + 1 && b === post - 1)) return "lath"
    }
    if (a < post) {
      if (!y || y === h - 1) return "wall"
      return b === post - 1 ? "wall" : p.tone ? "moon" : "sun"
    }
    if (y >= h - 2 && a === post + 1 && b === post) return trim
    return
  }
  // 斗拱逐格外伸，檐角上举，盖瓦向刹柱收拢。
  const lift = Math.max(0, b - r + 2),
    d = r - a
  const top = eave + lift + Math.round(d * (0.35 + (0.65 * d) / r))
  if (a === r && b === r && y > top && y <= top + 2) return y === top + 1 ? "stone" : "pin"
  if (y === top) return !d ? (b === r ? trim : "lip" + p.tone) : d === 1 ? trim : roof
  if (y === top - 1 || (y === top - 2 && d >= 2)) return !d ? trim : roof
  if (y <= eave && a <= post + (y - h) + 1) {
    if (y === eave || (y === eave - 1 && b >= post - 1)) return "stone"
    if (a <= post || b === post || b === 0 || a === b) return pier
  }
  if (lift && y < top && y >= eave - 1) return "stone"
}
export default defineBuilding({
  namespace: "shared-haru-beacon",
  name: "春径 · 四隅檐灯",
  params: defaults,
  environment: "ink",
  palette: {
    brick: { name: "赤砖", color: "#914837", pattern: "brick" },
    wall: { name: "白瓷", color: "#f5f0e4" },
    jade: { name: "青釉", color: "#479289", pattern: "tile" },
    ink: { name: "青石", color: "#30464b" },
    sun: { name: "绢灯", color: "#ffdf9c", glow: 0.7 },
    moon: { name: "玉灯", color: "#e9fffb", glow: 0.65 },
    brown: { name: "茶瓦", color: "#54351d", pattern: "plank" },
    gold: { name: "铜沿", color: "#ca8042" },
    vermilion: { name: "朱漆", color: "#d66e43" },
    stone: { name: "灰托", color: "#87847c", pattern: "brick" },
    lip0: { name: "朱边", color: "#bd5b33", shape: "slab" },
    lip1: { name: "铜边", color: "#ca8042", shape: "slab" },
    lath: { name: "灯棂", color: "#65401f", shape: "fence" },
    pin: { name: "刹尖", color: "#b69c5e", shape: "fence" },
  },
  fills: { lantern: { name: "挑檐与灯芯", preview: "sun", apply: lantern } },
  build({ params }) {
    const p = beaconPlan(params)
    return [
      {
        id: "beacon",
        kind: "box",
        fill: "lantern",
        params: p,
        size: [p.width, p.height, p.width],
        center: [0.5, p.height / 2, 0.5],
      },
    ]
  },
})
