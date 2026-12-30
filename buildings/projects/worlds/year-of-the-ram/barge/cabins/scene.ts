import { defineBuilding, type Sample } from "astra-canvas"
import { camera, clamp, Workshop } from "../../joinery.ts"
import { enamels } from "../../lacquer.ts"

const sides = [-1, 1]

// 主楼露台的南舷留出两格宽上楼口，北侧临窗是海图案。
function gallery({ local: [X, , Z] }: Sample) {
  const x = Math.floor(X),
    z = Math.floor(Z),
    u = Math.abs(x + 13),
    v = Math.abs(z)
  if (z >= 2 && z <= 3 && x >= -14 && x <= -9) return
  if (u === 9 || v === 7) return (x + z) % 6 ? "brass" : "lamp"
  if (u === 8 || v === 6) return "tile"
  if (u === 7 || v === 5) return "teal"
  if (u === 5 || v === 4) return "board"
  if (u <= 2 && v <= 2) return u + v === 2 ? "ochre" : u || v ? "cinnabar" : "candle"
  return "oak"
}

// 两座屋面一高一低，屋脊让出桅杆，椽头下压一道琥珀光。
function roof({ local: [X, Y, Z], params: { mid, base, a, b, h } }: Sample) {
  const x = Math.abs(Math.floor(X) - mid),
    z = Math.abs(Math.floor(Z)),
    y = Math.floor(Y) - base
  const i = a - x,
    j = b - z,
    u = Math.min(i, j),
    corner = Math.max(i, j)
  const sweep = 3 * clamp(1 - corner / 4.5) ** 2
  const pitch = clamp(Math.min(i / 3.9, j / b))
  const hip = i === j && j <= 3
  const ridge = z === 0 && i >= 4
  const top = 0.86 + h * pitch ** 2.25 + sweep
  const step = Math.round(2 * top)
  const y0 = Math.ceil(step / 2) + (ridge || hip ? 1 : 0)
  const d = y - y0
  if (ridge && d === -2) return "tile"
  if (corner === 0 && d === -2) return "lacquer"
  if (corner === 0 && d === 1) return "brass"
  if (corner === 0 && d === 2) return "knot"
  if (z === 0 && i === 4 && d === 1) return "brass"
  if (z === 0 && (i === 3 || i === 4) && d === 2) return "knot"
  if (!d) {
    if (hip || ridge) return "brass"
    if (!u) return corner % 3 ? "teal" : "brass"
    if (i === 3 && j >= 4) return "brass"
    if (i > 3 && x % 3 === 0) return "teal"
    return step % 2 ? "hip" : "tile"
  }
  if (d > 0) return
  if (!u && d === -1) return corner % 3 === 0 ? "lamp" : "lacquer"
  if (!u) return
  if (d === -1) return hip || ridge ? "ochre" : "tile"
  if (i === 3 && j >= 4) return y === 1 || !z ? "ink" : "glass"
  if (!y) return x % 3 === 0 || z % 3 === 0 ? "wood" : x % 3 === 1 && z % 3 === 1 ? "candle" : "cinnabar"
}

function roofAt(s: Workshop, id: string, mid: number, base: number, a: number, b: number, h: number) {
  s.box(id, "flying", [mid - a, base, -b], [mid + a, base + h + 4, b], { mid, base, a, b, h })
  for (const k of sides)
    for (const q of sides) {
      const p = mid + q * (a - 1),
        v = k * (b - 1)
      s.box("rosette" + id + k + q, "brass", [p, base, v], [p, base + 2, v])
      s.box("finial" + id + k + q, "lamp", [p, base - 1, v])
      s.box("frill" + id + k + q, "rail", [p, base - 2, v])
    }
}

function frame(s: Workshop, id: string, x: number, z: number, lo: number, hi: number) {
  s.box(id + "-shoe", "wood", [x, lo, z])
  s.box(id + "-shaft", "lacquer", [x, lo + 1, z], [x, hi - 1, z])
  s.box(id + "-ring", "brass", [x, hi - 1, z])
  s.box(id + "-key", "ochre", [x - 1, hi, z], [x + 1, hi, z])
  s.box(id + "-bracket", "ink", [x, hi, z])
}

