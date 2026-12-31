import { mkdir, readFile, writeFile } from "node:fs/promises"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { build } from "esbuild"

const here = dirname(fileURLToPath(import.meta.url))
const output = resolve("out/unread-sunrise.html")

async function bundle(entry, define = {}) {
  const result = await build({
    entryPoints: [resolve(here, entry)],
    platform: "browser",
    target: "es2023",
    charset: "utf8",
    loader: { ".glsl": "text" },
    define,
    bundle: true,
    write: false,
    minify: true,
    legalComments: "inline",
  })
  return result.outputFiles[0].text
}

// file:// 下的 Worker 用 Blob 启动，场景、三维渲染和信都随 HTML 分发。
const worker = await bundle("raster.js")
const viewer = await bundle("viewer.js", { RASTER_WORKER: JSON.stringify(worker) })
const template = await readFile(resolve(here, "index.html"), "utf8")
const license = await readFile(new URL("../LICENSE", import.meta.resolve("three")), "utf8")
const html = template.replace("<!-- viewer -->", () =>
  "<script>" + viewer.replaceAll(/<\/script/gi, "<\\/script") + "</script>\n" +
  '<script type="text/plain" id="three-license">' + license + "</script>",
)
await mkdir(dirname(output), { recursive: true })
await writeFile(output, html)
console.log(output)
