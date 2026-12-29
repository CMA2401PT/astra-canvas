import { defineBuilding, type Node, type Sample } from "astra-canvas"

// 每圈按离檐边的格数收进。短边收完就是正脊，方亭会自然收为攒尖。
// 檐中起坡缓，靠脊加陡。角部起翘只取决于离最近屋角的距离，
// 因此拉长为廊桥时，檐中仍然水平，两头的曲线也不会被拉扁。
function profile(t: number, rise: number) {
  return 2.5 + (rise - 2.5) * (0.24 * t + 0.76 * t ** 1.85)
}

function tiles({ local: [cx, cy, cz], params: { a, b, rise, flare } }: Sample) {
  const x = Math.abs(Math.floor(cx)),
    z = Math.abs(Math.floor(cz)),
    y = Math.floor(cy)
  const i = a - x,
    j = b - z
  const inset = Math.min(i, j),
    corner = Math.max(i, j)
  const run = Math.min(a, b)
  const along = i < j ? z : x
  const lift = flare * Math.max(0, 1 - corner / (run * 0.82)) ** 2
  const hip = i === j,
    crest = inset === run
  // 深色瓦垄每四格一条，半砖形成明暗；浅色垂脊比相邻筒瓦高一格。
  const rib = along % 4 === 0 && inset > 0 && corner - inset > 1
  const surface = profile(inset / run, rise) + lift + (crest || hip ? 1 : rib ? 0.5 : 0)
  const halfSteps = Math.round(2 * surface)
  const top = Math.ceil(halfSteps / 2) - 1
  if (y > top) return
  if (y === top) {
    if (crest || hip) return "jade"
    if (inset === 0) return halfSteps % 2 ? "jadeHalf" : "jade"
    if (run >= 10 && inset > run / 3 && corner - inset === 1) return "patina"
    return halfSteps % 2 ? "tileHalf" : "tile"
  }
  const below = top - y
  if (!inset) {
    if (below === 1) return along % 8 === 0 ? "lacquer" : "cinnabar"
    if (below === 2 && (along % 2 === 0 || hip)) return hip ? "brass" : "rafter"
    return
  }
  if (y === 0 && inset >= 2) return
  if ((crest || hip) && below === 1) return "jade"
  if (inset === 1 && below === 2) return along % 2 === 0 ? "lacquer" : "beam"
  if (below <= Math.max(1, Math.ceil(((rise - 2) * 1.7) / run))) return "tile"
}

// 最下层是一整面木顶。井字梁与壁边的斗拱共用木色，方便接不同柱距。
function ceiling({ local: [x, , z], params: { a, b } }: Sample) {
  const i = a - Math.abs(Math.floor(x)),
    j = b - Math.abs(Math.floor(z))
  if (Math.min(i, j) === 2) return (Math.max(i, j) - 2) % 4 === 0 ? "brass" : "cinnabar"
  if (Math.min(i, j) === 3 || i % 5 === 0 || j % 5 === 0) return "beam"
  return "wood"
}

