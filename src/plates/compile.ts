// 离线图版排版与编译。运行时 scene.ts 只需从 "astra-canvas" 导入 planeLibrary 与生成的索引数据。
import { readFile, writeFile } from "node:fs/promises"
import { extname } from "node:path"
import type { Page } from "playwright-core"
import { launchBrowser } from "../server/render.ts"
import { indexColors, type Colors, type Pixels } from "./index-colors.ts"
import { escapeText, mathML } from "./math.ts"
import type { PlaneData } from "./plane.ts"

export { indexColors, type Colors, type Pixels } from "./index-colors.ts"
export { escapeText, mathML } from "./math.ts"
export { planeLibrary, type PlaneData, type PlanePlacement } from "./plane.ts"

export interface PlateSettings extends Colors {
  width?: number
  height?: number
  thickness?: number
  sample?: number
}
export interface PlateTypeSettings extends PlateSettings {
  font?: string
  size?: number
  color?: string
  weight?: number
  stroke?: number
  lineHeight?: number
}
export const textPlane = (options: PlateTypeSettings & { text: string }) => ({ ...options, kind: "text" as const })
export const formulaPlane = (options: PlateTypeSettings & { latex: string }) => ({
  ...options,
  kind: "formula" as const,
})
export const imagePlane = (options: PlateSettings & { source: string }) => ({ ...options, kind: "image" as const })
export type PlateSource = ReturnType<typeof textPlane | typeof formulaPlane | typeof imagePlane>

async function imageUrl(source: string) {
  const inline = /^\s*<svg[\s>]/i.test(source)
  const ext = inline ? ".svg" : extname(source).toLowerCase()
  const mime = new Map([
    [".svg", "svg+xml"],
    [".png", "png"],
    [".jpg", "jpeg"],
    [".jpeg", "jpeg"],
    [".webp", "webp"],
  ]).get(ext)
  if (!mime) throw Error("请选择 PNG / JPG / WebP / SVG 文件或内联 SVG")
  const bytes = inline ? Buffer.from(source) : await readFile(source)
  return "data:image/" + mime + ";base64," + bytes.toString("base64")
}

async function typeset(page: Page, source: Exclude<PlateSource, { kind: "image" }>, sample: number) {
  const formula = source.kind === "formula"
  const html = formula ? mathML(source.latex) : escapeText(source.text)
  const font = source.font ?? (formula ? '"STIX Two Math", "Cambria Math", math' : "sans-serif")
  const em = (source.size ?? source.height ?? 36) * sample
  await page.setContent('<body style="margin:0"><div id="plate">' + html + "</div></body>")
  const target = page.locator("#plate")
  const box = await target.evaluate(
    (node, opts) => {
      Object.assign(node.style, opts)
      const { width, height } = node.getBoundingClientRect()
      return { width: Math.ceil(width), height: Math.ceil(height) }
    },
    {
      display: "inline-block",
      whiteSpace: "pre",
      padding: Math.ceil(em * 0.25) + "px",
      fontFamily: font,
      fontSize: em + "px",
      lineHeight: String(source.lineHeight ?? 1.24),
      fontWeight: String(source.weight ?? 400),
      color: source.color ?? "#ffffff",
      webkitTextStrokeWidth: (source.stroke ?? 0) * sample + "px",
    },
  )
  const png = await page.screenshot({ clip: { x: 0, y: 0, ...box }, omitBackground: true, fullPage: true })
  return "data:image/png;base64," + png.toString("base64")
}