function teahouse(s: Workshop) {
  s.box("landing", "gallery", [-22, 10, -7], [-4, 10, 7])
  roofAt(s, "upper", -13, 16, 10, 8, 3.75)
  for (const k of sides) {
    const z = k * 5
    s.box("sill" + k, "wine", [-20, 5, z], [-6, 5, z])
    s.box("lintel" + k, "lacquer", [-20, 9, z], [-6, 9, z])
    s.box("paper" + k, "glass", [-20, 6, z], [-6, 8, z])
    s.box("lower-rail" + k, "rail", [-22, 11, k * 7], [-4, 11, k * 7])
    s.box("upper-beam" + k, "lacquer", [-21, 15, z], [-5, 15, z])
    for (const x of [-20, -15, -11, -6]) {
      const id = x + "." + k
      frame(s, "post" + id, x, z, 5, 9)
      frame(s, "balcony" + id, x, z, 11, 15)
      s.box("beam" + id, "brass", [x, 9, k * 6])
      if (x !== -6) s.box("lattice" + id, "cord", [x + 2, 6, z], [x + 2, 8, z])
      s.box("lintel-light" + id, "lamp", [x, 14, k * 6])
      s.box("top-post" + id, "lacquer", [x, 11, k * 7])
      s.box("top-cap" + id, "brass", [x, 12, k * 7])
      if (x !== -6) s.box("gilt" + id, "candle", [x + 1, 8, z])
    }
    s.box("bulkhead" + k, "cinnabar", [-13 + k * 7, 5, -4], [-13 + k * 7, 9, 4])
    s.box("porch" + k, "air", [-13 + k * 7, 5, -1], [-13 + k * 7, 8, 1])
    s.box("walk" + k, "rail", [-13 + k * 9, 11, -6], [-13 + k * 9, 11, 6])
    for (const q of sides) {
      const id = k + "." + q
      s.box("jamb" + id, "lacquer", [-13 + k * 7, 5, q * 2], [-13 + k * 7, 9, q * 2])
      s.box("jamb-cap" + id, "brass", [-13 + k * 7, 8, q * 2])
      s.box("screen" + id, "teaGlass", [-13 + k * 7, 6, q * 3], [-13 + k * 7, 8, q * 3])
      s.box("bead" + id, "lamp", [-13 + k * 7, 7, q * 4])
    }
  }

  // 六级登楼。首级在舱内地板的上一格，梯眼全部净空。
  for (let i = 0; i < 6; ++i) {
    const x = -9 - i
    if (i) s.box("under-" + i, "board", [x, 5, 2], [x, 4 + i, 3])
    s.box("stair-" + i, "up", [x, 5 + i, 2], [x, 5 + i, 3])
  }
  s.box("guard", "rail", [-14, 11, 1], [-9, 11, 1])
  s.box("guard-end", "rail", [-9, 11, 2], [-9, 11, 3])
  s.box("guard-side", "rail", [-14, 11, 4], [-10, 11, 4])
  s.box("counter", "board", [-18, 5, -4], [-8, 5, -3])
  for (const [i, key] of ["barrel", "work", "maps", "ender"].entries()) s.box("trunk-" + i, key, [-8 - i, 5, -3])
  s.box("display", "shelf", [-18, 6, -4], [-14, 7, -4])
  s.box("rice", "cake", [-16, 6, -3])
  s.box("blossom", "azalea", [-18, 6, -3])
  s.box("candles", "wax", [-14, 6, -3])
  s.box("stool", "slat", [-17, 5, 3], [-15, 5, 3])
  s.box("light", "lantern", [-12, 6, -3])
  s.box("recess", "lamp", [-13, 9, 0])
  s.box("long-table", "wood", [-17, 11, -3], [-9, 11, -3])
  s.box("buffet", "barrel", [-16, 11, -3])
  s.box("branches", "azalea", [-17, 12, -3])
  s.box("bell", "gong", [-15, 12, -3])
  s.box("incense", "wax", [-9, 12, -3])
  // 木板托底的五音，按宫、商、角、徵、羽排开，上方留空供音符盒发声。
  for (const [i, key] of ["do", "re", "mi", "sol", "la"].entries()) s.box("lute-" + i, key, [-14 + i, 11, -3])
  s.box("cushions", "ledge", [-12, 11, -1], [-10, 11, -1])
}

