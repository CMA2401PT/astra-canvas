import type { Sample } from "astra-canvas"

// 柱外皮贴近柱网边界。分间时保留明间，余下的柱距按立面长度等分。
function post(u: number, span: number) {
  const first = span <= 9 ? span : span <= 12 ? 4 : 6
  const count = Math.max(1, Math.round((span - first) / 8))
  const pitch = (span - first) / count
  return pitch ? Math.round(first + Math.max(0, Math.round((u - first) / pitch)) * pitch) : first
}

export function frame({ local: [X, Y, Z], params: { a, b, top, upper, gate, cross, tone, motif } }: Sample) {
  const x = Math.abs(Math.floor(X)),
    y = Math.floor(Y),
    z = Math.abs(Math.floor(Z))
  const front = z - b >= x - a
  const u = front ? x : z,
    span = front ? a : b
  const out = front ? z - b : x - a
  const center = post(u, span)
  const gap = Math.abs(u - center + (upper ? 0 : 0.5))
  const col = gap < 1
  const opening = (gate && x < 3) || (cross && z < 3)
  const gold = tone === 1 ? "coin" : "birch"
  if (!y) {
    if (out > 2 && !opening) return
    if (out === 2) return upper ? "vermilion" : "marble"
    if (out === 1 || out === 0) return upper ? "birch" : "slate"
    if (x === 3 || z === 3) return "ink"
    if (x < 3 || z < 3) return upper ? "oak" : "limestone"
    return "wood"
  }
  if (opening && y <= (upper ? 7 : 9)) return
  const high = top - y
  // 顶楼宝座露出一圈透空窗，托起攒尖顶。
  if (top === 5) {
    if (out > 1) return
    if (high === 1) return out === 1 ? gold : "vermilion"
    if (!out) return col ? "vermilion" : u % 2 ? "screen" : "lamp"
    if (out === -1) return "ink"
    return
  }

  // 出挑斗拱分三层，各层交替出跳。正面悬灯避开门洞。
  if (high <= 4) {
    const corner = Math.max(0, u - span)
    const tip = gap <= 1.5 || corner > 0
    if (high === 1 && out <= 3)
      return out === 3 ? (u % 2 ? "ink" : "birch") : out === 2 ? "cinnabar" : out === 1 ? "mint" : "wood"
    if (out < 0) {
      if (out === -1) return high === 2 ? "ink" : high === 3 ? "mint" : "vermilion"
      if (out === -2 && high === 2) return "birch"
    }
    if (out === 0)
      return high === 4 ? "vermilion" : col ? gold : high === 3 ? "azure" : u % 2 ? "ink" : "cinnabar"
    if (out === 1 && high === 4 && col) return gold
    if (out > 0 && high === 3 && out <= 2 && tip) return col || corner ? "cinnabar" : gold
    if (out > 0 && high === 2 && out <= 3 && (tip || out === 1))
      return col || corner ? "coin" : tip ? gold : "azure"
  }
  if (out > 0) {
    if (out === 2 && y <= 2 && !(front && gate && u <= 4) && !(!front && cross && u <= 4)) {
      if (u > span || col) return y === 2 ? gold : "vermilion"
      return y === 1 ? "rail" : "halfGold"
    }
    if (out === 2 && u === center && high >= 4 && high <= 7)
      return high === 4 ? "screen" : high === 5 ? "cinnabar" : high === 6 ? "lamp" : "tassel"
    return
  }
  if (col && out >= (upper ? 0 : -1)) return y === 1 ? "base" : y === 2 || high === 5 ? gold : "vermilion"

  // 围廊在柱与墙之间。窗扇外侧留一格刻出棂、窗楣及菱形花心。
  const recess = upper ? 3 : 4
  const wall = out + recess
  if (wall === 0 || wall === 1) {
    const half = span - recess
    const edge = u === half
    const main = u <= 3
    const slot = main ? u : Math.abs(((u - 4) % 7) - 3)
    const sill = upper ? 2 : 3
    const cap = top - 5
    if (wall === 1) {
      if (y === sill - 1 || y === cap) return main ? gold : "cinnabar"
      if (y > sill - 1 && y < cap) {
        if (edge || slot === 3) return "vermilion"
        if (slot === 2) return "ink"
        if (slot === 0 || y === sill || y === cap - 1) return "screen"
        if ((y + motif) % 4 === 0) return "halfGold"
      }
      if (main && opening) return "coin"
      return
    }
    if (edge || slot === 3) return "vermilion"
    if (y < sill) return y === 1 ? "base" : "ink"
    if (y >= cap) return y === cap + 1 ? "azure" : "ink"
    if (slot === 2 || y === sill || y === cap - 1) return "wood"
    return (y + motif) % 5 === 1 ? "light" : "porcelain"
  }
  if (out < -recess && high === 2 && x === 4 && z % 6 === 0) return "lamp"
}

export function portico({ local: [X, Y, Z], params: { side, tone } }: Sample) {
  const x = Math.abs(Math.floor(X)),
    y = Math.floor(Y),
    z = Math.floor(Z) * side
  if (!y) {
    if (x > 9) return
    if (x > 7 || z === 7) return "marble"
    return x === 3 ? "ink" : x < 3 ? "limestone" : "slate"
  }
  if (x < 3 && y <= 9) return
  const post = x === 6 || x === 7
  if ((z === 2 || z === 3 || z === -4) && post)
    return y === 1 ? "base" : y === 2 || y === 9 ? "birch" : "vermilion"
  if (z === 5 && y <= 10 && x <= 3 && y >= 9) return x === 3 ? "coin" : x === 0 ? "azure" : "ink"
  if (y === 10 && z <= 6 && x <= 9) return z === 6 || x === 9 ? (x % 2 ? "birch" : "ink") : "vermilion"
  if (y === 9 && z === 4 && x <= 8) return post || x === 0 ? "coin" : "azure"
  if (y === 9 && z >= -4 && z <= 5 && x >= 5 && x <= 8) return x === 8 ? "cinnabar" : "birch"
  if (y === 8 && (z === 4 || z === 1) && post) return "coin"
  if (z === 5 && x === 6 && y > 4)
    return y >= 8 ? "screen" : y === 6 ? "lamp" : y === 5 ? "tassel" : "vermilion"
  if (x === 9 && y <= 2 && z <= 4) return y === 2 ? "halfGold" : z % 4 === 0 ? "vermilion" : "rail"
  if (z === 6 && x === 9 && y >= 8) return y === 9 ? "lamp" : "pin"
}