/** 在预乘 alpha 下做面积平均。透明边缘的 RGB 不应污染相邻笔画。 */
async function draw(page: Page, source: PlateSource): Promise<Pixels> {
  const { width, height, sample = source.kind === "image" && !/\.svg$|<svg/i.test(source.source) ? 1 : 4 } = source
  if (!Number.isInteger(sample) || sample < 1 || sample > 8) throw Error("sample 应为 1 至 8 的整数")
  for (const n of [width, height, source.thickness])
    if (n !== undefined && (!Number.isSafeInteger(n) || n <= 0)) throw Error("宽、高、厚度应为正整数")
  const url = source.kind === "image" ? await imageUrl(source.source) : await typeset(page, source, sample)
  const result = await page.evaluate(
    async ({ url, trim, width, height, sample }) => {
      const image = new Image()
      image.src = url
      await image.decode()
      const canvas = document.createElement("canvas")
      const ctx = canvas.getContext("2d", { willReadFrequently: true })!
      let x = 0,
        y = 0,
        w = image.naturalWidth,
        h = image.naturalHeight
      if (trim) {
        canvas.width = w
        canvas.height = h
        ctx.drawImage(image, 0, 0)
        const data = ctx.getImageData(0, 0, w, h).data
        let right = -1,
          bottom = -1
        x = w
        y = h
        for (let r = 0; r < h; r++)
          for (let c = 0; c < w; c++) {
            if (!data[4 * (r * w + c) + 3]) continue
            x = Math.min(x, c)
            y = Math.min(y, r)
            right = Math.max(right, c)
            bottom = Math.max(bottom, r)
          }
        if (right < 0) throw Error("排版结果为空")
        w = right - x + 1
        h = bottom - y + 1
      }
      const widthOut = width ?? Math.max(1, Math.round(height ? (height * w) / h : trim ? w / sample : w))
      const heightOut = height ?? Math.max(1, Math.round(width ? (width * h) / w : trim ? h / sample : h))
      const W = widthOut * sample,
        H = heightOut * sample
      if (W > 32767 || H > 32767 || W * H > 64e6) throw Error("画布过大，请调低 sample 或输出尺寸")
      canvas.width = W
      canvas.height = H
      ctx.imageSmoothingQuality = "high"
      ctx.drawImage(image, x, y, w, h, 0, 0, W, H)
      const data = ctx.getImageData(0, 0, W, H).data
      const bytes = new Uint8ClampedArray(widthOut * heightOut * 4)
      let j = 0
      for (let v = 0; v < H; v += sample)
        for (let u = 0; u < W; u += sample) {
          let a = 0,
            r = 0,
            g = 0,
            b = 0
          for (let dv = v; dv < v + sample; dv++)
            for (let du = u; du < u + sample; du++) {
              const index = 4 * (dv * W + du)
              const opacity = data[index + 3]
              a += opacity
              r += opacity * data[index]
              g += opacity * data[index + 1]
              b += opacity * data[index + 2]
            }
          if (a > 0) {
            bytes[j] = r / a
            bytes[j + 1] = g / a
            bytes[j + 2] = b / a
            bytes[j + 3] = a / (sample * sample)
          }
          j += 4
        }
      let binary = ""
      for (let start = 0; start < bytes.length; start += 16384)
        binary += String.fromCharCode(...bytes.subarray(start, start + 16384))
      return { width: widthOut, height: heightOut, base64: btoa(binary) }
    },
    { url, trim: source.kind !== "image", width, height, sample },
  )
  return { width: result.width, height: result.height, rgba: Buffer.from(result.base64, "base64") }
}

export async function compilePlanes<K extends string>(sources: Record<K, PlateSource>) {
  const browser = await launchBrowser()
  try {
    const page = await browser.newPage()
    const sheets = {} as Record<K, PlaneData>
    for (const key of Object.keys(sources) as K[]) {
      const source = sources[key]
      try {
        const data = indexColors(await draw(page, source), source)
        if (source.thickness !== undefined) data.thickness = source.thickness
        sheets[key] = data
      } catch (e) {
        throw Error("图版 " + key + "：" + String(e), { cause: e })
      }
    }
    return sheets
  } finally {
    await browser.close()
  }
}

export async function savePlanes(path: string, sources: Record<string, PlateSource>, force = false) {
  const sheets = await compilePlanes(sources)
  const rows = Object.entries(sheets).map(
    ([key, data]) => "  " + JSON.stringify(key) + ": " + JSON.stringify(data) + ",",
  )
  await writeFile(
    path,
    ["// 由 astra-canvas/plates 生成的索引图", "export default {", ...rows, "} as const", ""].join("\n"),
    { flag: force ? "w" : "wx" },
  )
  return sheets
}