function foredeck(s: Workshop) {
  roofAt(s, "canopy", 10, 11, 7, 7, 3)
  for (const k of sides) {
    const z = k * 4
    s.box("arch" + k, "ink", [4, 10, z], [16, 10, z])
    s.box("seat" + k, "ledge", [7, 5, k * 2], [12, 5, k * 2])
    s.box("feast" + k, "board", [7, 5, z], [13, 5, z])
    s.box("food" + k, "cake", [8, 6, z])
    s.box("petals" + k, "wax", [7, 6, z])
    s.box("melon" + k, "melon", [9, 6, z])
    s.box("fruits" + k, "squash", [11, 6, z])
    s.box("spring" + k, "azalea", [12, 6, z])
    s.box("wax" + k, "wax", [13, 6, z])
    for (const x of [5, 10, 15]) {
      const tag = "fore" + k + "." + x
      frame(s, tag, x, z, 5, 10)
      s.box("face" + tag, "lamp", [x, 9, k * 5])
      s.box("panel" + tag, "redGlass", [x, 8, k * 5])
    }
    s.box("recess" + k, "brass", [5, 9, z], [5, 9, k * 3])
    s.box("gifts" + k, "barrel", [16, 5, k * 2])
  }
  s.box("shade", "knot", [10, 9, 0], [10, 10, 0])
  s.box("lotus", "lamp", [10, 8, 0])
  s.box("under", "brass", [10, 7, 0])
}

export default defineBuilding({
  name: "听潮馆与年夜席",
  namespace: "meiting-cabins",
  environment: "ink",
  palette: {
    ...enamels(
      "barrel board brass candle cinnabar cord ender glass hip ink knot lacquer lamp lantern ledge oak ochre rail redGlass slat teaGlass teal tile wine wood work",
    ),
    do: { name: "宫", color: "#87593e", pattern: "plank" },
    re: { name: "商", color: "#96674b", pattern: "plank" },
    mi: { name: "角", color: "#87593e", pattern: "plank" },
    sol: { name: "徵", color: "#96674b", pattern: "plank" },
    la: { name: "羽", color: "#87593e", pattern: "plank" },
    melon: { name: "瓜果", color: "#99aa31", pattern: "grain" },
    shelf: { name: "海图柜", color: "#835430", pattern: "plank" },
    maps: { name: "制图台", color: "#936049", pattern: "plank" },
    up: { name: "登楼阶", color: "#983925", shape: "slab" },
    azalea: { name: "插花", color: "#bd619a", shape: "flower" },
    squash: { name: "金瓜", color: "#ff8d1e", pattern: "grain" },
    cake: { name: "年糕", color: "#ffeddd", shape: "slab" },
    wax: { name: "喜烛", color: "#f65c26", shape: "flower", glow: 0.95 },
    gong: { name: "迎春铃", color: "#ffd843", pattern: "metal" },
  },
  fills: {
    gallery: { name: "听潮台", preview: "oak", apply: gallery },
    flying: { name: "起翘花檐", preview: "tile", apply: roof },
  },
  build() {
    const s = new Workshop()
    teahouse(s)
    foredeck(s)
    return s.parts
  },
  cameras: [
    camera("hall", "舫内", [-4.5, 6.65, 0.5], [-13, 6.7, 0.5], 78),
    camera("roof", "重檐", [10, 25, 44], [-3, 11, 0], 38),
  ],
})
