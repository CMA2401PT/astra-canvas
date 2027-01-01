import type { Camera, Group, Leaf, Material, Palette, Part, Point, Transform } from "astra-canvas"
import { clamp as clampRange, lerp, TAU } from "astra-canvas"

export const tau = TAU
export const clamp = (v: number, a = 0, b = 1) => clampRange(v, a, b)
export const mix = lerp
export const seq = <T>(n: number, f: (t: number, i: number) => T): T[] =>
  Array.from({ length: n + 1 }, (_, i) => f(i / n, i))
export const offset = (p: Point, q: Point): Point => [p[0] + q[0], p[1] + q[1], p[2] + q[2]]
export const polar = (a: number, r: number, y: number, zScale = 1): Point => [
  r * Math.cos(a),
  y,
  zScale * r * sinOr(a),
]
function sinOr(a: number) {
  return Math.sin(a)
}
export const lens = (
  id: string,
  name: string,
  eye: Point,
  target: Point,
  fov = 44,
  ortho?: number,
  rect: Camera["rect"] = [0, 0, 1, 1],
): Camera => ({ id, name, eye, target, fov, rect, ...(ortho ? { ortho } : {}) })

export function translated(cameras: Camera[], d: Point): Camera[] {
  return cameras.map((c) => ({ ...c, eye: offset(c.eye, d), target: offset(c.target, d) }))
}

export const swatch = (
  name: string,
  color: string,
  texture = 0.07,
  pattern?: Material["pattern"],
  glow = 0,
  extra: Partial<Material> = {},
): Material => ({ name, color, texture, ...(pattern && { pattern }), ...(glow > 0 && { glow }), ...extra })

export const pigment = {
  paper: swatch("书页 · 象牙", "#ffefd2", 0.12),
  edge: swatch("切口 · 烫金", "#ffcc7c", 0.12, "metal", 0.08),
  shadow: swatch("纸背 · 鸽蓝", "#858ca4", 0.21),
  vellum: swatch("羊皮纸", "#edc591", 0.2),
  chalk: swatch("瓷白石", "#fff8e8", 0.14),
  stone: swatch("米灰石灰岩", "#ddc6a6", 0.31, "brick"),
  ash: swatch("灰紫岩", "#9e9291", 0.26, "brick"),
  shade: swatch("暮色阴面", "#4d536a", 0.29, "brick"),
  iron: swatch("蓝铁梁", "#29394f", 0.11, "metal"),
  ink: swatch("墨蓝", "#142437", 0.15),
  heart: swatch("球 · 朱红", "#f33623", 0.07, undefined, 0.25),
  lacquer: swatch("朱漆", "#c22d21", 0.09),
  copper: swatch("熟铜", "#b36337", 0.19, "metal"),
  bronze: swatch("老铜", "#703823", 0.2, "metal"),
  gold: swatch("黄铜光边", "#eda653", 0.16, "metal", 0.06),
  green: swatch("孔雀绿铜", "#24777e", 0.22, "metal"),
  foam: swatch("海盐青", "#76c3bb", 0.14),
  persimmon: swatch("陶红", "#c9653f", 0.33, "brick"),
  wine: swatch("黯红", "#822e30", 0.24, "brick"),
  umber: swatch("橡木", "#81462d", 0.3, "plank"),
  keel: swatch("龙骨木", "#482932", 0.21, "plank"),
  ashwood: swatch("桅木", "#cf8749", 0.28, "plank"),
  amber: swatch("琥珀灯", "#ffad41", 0.09, undefined, 0.84),
  flame: swatch("灯芯", "#fff2ab", 0.03, undefined, 1),
  azure: swatch("微蓝星砂", "#87ddff", 0.03, undefined, 0.72),
  panes: swatch("深海窗", "#246187", 0.11, "glass", 0, { opacity: 0.79 }),
  smoke: swatch("蒸汽", "#e5dece", 0.24),
  darkLeaf: swatch("背光绿", "#2f5758", 0.32, "leaf"),
  fern: swatch("绿苔", "#60835e", 0.44, "leaf"),
  bud: swatch("新芽", "#adc656", 0.3, "leaf"),
  petal: swatch("海滨开花", "#ff9e86", 0.13, "leaf"),
}

export const paints = (...ids: (keyof typeof pigment)[]): Palette =>
  Object.fromEntries(ids.map((k) => [k, pigment[k]]))

/**
 * 层级化建筑构件装配器（Joinery DSL）。
 * 每个子组自动附加稳定前缀，同时提供中心盒、闭合整数格 span 以及常用石阶、护栏与拱券原语。
 */
