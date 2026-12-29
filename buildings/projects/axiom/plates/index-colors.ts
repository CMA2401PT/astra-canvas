import { deflateSync } from "fflate"
import type { PlaneData } from "./plane.ts"

type RGB = [number, number, number]
export interface Colors {
  mode?: "color" | "gray" | "mask" | "lineart"
  alpha?: number
  matte?: string
  palette?: string[]
  material?: string
  colors?: number
  dither?: boolean
}
export interface Pixels {
  width: number
  height: number
  rgba: Uint8Array
}

function parse(color: string): RGB {
  if (!/^#[a-f0-9]{6}$/i.test(color)) throw Error("颜色需要 #rrggbb 格式：" + color)
  return [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)) as RGB
}

const hex = (color: RGB) => "#" + color.map((x) => Math.round(x).toString(16).padStart(2, "0")).join("")

// 有权重的中位切分。先把颜色并到 RGB555 色箱，再取各箱的原色均值，限制大图的内存开销。
function adaptive(rgb: Uint8Array, count: number): RGB[] {
  const bins = new Map<number, { color: RGB; n: number }>()
  for (let i = 0; i < rgb.length; i += 4) {
    if (!rgb[i + 3]) continue
    const key = ((rgb[i] >> 3) << 10) | ((rgb[i + 1] >> 3) << 5) | (rgb[i + 2] >> 3)
    const bin = bins.get(key) ?? { color: [0, 0, 0] as RGB, n: 0 }
    bin.n++
    for (let c = 0; c < 3; c++) bin.color[c] += rgb[i + c]
    bins.set(key, bin)
  }
  const entries = [...bins.values()]
  for (const b of entries) for (let c = 0; c < 3; c++) b.color[c] /= b.n
  if (!entries.length) throw Error("没有可见像素，请降低 alpha 或检查背景")
  function box(list: typeof entries) {
    const low = [255, 255, 255],
      high = [0, 0, 0]
    let weight = 0
    for (const b of list) {
      weight += b.n
      for (let c = 0; c < 3; c++) {
        low[c] = Math.min(low[c], b.color[c])
        high[c] = Math.max(high[c], b.color[c])
      }
    }
    const span = high.map((x, i) => x - low[i]),
      range = Math.max(...span)
    return { list, weight, axis: span.indexOf(range), score: range * Math.sqrt(weight) }
  }
  const boxes = [box(entries)]
  while (boxes.length < count) {
    boxes.sort((a, b) => b.score - a.score)
    if (!boxes[0].score) break
    const { list, weight, axis } = boxes.shift()!
    list.sort((a, b) => a.color[axis] - b.color[axis])
    let mid = 0,
      sum = 0
    while (mid < list.length - 1 && sum < weight / 2) sum += list[mid++].n
    boxes.push(box(list.slice(0, mid)), box(list.slice(mid)))
  }
  return boxes.map(
    ({ list, weight }) =>
      [0, 1, 2].map((c) => Math.round(list.reduce((s, b) => s + b.color[c] * b.n, 0) / weight)) as RGB,
  )
}

export function indexColors({ width, height, rgba }: Pixels, options: Colors = {}): PlaneData {
  const { mode = "color", alpha = mode === "color" ? 0.12 : 0.4, material, palette, dither } = options
  const count = options.colors ?? (mode === "gray" ? 8 : 24)
  if (!(alpha >= 0 && alpha <= 1)) throw Error("alpha 应在 0 到 1 之间")
  if (
    !Number.isInteger(count) ||
    count < 1 ||
    count > 255 ||
    (palette && (!palette.length || palette.length > 255))
  )
    throw Error("调色板需有 1 到 255 色")
  if (material && palette) throw Error("指定单一材质时请省略调色板")
  if (rgba.length !== width * height * 4) throw Error("RGBA 尺寸不匹配")
  const matte = options.matte && parse(options.matte)
  const pixels = new Uint8Array(width * height)
  const rgb = new Uint8Array(rgba.length)
  let visible = 0
  for (let i = 0; i < rgba.length; i += 4) {
    const gray = rgba[i] * 0.2126 + rgba[i + 1] * 0.7152 + rgba[i + 2] * 0.0722
    const a = (rgba[i + 3] / 255) * (mode === "lineart" ? 1 - gray / 255 : 1)
    if (a <= 0 || a < alpha) continue
    visible++
    rgb[i + 3] = 255
    for (let c = 0; c < 3; c++) {
      const value = mode === "color" ? rgba[i + c] : mode === "gray" ? gray : 255
      rgb[i + c] = Math.round(matte ? a * value + (1 - a) * matte[c] : value)
    }
  }
  if (!visible) throw Error("没有可见像素，请降低 alpha 或检查模式")
  const colors = material ? [] : (palette?.map(parse) ?? adaptive(rgb, count))
  // Floyd–Steinberg 误差只传到相邻的可见像素。两个行缓冲区避免整图浮点副本。
  const stride = 3 * (width + 2)
  let row = new Float32Array(stride),
    next = new Float32Array(stride)
  for (let z = 0; z < height; z++) {
    for (let x = 0; x < width; x++) {
      const p = x + z * width
      if (!rgb[4 * p + 3]) continue
      if (material) {
        pixels[p] = 1
        continue
      }
      const j = (x + 1) * 3
      const r = rgb[4 * p] + row[j],
        g = rgb[4 * p + 1] + row[j + 1],
        b = rgb[4 * p + 2] + row[j + 2]
      let nearest = 0,
        best = Infinity
      for (let k = 0; k < colors.length; k++) {
        const color = colors[k]
        const delta = 3 * (r - color[0]) ** 2 + 4 * (g - color[1]) ** 2 + 2 * (b - color[2]) ** 2
        if (delta < best) {
          nearest = k
          best = delta
        }
      }
      pixels[p] = nearest + 1
      if (dither) {
        for (let c = 0; c < 3; c++) {
          const e = (rgb[4 * p + c] + row[j + c] - colors[nearest][c]) / 16
          row[j + c + 3] += 7 * e
          next[j + c - 3] += 3 * e
          next[j + c] += 5 * e
          next[j + c + 3] += e
        }
      }
    }
    if (dither) {
      const prev = row
      row = next
      next = prev.fill(0)
    }
  }
  return {
    width,
    height,
    inks: material ? [material] : colors.map(hex),
    pixels: Buffer.from(deflateSync(pixels)).toString("base64"),
  }
}
