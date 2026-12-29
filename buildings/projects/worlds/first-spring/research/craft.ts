import type { Camera, Fills, Leaf, Node, Palette, Point } from "astra-canvas"

// Furniture and paths use inclusive cell addresses. Half-cell translations keep
// every radial design centred on a single block, including its finial.
export const tau = Math.PI * 2
export const polar = (r: number, y: number, a: number): Point => [r * Math.sin(a), y, r * Math.cos(a)]
export const mod = (n: number, period: number) => ((n % period) + period) % period
export const offset = ([x, y, z]: Point, dx: number, dy: number, dz: number): Point => [x + dx, y + dy, z + dz]
export const range = (n: number, f: (i: number) => Point) => Array.from({ length: n }, (_, i) => f(i))
export function camera(id: string, name: string, eye: Point, target: Point, fov = 45, ortho?: number): Camera {
  return { id, name, eye, target, fov, ...(ortho && { ortho }), rect: [0, 0, 1, 1] }
}

type Params = Record<string, number>

export class Craft {
  readonly parts: Node[] = []
  prefix: string

  constructor(prefix = "") {
    this.prefix = prefix
  }

  add(part: Leaf) {
    this.parts.push({ ...part, id: this.prefix + part.id })
  }

  group(id: string, name: string, at: Point = [0, 0, 0], rotate: number | Point = 0) {
    const c = new Craft(this.prefix + id + "-")
    this.parts.push({
      id: this.prefix + id,
      name,
      kind: "group",
      transform: { translate: at, rotate },
      children: c.parts,
    })
    return c
  }

  box(id: string, [x, y, z]: Point, [x1, y1, z1]: Point, fill: string, params?: Params) {
    // A cell diagonal is the narrowest square guaranteed to hit a centre
    // at every azimuth. Rotated vials and lanterns otherwise vanish at 45°.
    const w = x === x1 && z === z1 ? 1.415 : 1
    this.add({
      id,
      kind: "box",
      fill,
      params,
      center: [(x1 + x + 1) / 2, (y1 + y + 1) / 2, (z1 + z + 1) / 2],
      size: [Math.abs(x1 - x) + w, Math.abs(y1 - y) + 1, Math.abs(z1 - z) + w],
    })
  }

  tile(id: string, [x, y, z]: Point, fill: string) {
    this.box(id, [x, y, z], [x, y, z], fill)
  }

  disc(id: string, [x, y, z]: Point, r: number, h: number, fill: string, options?: Params | number) {
    const topRadius = typeof options === "number" ? options : undefined
    const params = typeof options === "object" ? options : undefined
    this.add({
      id,
      kind: "cylinder",
      center: [x + 0.5, y + h / 2, z + 0.5],
      radius: r,
      topRadius,
      height: h,
      fill,
      params,
    })
  }

  band(id: string, at: Point, inner: number, outer: number, h: number, material: string) {
    this.disc(id, at, outer, h, "trim-" + material, { r: inner })
  }

  bulb(id: string, [x, y, z]: Point, radii: Point, fill: string, params?: Params) {
    this.add({ id, kind: "ellipsoid", center: [x + 0.5, y + 0.5, z + 0.5], radii, fill, params })
  }

  line(id: string, points: Point[], fill: string, radius = 0, params?: Params) {
    // Break simultaneous voxel-boundary crossings on the thinnest diagonals.
    const path = points.map((p) => (radius ? offset(p, 0.5, 0.5, 0.5) : offset(p, 0.5021, 0.5007, 0.5033)))
    this.add({ id, kind: "line", points: path, radius, fill, params })
  }

  arc(id: string, r: number, y: number, fill: string, radius = 0, a = 0, b = tau, x = 0, z = 0) {
    const n = Math.max(6, Math.ceil(Math.abs(b - a) * Math.sqrt(r)))
    this.line(
      id,
      range(n + 1, (i) => offset(polar(r, y, a + (i / n) * (b - a)), x, 0, z)),
      fill,
      radius,
    )
  }
}