export class Joinery {
  parts: Part[] = []
  private prefix = ""

  add<T extends Part>(part: T): T {
    part.id = this.prefix + part.id
    this.parts.push(part)
    return part
  }

  group(id: string, transform?: Transform, name?: string): Joinery {
    const nested = new Joinery()
    nested.prefix = this.prefix + id + "."
    this.add<Group>({ id, transform, name, kind: "group", children: nested.parts })
    return nested
  }

  box(id: string, fill: string, center: Point, size: Point, transform?: Transform): Leaf {
    return this.add({ id, kind: "box", fill, center, size, transform })
  }

  /** 按两个包含端点的整数格坐标（支持两个 Point 元组或 6 个数值）放置长方体，消除手算半格中心偏移。 */
  span(id: string, fill: string, a: Point, b?: Point): Leaf
  span(id: string, fill: string, x: number, y: number, z: number, x1?: number, y1?: number, z1?: number): Leaf
  span(
    id: string,
    fill: string,
    aOrX: Point | number,
    bOrY?: Point | number,
    z?: number,
    x1?: number,
    y1?: number,
    z1?: number,
  ): Leaf {
    if (Array.isArray(aOrX)) {
      const [ax, ay, az] = aOrX
      const [bx, by, bz] = Array.isArray(bOrY) ? bOrY : aOrX
      return this.box(
        id,
        fill,
        [(ax + bx + 1) / 2, (ay + by + 1) / 2, (az + bz + 1) / 2],
        [Math.abs(ax - bx) + 1, Math.abs(ay - by) + 1, Math.abs(az - bz) + 1],
      )
    }
    const x = aOrX as number
    const y = bOrY as number
    const zz = z as number
    const xx1 = x1 ?? x
    const yy1 = y1 ?? y
    const zz1 = z1 ?? zz
    return this.box(
      id,
      fill,
      [(x + xx1 + 1) / 2, (y + yy1 + 1) / 2, (zz + zz1 + 1) / 2],
      [Math.abs(x - xx1) + 1, Math.abs(y - yy1) + 1, Math.abs(zz - zz1) + 1],
    )
  }

  oval(id: string, fill: string, center: Point, radii: Point, transform?: Transform): Leaf {
    return this.add({ id, fill, kind: "ellipsoid", center, radii, transform })
  }

  cylinder(
    id: string,
    fill: string,
    center: Point,
    radius: number,
    height: number,
    topRadius?: number,
    transform?: Transform,
  ): Leaf {
    return this.add({ id, fill, kind: "cylinder", center, radius, height, topRadius, transform })
  }

  ring(id: string, fill: string, center: Point, radius: number, tube: number, transform?: Transform): Leaf {
    return this.add({ id, fill, kind: "ring", center, radius, tube, transform })
  }

  line(id: string, fill: string, points: Point[], radius = 0, smooth = false): Leaf {
    return this.add({ id, fill, kind: "line", points, radius, smooth })
  }

  face(id: string, fill: string, points: Point[], thickness = 0): Leaf {
    return this.add({ id, fill, kind: "face", points, thickness })
  }

  strip(id: string, fill: string, a: Point[], b: Point[], thickness = 0): Leaf {
    const triangles: [number, number, number][] = []
    const points = a.flatMap((v, i) => [v, b[i]])
    for (let i = 0; i < points.length - 2; i += 2) triangles.push([i, i + 1, i + 2], [i + 2, i + 1, i + 3])
    return this.add({ id, fill, kind: "face", points, triangles, thickness })
  }

