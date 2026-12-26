import { randomUUID } from "node:crypto"
import { createServer, type IncomingMessage } from "node:http"
import { Worker } from "node:worker_threads"
import { readFile, rename, unlink, writeFile } from "node:fs/promises"
import { readBindings, writeBinding } from "../java/files.ts"
import { javaResources } from "../java/resources.ts"
import { composeProject } from "../scene/document.ts"
import { projectEntry, projectList } from "../workspace/catalog.ts"
import { hash, loadDocument, stamps, type LoadedDocument, type ViewOptions } from "../workspace/load.ts"
import { address, type Workspace } from "../workspace/paths.ts"
import { clientAssets } from "./client.ts"

async function body(req: IncomingMessage) {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > 16 * 1024 * 1024) throw Error("单次修改超过 16 MiB")
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString())
}

export async function serve(dir: string, port = 0, readonly = false, options: ViewOptions = {}) {
  const initial = await loadDocument(dir, options)
  const { html, css, assets } = await clientAssets()
  // Each tab keeps its own entry in the URL. Different tabs for the same
  // building share one revision check and the same edits file.
  const projects = new Map<string, { entry: string; title: string; layout: Workspace; sources: string[] }>()
  const cache = new Map<string, { doc: LoadedDocument; used: number }>()
  function remember(prefix: string, doc: LoadedDocument) {
    projects.set(prefix, {
      entry: doc.layout.entry,
      title: doc.project.scene.title,
      layout: doc.layout,
      sources: doc.sources,
    })
    cache.set(prefix, { doc, used: Date.now() })
  }
  remember("", initial)
  let url = ""
  let pending = Promise.resolve()
  // Serialize refresh + compare + rename for all tabs connected to this server.
  const server = createServer((req, res) => {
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
    const json = (value: unknown, status?: number) => send("application/json", JSON.stringify(value), status)
    if ("http://" + req.headers.host !== url || (req.headers.origin && req.headers.origin !== url))
      return json({}, 403)
    const request = new URL(req.url!, url)
    const prefix = /^\/p\/[^/]+(?=\/)/.exec(request.pathname)?.[0] ?? ""
    const project = projects.get(prefix)
    const path = request.pathname.slice(prefix.length)
    if (!project) {
      if (path === "/" && req.method === "GET")
        return send(
          "text/html",
          `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>AstraCanvas</title><p>这次打开建筑的链接已失效。<a href="/">返回工作台</a>，按 Ctrl+O 重新打开。</p></html>`,
          404,
        )
      return json({ error: "此建筑尚未在当前工作台打开" }, 404)
    }
    if (req.method === "GET") {
      if (path === "/") return send("text/html", html)
      if (path === "/ui.css") return send("text/css", css)
      if (assets.has(path)) return send("text/javascript", assets.get(path)!)
      if (path === "/java/pack")
        return void javaResources()
          .then(({ bytes }) => send("application/zip", bytes))
          .catch((e) => json({ error: e.message }, 400))
      if (readonly && path === "/projects") return json({}, 403)
      if (
        !["/snapshot", "/sources", "/source", "/projects", "/java/bindings"].includes(path) &&
        !/^\/[0-9a-f]{24}\.js$/.test(path)
      )
        return json({}, 404)
    } else if (
      readonly ||
      req.method !== "POST" ||
      !["/open", "/save", "/java/bind", "/java/schem"].includes(path) ||
      req.headers.origin !== url ||
      req.headers["content-type"] !== "application/json"
    )
      return json({}, 403)
    // Reading the catalog can involve many files. Never block another tab's edits on it.
    if (path === "/projects") {
      return void projectList(project.layout, project.sources, [...projects.values()])
        .then((data) => json(data))
        .catch((e: Error) => json({ error: e.message }, 400))
    }
    // Rasterization of a city may take seconds. Keep other tabs' saves and
    // snapshot reads independent of exports, including unsaved trial layers.
    if (path === "/java/schem") {
      return void body(req)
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
          const worker = new Worker(new URL("./export-worker.ts", import.meta.url), {
            workerData: { entry: project.entry, library: project.layout.library, code, layer, solo },
          })
          res.once("close", () => void worker.terminate())
          worker.once("error", (e: Error) => {
            if (!res.headersSent && !res.destroyed) json({ error: e.message }, 400)
          })
          worker.once("exit", () => {
            if (!res.headersSent && !res.destroyed) json({ error: "导出中断" }, 500)
          })
          worker.once("message", ({ bytes, blocks, unbound, error }) => {
            if (res.destroyed) return
            if (error) return json({ error }, 409)
            res.setHeader("X-Astra-Blocks", blocks)
            res.setHeader("X-Astra-Unbound", unbound)
            send("application/octet-stream", bytes)
          })
        })
        .catch((e: Error) => json({ error: e.message }, 400))
    }
    pending = pending
      .then(async () => {
        const current = projects.get(prefix)!
        if (path === "/open") {
          const entry = await projectEntry((await body(req))?.path, current.layout)
          const target = entry === initial.layout.entry ? "" : "/p/" + hash(entry)
          // Only explicit same-origin POSTs may register and execute new entries.
          const next = await loadDocument(
            entry,
            target ? {} : options,
            projects.get(target)?.layout.library ?? current.layout.library,
          )
          remember(target, next)
          return json({ url: target + "/" })
        }
        // A live tab polls its snapshot. Expire only inactive documents, even with many tabs.
        const cached = cache.get(prefix)
        const now = Date.now()
        if (cached) cached.used = now
        for (const [key, item] of cache) if (now - item.used > 30000) cache.delete(key)
        let doc = cached?.doc
        if (
          !doc ||
          ((path === "/snapshot" || path === "/save" || path === "/java/bind") &&
            doc.stamp !== (await stamps(doc.files)))
        ) {
          doc = await loadDocument(current.entry, prefix ? {} : options, current.layout.library)
          remember(prefix, doc)
        }
        if (path === "/snapshot") return json(doc.snapshot)
        if (path === "/java/bindings") return json(await readBindings(doc))
        if (path === "/java/bind") {
          const change = await body(req)
          if (change.code !== doc.snapshot.code)
            return json({ error: "建筑源码已变化，请重新打开绑定面板" }, 409)
          await writeBinding(doc, change)
          return json(await readBindings(doc))
        }
        if (path === "/" + doc.snapshot.code + ".js") return send("text/javascript", doc.js)
        if (path === "/sources") return json(doc.sources.map((file) => address(doc.layout, file)).sort())
        if (path === "/source") {
          const name = request.searchParams.get("name")
          const file = doc.sources.find((f) => address(doc.layout, f) === name)
          if (!file) return json({ error: "文件不在当前作品中" }, 404)
          const text = await readFile(file, "utf8")
          return json({ text: text.slice(0, 200000), truncated: text.length > 200000 })
        }
        if (path !== "/save") return json({}, 404)
        const file = doc.layout.layerPath
        const { revision, layer } = await body(req)
        if (revision !== doc.snapshot.revision)
          return json({ error: "其他窗口或脚本已修改作品，已暂停写入" }, 409)
        if (!layer || typeof layer !== "object" || Array.isArray(layer)) throw Error("修改格式无效")
        const composed = composeProject(doc.base, layer)
        const raw = JSON.stringify(layer, null, 2) + "\n"
        const tmp = file + "." + randomUUID() + ".tmp"
        try {
          await writeFile(tmp, raw, { flag: "wx" })
          if (doc.stamp !== (await stamps(doc.files))) return json({ error: "作品在保存时已变化" }, 409)
          await rename(tmp, file)
        } finally {
          await unlink(tmp).catch(() => {})
        }
        const code = doc.snapshot.code
        const snapshot = { revision: hash(code + raw), code, layer, solo: doc.snapshot.solo }
        remember(prefix, { ...doc, ...composed, snapshot, stamp: await stamps(doc.files) })
        json(snapshot)
      })
      .catch((e: Error) => json({ error: e.message }, 400))
  })
  await new Promise<void>((ok, fail) => {
    server.once("error", fail)
    server.listen(port, "127.0.0.1", ok)
  })
  const listener = server.address()
  if (!listener || typeof listener === "string") throw Error("无法启动预览")
  url = "http://127.0.0.1:" + listener.port
  return {
    url,
    doc: initial,
    close: () => {
      server.close()
      server.closeAllConnections()
    },
  }
}