export default defineBuilding({
  name: "碧瓦飞檐",
  params: { width: 31, depth: 23, rise: 10, flare: 3, finial: 1, cutWidth: 0, cutDepth: 0 },
  palette: {
    tile: { name: "孔雀绿瓦", color: "#28594f", pattern: "tile", texture: 0.38 },
    tileHalf: { name: "半叠瓦", color: "#33695e", pattern: "tile", shape: "slab", texture: 0.42 },
    jade: { name: "水绿脊", color: "#6cb7ab", pattern: "tile" },
    patina: { name: "铜绿脊肩", color: "#52887e", pattern: "tile" },
    jadeHalf: { name: "水绿滴水", color: "#6cb7ab", pattern: "tile", shape: "slab" },
    beam: { name: "栗色大梁", color: "#573622", pattern: "plank" },
    wood: { name: "木顶", color: "#955e3c", pattern: "plank" },
    cinnabar: { name: "朱砂封檐", color: "#ac3e2c" },
    lacquer: { name: "丹漆檩", color: "#b65331", pattern: "plank" },
    rafter: { name: "金漆椽", color: "#dfb465", pattern: "plank" },
    giltHalf: { name: "金叶", color: "#dfb465", shape: "slab", pattern: "plank" },
    brass: { name: "鎏金", color: "#f5bf40", pattern: "metal", glow: 0.16 },
    pin: { name: "金簪", color: "#ebbd61", shape: "fence" },
    knob: { name: "碧玉扣", color: "#68afa5", shape: "fence" },
  },
  fills: {
    roof: { name: "曲面瓦垄", preview: "tile", apply: tiles },
    rim: { name: "朱檐", preview: "cinnabar", apply: tiles },
    soffit: { name: "井字木顶", preview: "wood", apply: ceiling },
  },
  build({ params }) {
    const { width, depth } = params
    if (![width, depth].every((n) => Number.isSafeInteger(n) && n >= 9 && n % 2))
      throw Error("屋顶宽深须为不小于 9 的奇数（含出檐）")
    const a = (width - 1) / 2,
      b = (depth - 1) / 2
    const rise = Math.max(4, Math.round(params.rise))
    const flare = Math.max(0, Math.min(params.flare, rise - 3))
    const run = Math.min(a, b),
      ridge = Math.abs(a - b)
    const cut = params.cutWidth > 0 && params.cutDepth > 0
    const cx = cut ? Math.floor(params.cutWidth / 2) : -1
    const cz = cut ? Math.floor(params.cutDepth / 2) : -1
    if (cx >= a || cz >= b) throw Error("檐口须留在天井以外，请缩小开口")
    const parts: Node[] = []
    const inCourt = (x: number, z: number) => Math.abs(x) <= cx && Math.abs(z) <= cz
    parts.push({
      id: "ceiling",
      kind: "box",
      name: "承檐木顶",
      fill: "soffit",
      params: { a, b },
      center: [0.5, 0.5, 0.5],
      size: [width - 4, 1, depth - 4],
    })
    // 每一进用至多四条窄带，天井只裁掉相交的部分。保留每一圈稳定的编号。
    for (let s = 0; s <= run; s++) {
      const x = a - s,
        z = b - s
      const low =
        s < 2 ? 0 : Math.max(1, Math.floor(profile(s / run, rise)) - Math.ceil(((rise - 2) * 1.7) / run) - 2)

      function strip(id: string, x0: number, x1: number, z0: number, z1: number) {
        if (x0 > x1 || z0 > z1) return
        if (x0 >= -cx && x1 <= cx && z0 >= -cz && z1 <= cz) return
        if (x0 < -cx && x1 > cx && z0 >= -cz && z1 <= cz) {
          strip(id + "w", x0, -cx - 1, z0, z1)
          strip(id + "e", cx + 1, x1, z0, z1)
          return
        }
        if (z0 < -cz && z1 > cz && x0 >= -cx && x1 <= cx) {
          strip(id + "n", x0, x1, z0, -cz - 1)
          strip(id + "s", x0, x1, cz + 1, z1)
          return
        }
        // 只在起翘最明显的外三圈分出翼角，保留长廊的整条直檐。
        const span = Math.max(1, Math.floor(run / 4))
        if (s < 3 && flare && (x1 - x0 > 2 * span || z1 - z0 > 2 * span) && id.length === 1) {
          const dx = x1 > x0 ? span : 0,
            dz = z1 > z0 ? span : 0
          strip(id + "a", x0, x0 + Math.max(0, dx - 1), z0, z0 + Math.max(0, dz - 1))
          strip(id + "b", x0 + dx, x1 - dx, z0 + dz, z1 - dz)
          strip(id + "c", x1 - Math.max(0, dx - 1), x1, z1 - Math.max(0, dz - 1), z1)
          return
        }
        const reach = Math.max(
          a - Math.max(Math.abs(x0), Math.abs(x1)),
          b - Math.max(Math.abs(z0), Math.abs(z1)),
        )
        const lift = flare * Math.max(0, 1 - reach / (run * 0.82)) ** 2
        const high = Math.ceil(profile(s / run, rise) + lift + (reach === s || s === run ? 1 : s ? 0.5 : 0))
        parts.push({
          kind: "box",
          fill: s ? "roof" : "rim",
          id: "course-" + s + "-" + id,
          params: { a, b, rise, flare },
          center: [(x0 + x1 + 1) / 2, (low + high) / 2, (z0 + z1 + 1) / 2],
          size: [x1 - x0 + 1, high - low, z1 - z0 + 1],
        })
      }
      for (const sign of [-1, 1]) {
        if (z || sign > 0) strip(sign > 0 ? "s" : "n", -x, x, sign * z, sign * z)
        if (x || sign > 0) strip(sign > 0 ? "e" : "w", sign * x, sign * x, 1 - z, z - 1)
      }
    }
    function detail(id: string, x: number, y: number, z: number, fill: string) {
      if (!inCourt(x, z))
        parts.push({ id, kind: "box", fill, center: [x + 0.5, y + 0.5, z + 0.5], size: [1, 1, 1] })
    }
    // 四角缀铜铃。短正脊收为单顶，长脊两端回勾出鸱尾。
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        const id = "corner-" + i + "-" + j
        const tip = Math.ceil(Math.round(2 * flare + 7) / 2) - 1
        detail(id + "-tile", i * a, tip + 1, j * b, "knob")
        detail(id + "-pin", i * a, tip + 2, j * b, "pin")
      }
    if (ridge >= 3 && !inCourt(a >= b ? ridge : 0, a >= b ? 0 : ridge))
      for (const sign of [-1, 1]) {
        const crest = (id: string, t: number, h: number, fill: string) =>
          detail("tail-" + sign + "-" + id, a >= b ? sign * t : 0, rise + h, a >= b ? 0 : sign * t, fill)
        crest("heel", ridge - 1, 1, "jadeHalf")
        crest("base", ridge, 1, "jade")
        crest("nose", ridge + 1, 1, "jade")
        crest("gilt", ridge + 1, 2, "brass")
        crest("tip", ridge + 2, 2, "jadeHalf")
        crest("horn", ridge + 1, 3, "pin")
        for (let t = 6; t < ridge - 2; t += 6) crest("stud-" + t, t, 1, "giltHalf")
      }
    if (params.finial && !cut) {
      detail("crown", 0, rise + 1, 0, "jade")
      detail("orb", 0, rise + 2, 0, "brass")
      detail("stem", 0, rise + 3, 0, "pin")
      detail("spire", 0, rise + 4, 0, "pin")
      for (const sign of [-1, 1]) {
        detail("wing-x" + sign, sign, rise + 1, 0, "jade")
        detail("wing-z" + sign, 0, rise + 1, sign, "jade")
        if (run >= 9) {
          detail("petal-x" + sign, sign, rise + 2, 0, "giltHalf")
          detail("petal-z" + sign, 0, rise + 2, sign, "giltHalf")
        }
      }
    }
    return parts
  },
})
