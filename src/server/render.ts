import { existsSync } from "node:fs"
import { join } from "node:path"
import { chromium, type Browser } from "playwright-core"
import { encodeHeadlessSearchParams, type HeadlessRenderOverrides } from "../studio/viewport/r2-lighting.ts"
import type { serve } from "./server.ts"

export interface Shot extends HeadlessRenderOverrides {
  cover?: boolean
  width: number
  height: number
  camera?: string
  mode: "model" | "voxel" | "java"
  pick?: string
}

export function browserPath() {
  const folders = [process.env.ProgramFiles, process.env["ProgramFiles(x86)"], process.env.LOCALAPPDATA]
  const installed = [
    ...folders.flatMap((root) =>
      root
        ? [
            join(root, "Google/Chrome/Application/chrome.exe"),
            join(root, "Microsoft/Edge/Application/msedge.exe"),
          ]
        : [],
    ),
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    chromium.executablePath(),
  ]
  const path = process.env.ASTRA_CHROME || installed.find(existsSync)
  if (!path || !existsSync(path))
    throw Error("找不到浏览器，请将 ASTRA_CHROME 设为 Chrome、Chromium 或 Edge 的可执行文件路径")
  return path
}

export function launchBrowser() {
  return chromium.launch({
    executablePath: browserPath(),
    args: ["--enable-unsafe-webgpu", "--enable-unsafe-swiftshader"],
  })
}

/** Each capture has an isolated page. Batch rendering can reuse the browser. */
export async function capture(browser: Browser, service: Awaited<ReturnType<typeof serve>>, shot: Shot) {
  const { mode, width, height, pick } = shot
  const cameras = service.doc.project.scene.cameras
  const camera = shot.camera ?? cameras[0].id
  if (camera !== "all" && !cameras.some((c) => c.id === camera))
    throw Error("可选机位 " + cameras.map((c) => c.id).join(", "))
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
  try {
    page.on("pageerror", (e) => console.error(e.message))
    const params = new URLSearchParams({ render: camera, mode })
    if (pick) params.set("pick", pick)
    encodeHeadlessSearchParams(params, shot)
    await page.goto(service.url + "/?" + params)
    await page.waitForFunction(() => document.body.dataset.result, null, { timeout: 120000 })
    const data = await page.evaluate(() => ({ ...document.body.dataset }))
    if (data.result !== "ok") throw Error(data.result)
    const image = await page.screenshot(shot.cover ? { type: "jpeg", quality: 88, timeout: 120000, animations: "disabled" } : { type: "png", timeout: 120000, animations: "disabled" })
    return {
      image,
      mode,
      camera,
      width,
      height,
      stats: data.stats ? JSON.parse(data.stats) : undefined,
      warnings: data.warnings?.split("\n").filter(Boolean) ?? [],
      pick: pick ? JSON.parse(data.pick ?? "null") : undefined,
    }
  } finally {
    await page.close()
  }
}