  /** 程序化带侧栏石阶（沿局部 +Z 逐级升高，起点为底级前缘中心）。 */
  stairFlight(
    id: string,
    options: {
      at: Point
      width: number
      rise: number
      run?: number
      rotate?: number
      treadFill?: string
      cheekFill?: string
      railFill?: string
    },
  ): Joinery {
    const {
      at,
      width,
      rise,
      run = Math.max(rise, Math.round(rise * 1.4)),
      rotate = 0,
      treadFill = "step",
      cheekFill = "limestone",
      railFill,
    } = options
    const steps = Math.max(1, Math.round(rise))
    const stepDepth = run / steps
    const g = this.group(id, { translate: at, ...(rotate ? { rotate } : {}) })
    for (let i = 0; i < steps; i++) {
      const y = i + 1
      const z0 = i * stepDepth
      const zLen = run - z0
      g.box("step-" + i, i === steps - 1 ? treadFill : cheekFill, [0, y * 0.5, z0 + zLen * 0.5], [
        width,
        y,
        Math.max(1, zLen),
      ])
      g.box("tread-" + i, treadFill, [0, y - 0.25, z0 + stepDepth * 0.5], [
        width,
        0.5,
        Math.max(1, stepDepth + 0.2),
      ])
    }
    const cheekW = 1
    for (const [tag, sx] of [
      ["l", -(width / 2 + cheekW / 2)],
      ["r", width / 2 + cheekW / 2],
    ] as const) {
      for (let i = 0; i < steps; i++) {
        const y = i + 1.5
        const z = (i + 0.5) * stepDepth
        g.box("cheek-" + tag + "-" + i, cheekFill, [sx, y * 0.5, z], [cheekW, y, Math.max(1.1, stepDepth + 0.2)])
        if (railFill && (i === 0 || i === steps - 1 || i % 3 === 0)) {
          g.box("post-" + tag + "-" + i, railFill, [sx, y + 0.5, z], [1.05, 1.2, 1.05])
        }
      }
    }
    return g
  }

  /** 程序化半圆券连拱廊柱列（沿 X 展开 bays 跨）。 */
  arcadeRow(
    id: string,
    options: {
      bays: number
      baySpan: number
      pierHeight: number
      depth: number
      pierWidth?: number
      stoneFill?: string
      trimFill?: string
      at?: Point
      rotate?: number
    },
  ): Joinery {
    const {
      bays,
      baySpan,
      pierHeight,
      depth,
      pierWidth = 2,
      stoneFill = "limestone",
      trimFill = "sandstone",
      at = [0, 0, 0],
      rotate = 0,
    } = options
    const totalW = bays * baySpan + pierWidth
    const archR = (baySpan - pierWidth) / 2
    const crownH = pierHeight + Math.ceil(archR) + 2
    const g = this.group(id, { translate: at, ...(rotate ? { rotate } : {}) })

    for (let i = 0; i <= bays; i++) {
      const px = -totalW / 2 + pierWidth / 2 + i * baySpan
      g.box("pier-" + i, stoneFill, [px, pierHeight / 2, 0], [pierWidth, pierHeight, depth])
      g.box("cap-" + i, trimFill, [px, pierHeight + 0.5, 0], [pierWidth + 0.6, 1, depth + 0.6])
    }
    for (let i = 0; i < bays; i++) {
      const cx = -totalW / 2 + pierWidth / 2 + (i + 0.5) * baySpan
      const cols = Math.max(3, Math.ceil(baySpan))
      for (let c = 0; c < cols; c++) {
        const x = cx - baySpan / 2 + ((c + 0.5) * baySpan) / cols
        const dx = Math.abs(x - cx)
        const archY = dx < archR ? pierHeight + Math.sqrt(Math.max(0, archR * archR - dx * dx)) : pierHeight
        const spandrelH = Math.max(1, crownH - archY)
        g.box("spandrel-" + i + "-" + c, stoneFill, [x, crownH - spandrelH / 2, 0], [
          baySpan / cols + 0.15,
          spandrelH,
          depth,
        ])
      }
      g.box("keystone-" + i, trimFill, [cx, pierHeight + archR + 0.6, 0], [1.2, 1.6, depth + 0.5])
    }
    g.box("cornice", trimFill, [0, crownH + 0.5, 0], [totalW + 1, 1, depth + 0.8])
    return g
  }
}

export function beacon(p: Joinery, id: string, at: Point, small = false) {
  const b = p.group(id, { translate: at })
  const m = small ? 1 : 1.9
  b.box("stem", "iron", [0, 2, 0], [1.1, 4, 1.1])
  b.box("base", "gold", [0, 4, 0], [m + 1, 1, m + 1])
  b.box("oil", "amber", [0, 4.7 + m / 2, 0], [m, m + 1, m])
  b.box("lid", "iron", [0, 5.4 + m, 0], [m + 1, 1, m + 1])
  b.box("ring", "gold", [0, 6.3 + m, 0], [1, 1, 1])
}

/** 连续二维值噪声哈希与插值（保持与远航系列一致的确定性随机纹样）。 */
export function grain(x: number, z: number, seed = 0): number {
  let n = Math.imul(x, 0x27d4eb2d) ^ Math.imul(z, 0x165667b1) ^ seed
  n = Math.imul(n ^ (n >>> 15), 0x85ebca6b)
  return ((n ^ (n >>> 13)) >>> 0) / 4294967296
}

