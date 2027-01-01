import { inflateSync } from "fflate"
import type { Fills, Leaf, Palette, Point, Sampling, Transform } from "../scene/types.ts"

/** 从左上角逐行排列，0 为留空，其余为 inks 的下标 + 1。十六进制色会自动生成材质。 */
export interface PlaneData {
  width: number
  height: number
  thickness?: number
  inks: readonly string[]
  pixels: string // raw DEFLATE + base64
}

export interface PlanePlacement {
  at?: Point
  id?: string
  name?: string
  rotate?: Transform["rotate"]
  scale?: Transform["scale"]
  thickness?: number
  sampling?: Sampling
  outline?: boolean
}

/** 运行时纯解码与体素采样（同构支持浏览器与 Node）。离线字体排版与源图编译留在 src/plates/compile.ts。 */
export function planeLibrary<K extends string>(
  sheets: Record<K, PlaneData>,
  { prefix = "ink", glow = 0, preview }: { prefix?: string; glow?: number; preview?: string } = {},
) {
  const palette: Palette = {}
  const maps = new Map<K, Uint8Array>()
  const fills: Fills = {}
  const fillName = (id: K) => prefix + "_" + id
  for (const id of Object.keys(sheets) as K[]) {
    const { width, height, inks, pixels } = sheets[id]
    const colors = inks.map((ink) => {
      if (!ink.startsWith("#")) return ink
      const key = prefix + ink.slice(1).toLowerCase()
      palette[key] = { name: "色墨 " + ink, color: ink, glow, texture: 0 }
      return key
    })
    const map = inflateSync(Uint8Array.from(atob(pixels), (c) => c.charCodeAt(0)))
    maps.set(id, map)
    if (map.length !== width * height || map.some((n) => n > colors.length)) throw Error("索引图损坏 " + id)
    fills[fillName(id)] = {
      name: "图版 · " + id,
      preview: preview ?? colors.at(-1)!,
      apply({ local, part, uvw: [u, , v] }) {
        const x = part.kind === "face" ? Math.floor(local[0]) : Math.min(width - 1, Math.floor(u * width))
        const z = part.kind === "face" ? Math.floor(local[2]) : Math.min(height - 1, Math.floor(v * height))
        if (x < 0 || z < 0 || x >= width || z >= height) return
        // 返回 undefined 只跳过本图的这一格，保留前面写入的方块。
        const index = map[z * width + x]
        return index ? colors[index - 1] : undefined
      },
    }
  }

  /** at 为图版左上角底面。图向右沿 +X、向下沿 +Z，厚度沿 +Y，旋转以 at 为轴心。 */
  function plane(key: K, options: PlanePlacement = {}): Leaf {
    const { width, height, thickness = 1 } = sheets[key]
    const { id = key, name, at, rotate, scale, thickness: depth = thickness, sampling } = options
    const common = { id, name, fill: fillName(key), sampling, transform: { translate: at, rotate, scale } }
    if (options.outline) return { ...common, ...mesh(width, height, maps.get(key)!, depth) }
    return { ...common, kind: "box", center: [width / 2, depth / 2, height / 2], size: [width, depth, height] }
  }
  return { palette, fills, plane }
}

// 把连续的非透明像素先按行连成条带，再合并同宽且对齐的相邻行，供模型视图描出轮廓。
function mesh(width: number, height: number, pixels: Uint8Array, depth: number) {
  const points: Point[] = []
  const triangles: [number, number, number][] = []
  let above = new Map<number, number>()
  for (let v = 0; v < height; v++) {
    const row = new Map<number, number>()
    const offset = v * width
    for (let u = 0; u < width; ) {
      const start = u++
      if (!pixels[offset + start]) continue
      while (u < width && pixels[offset + u]) u++
      const run = start * (width + 1) + u
      let i = above.get(run)
      if (i === undefined) {
        i = points.length
        points.push([start, depth / 2, v], [u, depth / 2, v])
        triangles.push([i, i + 2, i + 1], [i + 1, i + 2, i + 3])
      }
      points[i + 2] = [start, depth / 2, v + 1]
      points[i + 3] = [u, depth / 2, v + 1]
      row.set(run, i)
    }
    above = row
  }
  return { kind: "face" as const, points, triangles, thickness: depth }
}
