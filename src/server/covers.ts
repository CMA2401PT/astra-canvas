import { mkdir } from "node:fs/promises"
import { join } from "node:path"
import type { IncomingMessage, ServerResponse } from "node:http"
import { projectList } from "../workspace/catalog.ts"
import { coverExists, coverName, covers } from "../workspace/covers.ts"
import { atomicWrite } from "../workspace/fs.ts"
import type { Workspace } from "../workspace/paths.ts"
import { capture, launchBrowser } from "./render.ts"
import { serve } from "./server.ts"

const MAX_COVER_BYTES = 2 * 1024 * 1024
const JPEG_DATA_URL_RE = /^data:image\/jpeg;base64,([A-Za-z0-9+/=\s]+)$/

let filling = false

export async function saveCoverDataUrl(entry: string, dataUrl: unknown) {
  if (typeof dataUrl !== "string") throw Error("封面数据格式无效")
  const match = JPEG_DATA_URL_RE.exec(dataUrl)
  if (!match) throw Error("封面需要 JPEG 格式数据")
  const bytes = Buffer.from(match[1], "base64")
  if (bytes.length < 4 || bytes.length > MAX_COVER_BYTES) throw Error("封面图片大小超出范围")
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) throw Error("封面不是有效的 JPEG 图片")
  const name = coverName(entry)
  await mkdir(covers, { recursive: true })
  await atomicWrite(join(covers, name), bytes)
  return "covers/" + name
}

export async function writeCoverBytes(entry: string, bytes: Uint8Array) {
  const name = coverName(entry)
  await mkdir(covers, { recursive: true })
  await atomicWrite(join(covers, name), bytes)
  return "covers/" + name
}

export async function handleFillCovers(
  req: IncomingMessage,
  res: ServerResponse,
  layout: Workspace,
  sources: string[],
  opened: { entry: string; title: string }[],
  onlyEntries?: Set<string>,
) {
  if (filling) {
    res.writeHead(409, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" })
    res.end(JSON.stringify({ error: "已有封面生成任务正在运行" }))
    return
  }
  filling = true
  let aborted = false
  req.once("close", () => {
    aborted = true
  })
  res.once("close", () => {
    aborted = true
  })

  const emit = (event: object) => {
    if (!aborted && !res.destroyed) res.write(JSON.stringify(event) + "\n")
  }

  try {
    const { items } = await projectList(layout, sources, opened)
    const missing = []
    for (const item of items) {
      if (onlyEntries && !onlyEntries.has(item.entry)) continue
      if (!(await coverExists(coverName(item.entry)))) missing.push(item)
    }

    res.writeHead(200, {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "same-origin",
      "X-Frame-Options": "DENY",
    })
    emit({ type: "start", total: missing.length })
    if (!missing.length) {
      emit({ type: "done", total: 0, rendered: 0, failed: 0 })
      res.end()
      return
    }

    const browser = await launchBrowser()
    let rendered = 0
    let failed = 0
    try {
      for (let i = 0; i < missing.length; i++) {
        if (aborted) break
        const item = missing[i]
        emit({ type: "progress", done: i, total: missing.length, path: item.path, title: item.title })
        try {
          const service = await serve(item.entry, 0, true, { defaults: true })
          try {
            if (aborted) break
            const { image } = await capture(browser, service, {
              cover: true,
              width: 640,
              height: 480,
              mode: "voxel",
            })
            const preview = await writeCoverBytes(item.entry, image)
            rendered++
            emit({
              type: "item",
              done: i + 1,
              total: missing.length,
              path: item.path,
              entry: item.entry,
              title: item.title,
              preview,
            })
          } finally {
            service.close()
          }
        } catch (e) {
          failed++
          emit({
            type: "item",
            done: i + 1,
            total: missing.length,
            path: item.path,
            entry: item.entry,
            title: item.title,
            error: e instanceof Error ? e.message : String(e),
          })
        }
      }
    } finally {
      await browser.close().catch(() => {})
    }
    emit({ type: "done", total: missing.length, rendered, failed, aborted })
    if (!res.destroyed) res.end()
  } catch (e) {
    if (!res.headersSent) {
      res.writeHead(400, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" })
      res.end(JSON.stringify({ error: e instanceof Error ? e.message : String(e) }))
    } else if (!res.destroyed) {
      emit({ type: "error", error: e instanceof Error ? e.message : String(e) })
      res.end()
    }
  } finally {
    filling = false
  }
}