export function wave(x: number, z: number, seed = 0): number {
  const X = Math.floor(x),
    Z = Math.floor(z)
  const u = x - X,
    v = z - Z,
    a = u * u * (3 - 2 * u),
    b = v * v * (3 - 2 * v)
  return mix(mix(grain(X, Z, seed), grain(X + 1, Z, seed), a), mix(grain(X, Z + 1, seed), grain(X + 1, Z + 1, seed), a), b)
}

const JAVA_SOLID_SWATCHES: ReadonlyArray<[string, number, number, number]> = [
  ["minecraft:snow_block", 249, 254, 254],
  ["minecraft:white_concrete", 207, 213, 214],
  ["minecraft:smooth_quartz", 235, 229, 222],
  ["minecraft:bone_block", 229, 225, 207],
  ["minecraft:sandstone", 216, 203, 155],
  ["minecraft:birch_planks", 192, 175, 121],
  ["minecraft:oak_planks", 162, 130, 78],
  ["minecraft:spruce_planks", 114, 84, 48],
  ["minecraft:dark_oak_planks", 66, 43, 20],
  ["minecraft:mangrove_planks", 117, 54, 48],
  ["minecraft:red_terracotta", 143, 61, 46],
  ["minecraft:red_concrete", 142, 33, 33],
  ["minecraft:orange_concrete", 224, 97, 1],
  ["minecraft:yellow_concrete", 241, 175, 21],
  ["minecraft:gold_block", 246, 208, 61],
  ["minecraft:copper_block", 192, 107, 79],
  ["minecraft:oxidized_copper", 82, 162, 132],
  ["minecraft:prismarine_bricks", 99, 171, 158],
  ["minecraft:dark_prismarine", 51, 91, 75],
  ["minecraft:moss_block", 89, 109, 45],
  ["minecraft:green_terracotta", 76, 83, 42],
  ["minecraft:cyan_concrete", 21, 119, 136],
  ["minecraft:light_blue_concrete", 36, 137, 199],
  ["minecraft:blue_concrete", 45, 47, 143],
  ["minecraft:blue_terracotta", 74, 59, 91],
  ["minecraft:purple_terracotta", 118, 70, 86],
  ["minecraft:pink_terracotta", 161, 78, 78],
  ["minecraft:pink_concrete", 213, 101, 143],
  ["minecraft:light_gray_concrete", 125, 125, 115],
  ["minecraft:andesite", 136, 136, 136],
  ["minecraft:tuff", 108, 109, 102],
  ["minecraft:deepslate_tiles", 54, 54, 55],
  ["minecraft:black_concrete", 8, 10, 15],
]

const JAVA_GLASS_SWATCHES: ReadonlyArray<[string, number, number, number]> = [
  ["minecraft:white_stained_glass", 255, 255, 255],
  ["minecraft:light_blue_stained_glass", 102, 153, 216],
  ["minecraft:cyan_stained_glass", 76, 127, 153],
  ["minecraft:blue_stained_glass", 51, 76, 178],
  ["minecraft:orange_stained_glass", 216, 127, 51],
  ["minecraft:yellow_stained_glass", 229, 229, 51],
  ["minecraft:pink_stained_glass", 242, 127, 165],
  ["minecraft:tinted_glass", 44, 38, 46],
]

/** 根据十六进制色值、发光度、透明度与材质纹理自动推断高保真 Minecraft Java 1.21 方块 ID。 */
export function autoJavaBlock(
  color: string,
  glow = 0,
  opacity = 1,
  pattern?: Material["pattern"],
): string {
  const hex = color.startsWith("#") ? color.slice(1) : color
  const r = Number.parseInt(hex.slice(0, 2), 16) || 0
  const g = Number.parseInt(hex.slice(2, 4), 16) || 0
  const b = Number.parseInt(hex.slice(4, 6), 16) || 0

  if (pattern === "water") return "minecraft:water"
  if (glow >= 0.65) {
    if (b > r + 25) return "minecraft:sea_lantern"
    if (r > 220 && g < 165) return "minecraft:shroomlight"
    return "minecraft:ochre_froglight"
  }
  const table = opacity < 0.88 || pattern === "glass" ? JAVA_GLASS_SWATCHES : JAVA_SOLID_SWATCHES
  let best = table[0][0]
  let bestDist = Infinity
  for (const [block, br, bg, bb] of table) {
    const dr = r - br,
      dg = g - bg,
      db = b - bb
    const dist = dr * dr * 2 + dg * dg * 4 + db * db * 3
    if (dist < bestDist) {
      bestDist = dist
      best = block
    }
  }
  return best
}