export const palette: Palette = {
  pearl: { name: "贝母瓷", color: "#fff6e4", pattern: "tile", texture: 0.08 },
  bone: { name: "象牙石", color: "#e0d4bd", pattern: "tile", texture: 0.16 },
  mist: { name: "霜银", color: "#c0d2d9", pattern: "metal", texture: 0.13 },
  champagne: { name: "白金箔", color: "#f9ca73", pattern: "metal", texture: 0.14 },
  honey: { name: "黄铜", color: "#cc873d", pattern: "metal", texture: 0.17 },
  tea: { name: "棕铜", color: "#965536", pattern: "metal", texture: 0.18 },
  saffron: { name: "熔盐导管", color: "#ff761e", glow: 0.42 },
  lamp: { name: "蜜灯", color: "#ffd070", glow: 0.78 },
  milk: { name: "乳白灯", color: "#fff5c5", glow: 0.7 },
  indicator: { name: "温标", color: "#6cf7ec", glow: 0.5 },
  iron: { name: "黛蓝钢", color: "#344553", pattern: "metal", texture: 0.16 },
  shark: { name: "晴雨蓝", color: "#56717e", pattern: "metal", texture: 0.17 },
  turquoise: { name: "孔雀釉", color: "#218582", pattern: "metal", texture: 0.17 },
  glint: { name: "翡翠釉", color: "#5cbeb3", pattern: "tile", texture: 0.2 },
  pane: { name: "弧面玻璃", color: "#65c6dc", pattern: "glass", opacity: 0.24, texture: 0.13 },
  lagoon: { name: "绿荫玻璃", color: "#418fb4", pattern: "glass", opacity: 0.41, texture: 0.16 },
  sun: { name: "香槟玻璃", color: "#ffc56c", pattern: "glass", opacity: 0.41 },
  cobalt: { name: "钴玻璃", color: "#234260", pattern: "glass", opacity: 0.73 },
  fence: { name: "金属扶手", color: "#81624d", shape: "fence", pattern: "metal" },
  pinewood: { name: "松木", color: "#b5794d", pattern: "plank" },
  elm: { name: "榆木", color: "#e0b377", pattern: "plank" },
  coffee: { name: "梨木", color: "#673c33", pattern: "plank" },
  bark: { name: "山樱树皮", color: "#643f3f", texture: 0.48 },
  seed: { name: "红果", color: "#fa463c", pattern: "leaf" },
  nasturtium: { name: "旱金莲", color: "#ffa627", pattern: "leaf" },
  clematis: { name: "铁线莲", color: "#9875c8", pattern: "leaf" },
  rose: { name: "蔷薇", color: "#ee618a", pattern: "leaf" },
  sakura: { name: "八重樱", color: "#ff98af", pattern: "leaf" },
  blush: { name: "染井樱", color: "#ffced0", pattern: "leaf" },
  moss: { name: "苔床", color: "#70a43f", texture: 0.41 },
  herb: { name: "药草", color: "#c3cf4b", pattern: "leaf" },
  fern: { name: "春蕨", color: "#83b349", pattern: "leaf" },
  grove: { name: "乔木", color: "#508444", pattern: "leaf" },
  holly: { name: "冬青", color: "#266249", pattern: "leaf" },
  stream: { name: "温泉浅水", color: "#38c9bb", pattern: "water", texture: 0.22 },
  riffle: { name: "泉光", color: "#88e4d2", pattern: "water", texture: 0.14 },
  linen: { name: "灰蓝布", color: "#59939b", texture: 0.41 },
  books: { name: "馆藏", color: "#a36341", pattern: "brick" },
  desk: { name: "工作台", color: "#bf8a52", pattern: "plank" },
  pad: { name: "薄座", color: "#ad6946", pattern: "plank", shape: "slab" },
}

