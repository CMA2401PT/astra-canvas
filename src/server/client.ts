import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { bundle, threeModule } from "../workspace/bundle.ts"
import { app } from "../workspace/paths.ts"

/** Resolve the browser entry points here. URLs used by open tabs stay independent of the source tree. */
export async function clientAssets() {
  const studio = join(app, "src/studio")
  const [html, css, ui, worker, three] = await Promise.all([
    readFile(join(studio, "index.html"), "utf8"),
    bundle(join(studio, "ui.css")),
    bundle(join(studio, "main.ts")),
    bundle(join(studio, "viewport/worker.ts")),
    bundle(fileURLToPath(threeModule)),
  ])
  const assets = new Map([
    ["/ui.js", ui.text],
    ["/worker.js", worker.text],
    ["/three.js", three.text],
  ])
  return { html, css: css.text, assets }
}
