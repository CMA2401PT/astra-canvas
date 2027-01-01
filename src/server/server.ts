import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { createServer, type IncomingMessage, type ServerResponse } from "node:http"
import { Worker } from "node:worker_threads"
import { readBindings, writeBinding } from "../java/files.ts"
import { javaResources } from "../java/resources.ts"
import { composeProject } from "../scene/document.ts"
import { projectEntry, projectList } from "../workspace/catalog.ts"
import { covers, coverExists } from "../workspace/covers.ts"
import { atomicWrite, fileStamp } from "../workspace/fs.ts"
import { hash, loadDocument, stamps, type LoadedDocument, type ViewOptions } from "../workspace/load.ts"
import { address, type Workspace } from "../workspace/paths.ts"
import { clientAssets } from "./client.ts"
import { handleFillCovers, saveCoverDataUrl } from "./covers.ts"

const MAX_BODY_BYTES = 16 * 1024 * 1024
const CACHE_TTL_MS = 30_000
const EXPIRED_PAGE = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>AstraCanvas</title><p>这次打开建筑的链接已失效。<a href="/">返回工作台</a>，按 Ctrl+O 重新打开。</p></html>`
const POST_PATHS = new Set(["/open", "/save", "/java/bind", "/java/schem", "/cover", "/covers/fill"])
const CODE_BUNDLE_RE = /^\/[0-9a-f]{24}\.js$/

interface ProjectRecord {
  entry: string
  title: string
  layout: Workspace
  sources: string[]
}

function responder(res: ServerResponse) {
  const send = (type: string, data: string | Uint8Array, status = 200) => {
    res.writeHead(status, {
      "Content-Type": typeof data === "string" ? type + "; charset=utf-8" : type,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "same-origin",
      "X-Frame-Options": "DENY",
    })
    res.end(data)
  }
  const json = (value: unknown, status = 200) => send("application/json", JSON.stringify(value), status)
  return { send, json }
}

async function readJsonBody(req: IncomingMessage) {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) throw Error("单次修改超过 16 MiB")
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString())
}

/** 每个标签页通过 URL 前缀独立寻址；同一建筑共享一份修订号和编辑文件。 */
class ProjectRegistry {
  readonly records = new Map<string, ProjectRecord>()
  private readonly cache = new Map<string, { doc: LoadedDocument; used: number }>()
  private readonly initialEntry: string
  private readonly rootOptions: ViewOptions

  constructor(initial: LoadedDocument, rootOptions: ViewOptions) {
    this.initialEntry = initial.layout.entry
    this.rootOptions = rootOptions
    this.remember("", initial)
  }

  remember(prefix: string, doc: LoadedDocument) {
    this.records.set(prefix, {
      entry: doc.layout.entry,
      title: doc.project.scene.title,
      layout: doc.layout,
      sources: doc.sources,
    })
    this.cache.set(prefix, { doc, used: Date.now() })
  }

  async open(rawPath: unknown, from: ProjectRecord) {
    const entry = await projectEntry(rawPath, from.layout)
    const target = entry === this.initialEntry ? "" : "/p/" + hash(entry)
    const inherited = this.records.get(target)?.layout.library ?? from.layout.library
    const next = await loadDocument(entry, target ? {} : this.rootOptions, inherited)
    this.remember(target, next)
    return target + "/"
  }

  async resolve(prefix: string, checkFreshness: boolean): Promise<LoadedDocument> {
    const current = this.records.get(prefix)!
    const cached = this.cache.get(prefix)
    const now = Date.now()
    if (cached) cached.used = now
    for (const [key, item] of this.cache) {
      if (now - item.used > CACHE_TTL_MS) this.cache.delete(key)
    }
    if (cached && (!checkFreshness || cached.doc.stamp === (await stamps(cached.doc.files)))) {
      return cached.doc
    }
    const fresh = await loadDocument(current.entry, prefix ? {} : this.rootOptions, current.layout.library)
    this.remember(prefix, fresh)
    return fresh
  }
}

function handleExportSchem(
  req: IncomingMessage,
  res: ServerResponse,
  project: ProjectRecord,
  out: ReturnType<typeof responder>,
) {
  void readJsonBody(req)
    .then(({ code, layer, solo }) => {
      if (
        !layer ||
        typeof layer !== "object" ||
        Array.isArray(layer) ||
        typeof code !== "string" ||
        (solo !== undefined && typeof solo !== "string")
      )
        throw Error("导出参数无效")
      if (res.destroyed) return
      // 大场景体素化可能耗时数秒，放到独立线程中，避免阻塞其他标签页保存。
      const worker = new Worker(new URL("./export-worker.ts", import.meta.url), {
        workerData: { entry: project.entry, library: project.layout.library, code, layer, solo },
      })
      res.once("close", () => void worker.terminate())
      worker.once("error", (e: Error) => {
        if (!res.headersSent && !res.destroyed) out.json({ error: e.message }, 400)
      })
      worker.once("exit", () => {
        if (!res.headersSent && !res.destroyed) out.json({ error: "导出中断" }, 500)
      })
      worker.once("message", ({ bytes, blocks, unbound, error }) => {
        if (res.destroyed) return
        if (error) return out.json({ error }, 409)
        res.setHeader("X-Astra-Blocks", blocks)
        res.setHeader("X-Astra-Unbound", unbound)
        out.send("application/octet-stream", bytes)
      })
    })
    .catch((e: Error) => out.json({ error: e.message }, 400))
}

async function handleSave(
  req: IncomingMessage,
  prefix: string,
  doc: LoadedDocument,
  registry: ProjectRegistry,
  out: ReturnType<typeof responder>,
) {
  const { revision, layer } = await readJsonBody(req)
  if (revision !== doc.snapshot.revision)
    return out.json({ error: "其他窗口或脚本已修改作品，已暂停写入" }, 409)
  if (!layer || typeof layer !== "object" || Array.isArray(layer)) throw Error("修改格式无效")
  const changed = JSON.stringify(layer.imports) !== JSON.stringify(doc.snapshot.layer.imports)
  const next = changed
    ? await loadDocument(doc.layout.entry, { layer }, doc.layout.library)
    : { ...doc, ...composeProject(doc.base, layer) }
  const raw = JSON.stringify(layer, null, 2) + "\n"
  let conflicted = false
  await atomicWrite(doc.layout.layerPath, raw, async () => {
    if (doc.stamp !== (await stamps(doc.files)) || (changed && next.stamp !== (await stamps(next.files)))) {
      conflicted = true
      throw Error("作品在保存时已变化")
    }
  }).catch((e: Error) => {
    if (conflicted) return out.json({ error: e.message }, 409)
    throw e
  })
  if (conflicted) return
  const code = next.snapshot.code
  const snapshot = { revision: hash(code + raw), code, layer, solo: doc.snapshot.solo }
  // Only the layer was written here. A concurrent source edit still needs a reload.
  const updated = next.stamp.split("|")
  updated[next.files.indexOf(doc.layout.layerPath)] = await fileStamp(doc.layout.layerPath)
  registry.remember(prefix, { ...next, snapshot, stamp: updated.join("|") })
  out.json(snapshot)
}

export async function serve(dir: string, port = 0, readonly = false, options: ViewOptions = {}) {
  const initial = await loadDocument(dir, options)
  const { html, css, assets } = await clientAssets()
  const registry = new ProjectRegistry(initial, options)
  const bindHost = process.env.ASTRA_HOST?.trim() || "127.0.0.1"
  let url = ""
  let pending = Promise.resolve()

  const server = createServer((req, res) => {
    const out = responder(res)
    if ("http://" + req.headers.host !== url || (req.headers.origin && req.headers.origin !== url))
      return out.json({}, 403)

    const request = new URL(req.url!, url)
    const prefix = /^\/p\/[^/]+(?=\/)/.exec(request.pathname)?.[0] ?? ""
    const project = registry.records.get(prefix)
    const path = request.pathname.slice(prefix.length)
    if (!project) {
      return path === "/" && req.method === "GET"
        ? out.send("text/html", EXPIRED_PAGE, 404)
        : out.json({ error: "此建筑尚未在当前工作台打开" }, 404)
    }

    if (req.method === "GET") {
      if (path === "/") return out.send("text/html", html)
      if (path === "/ui.css") return out.send("text/css", css)
      if (assets.has(path)) return out.send("text/javascript", assets.get(path)!)
      if (path === "/java/pack") {
        return void javaResources()
          .then(({ bytes }) => out.send("application/zip", bytes))
          .catch((e: Error) => out.json({ error: e.message }, 400))
      }
      if (path === "/projects") {
        if (readonly) return out.json({}, 403)
        return void projectList(project.layout, project.sources, [...registry.records.values()])
          .then((data) => out.json(data))
          .catch((e: Error) => out.json({ error: e.message }, 400))
      }
      if (path.startsWith("/covers/") && !readonly) {
        const name = path.slice(8)
        return void coverExists(name).then(async (ok) => {
          if (!ok) return out.json({}, 404)
          out.send("image/jpeg", await readFile(join(covers, name)))
        }).catch(() => out.json({}, 404))
      }
      if (
        !["/snapshot", "/sources", "/source", "/java/bindings"].includes(path) &&
        !CODE_BUNDLE_RE.test(path)
      )
        return out.json({}, 404)
    } else if (
      readonly ||
      req.method !== "POST" ||
      !POST_PATHS.has(path) ||
      req.headers.origin !== url ||
      req.headers["content-type"] !== "application/json"
    ) {
      return out.json({}, 403)
    }

    if (path === "/java/schem") return handleExportSchem(req, res, project, out)
    if (path === "/covers/fill") {
      return void readJsonBody(req)
        .then((body) => {
          const only = Array.isArray(body?.entries)
            ? new Set<string>(body.entries.filter((e: unknown): e is string => typeof e === "string"))
            : undefined
          return handleFillCovers(req, res, project.layout, project.sources, [...registry.records.values()], only)
        })
        .catch((e: Error) => out.json({ error: e.message }, 400))
    }
    if (path === "/cover") {
      return void readJsonBody(req)
        .then((body) => saveCoverDataUrl(project.entry, body?.dataUrl))
        .then((preview) => out.json({ preview }))
        .catch((e: Error) => out.json({ error: e.message }, 400))
    }

    // 串行化所有标签页的刷新、修订比对与写入，防止竞态覆盖。
    pending = pending
      .then(async () => {
        const current = registry.records.get(prefix)!
        if (path === "/open") {
          const targetUrl = await registry.open((await readJsonBody(req))?.path, current)
          return out.json({ url: targetUrl })
        }
        const checkFreshness = path === "/snapshot" || path === "/save" || path === "/java/bind"
        const doc = await registry.resolve(prefix, checkFreshness)
        if (path === "/snapshot") {
          const etag = '"' + doc.snapshot.revision + '"'
          res.setHeader("ETag", etag)
          if (req.headers["if-none-match"] === etag) return out.send("application/json", "", 304)
          return out.json({ ...doc.snapshot, cameraIds: doc.project.scene.cameras.map((camera) => camera.id) })
        }
        if (path === "/java/bindings") return out.json(await readBindings(doc))
        if (path === "/java/bind") {
          const change = await readJsonBody(req)
          if (change.code !== doc.snapshot.code)
            return out.json({ error: "建筑源码已变化，请重新打开绑定面板" }, 409)
          await writeBinding(doc, change)
          return out.json(await readBindings(doc))
        }
        if (path === "/" + doc.snapshot.code + ".js") return out.send("text/javascript", doc.js)
        if (path === "/sources") return out.json(doc.sources.map((file) => address(doc.layout, file)).sort())
        if (path === "/source") {
          const name = request.searchParams.get("name")
          const file = doc.sources.find((f) => address(doc.layout, f) === name)
          if (!file) return out.json({ error: "文件不在当前作品中" }, 404)
          const text = await readFile(file, "utf8")
          return out.json({ text: text.slice(0, 200000), truncated: text.length > 200000 })
        }
        if (path === "/save") return handleSave(req, prefix, doc, registry, out)
        return out.json({}, 404)
      })
      .catch((e: Error) => out.json({ error: e.message }, 400))
  })

  await new Promise<void>((ok, fail) => {
    server.once("error", fail)
    server.listen(port, bindHost, ok)
  })
  const listener = server.address()
  if (!listener || typeof listener === "string") throw Error("无法启动预览")
  const urlHost = bindHost.includes(":") && !bindHost.startsWith("[") ? "[" + bindHost + "]" : bindHost
  url = "http://" + urlHost + ":" + listener.port
  return {
    url,
    doc: initial,
    close: () => {
      server.close()
      server.closeAllConnections()
    },
  }
}