export const fills: Fills = {
  herbarium: {
    name: "苗圃",
    preview: "fern",
    apply({ random, uvw: [, h], params: p }) {
      if (h < 0.5) return "moss"
      const tone = p.tone ?? 0
      if (random(1) < 0.36) return random(2) < 0.5 ? "fern" : "grove"
      if (random(1) < 0.53) return
      if (random(1) < 0.62) return ["clematis", "rose", "nasturtium", "blush"][tone]
      return random(2) < 0.1 ? "daisy" : ["bluebell", "tulip", "dandelion", "daisy"][tone]
    },
  },
  crown: {
    name: "花叶云",
    preview: "sakura",
    apply({ uvw: [u, v, w], params, random }) {
      const s = (u - 0.5) ** 2 + (v - 0.5) ** 2 + (w - 0.5) ** 2
      if (s > 0.178 + 0.096 * random()) return
      const f = v * 0.56 + random(1) * 0.45
      const shades = [
        ["holly", "grove", "fern", "herb"],
        ["rose", "rose", "sakura", "blush"],
        ["grove", "nasturtium", "nasturtium", "champagne"],
        ["holly", "clematis", "clematis", "blush"],
      ]
      return shades[params.tone ?? 0][f < 0.28 ? 0 : f < 0.51 ? 1 : f < 0.71 ? 2 : 3]
    },
  },
  ivy: {
    name: "垂藤",
    preview: "grove",
    apply({ uvw: [, v], random, params: p }) {
      if (random() < 0.18 + 0.2 * (1 - v)) return ["herb", "rose", "nasturtium", "clematis", "sakura"][p.tone ?? 0]
      return v > 0.6 ? "holly" : random(1) < 0.42 ? "grove" : "fern"
    },
  },
  spring: {
    name: "温泉",
    preview: "stream",
    apply({ local: [x, , z], random }) {
      return Math.cos(x * 0.9 + z * 0.3) + Math.sin(x * 0.3 - z) + random() > 2.12 ? "riffle" : "stream"
    },
  },
  tiles: {
    name: "嵌线地砖",
    preview: "bone",
    apply({ local: [x, , z] }) {
      const t = Math.round(x + z - 1),
        q = Math.round(x - z)
      if (t % 12 === 0 && q % 12 === 0) return "honey"
      return t % 12 === 0 || q % 12 === 0 ? "bone" : "pearl"
    },
  },
}

for (const material of [
  "pearl",
  "bone",
  "mist",
  "champagne",
  "honey",
  "milk",
  "iron",
  "shark",
  "glint",
  "turquoise",
  "fence",
  "pane",
  "lagoon",
  "elm",
  "fern",
  "grove",
  "coffee",
  "lamp",
  "indicator",
  "saffron",
  "tea",
  "sun",
  "cobalt",
]) {
  fills["trim-" + material] = {
    name: palette[material].name + "环",
    preview: material,
    apply({ local: [x, , z], part, params: p }) {
      if (part.kind !== "cylinder") return
      if (Math.hypot(x - part.center[0], z - part.center[2]) >= p.r) return material
    },
  }
}

// Local +Z faces out; the origin is the centre of the cell, not its NW corner.
export function radial(c: Craft, id: string, name: string, angle: number, at: Point = [0, 0, 0]) {
  const s = 0.5 * Math.sin(angle),
    d = 0.5 * Math.cos(angle)
  return c.group(id, name, offset(at, 0.5 - d - s, 0, 0.5 - d + s), (angle / tau) * 360)
}

/** Give each inspection camera its own viewport in Studio’s multi-camera view. */
export function gallery(list: Camera[], share = 0.62) {
  const n = list.length - 1
  return list.map(
    (view, i): Camera => ({
      ...view,
      rect: i === 0 ? [0, 0, share, 1] : [share, (i - 1) / n, 1 - share, 1 / n],
    }),
  )
}
