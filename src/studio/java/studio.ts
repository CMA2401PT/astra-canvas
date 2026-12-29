import type { Composition, Layer } from "../../scene/document.ts"
import { sourceFile, type Units } from "../../workspace/sources.ts"
import { fetchBindings, JavaView, readJavaPack, saveBinding } from "./view.ts"
import { showJavaPicker } from "./picker.ts"
import { thumbnailer } from "./thumbnail.ts"

/** Browser-only state. A binding edit never enters the scene's edits or undo history. */
export class JavaStudio {
  private resources?: ReturnType<typeof readJavaPack>
  private thumbnails?: ReturnType<typeof thumbnailer>
  private whole?: JavaView
  private isolated?: JavaView
  private signature = ""
  private lastHit?: { id: string; key: string }
  private current?: JavaView
  get rows() {
    return this.current?.rows ?? []
  }
  get ready() {
    return !!this.signature
  }

  async prepare(doc: Composition, units: Units, layer: Layer, solo: string | undefined, active: () => boolean) {
    const [resources, bindings] = await Promise.all([
      (this.resources ??= readJavaPack().catch((e) => {
        this.resources = undefined
        throw e
      })),
      fetchBindings(),
    ])
    if (!active()) return
    this.signature = JSON.stringify(bindings)
    this.current = solo ? (this.isolated ??= new JavaView(resources)) : (this.whole ??= new JavaView(resources))
    return this.current.use(doc, units, layer, bindings)
  }
  async changed() {
    if (!this.signature || document.querySelector("dialog[open]")) return false
    const signature = this.signature
    const next = await fetchBindings()
    return signature === this.signature && signature !== JSON.stringify(next)
  }
  hit(id: string, material: string) {
    this.lastHit = { id, key: material.split("::").at(-1)! }
  }
  progress(active: boolean) {
    const button = document.getElementById("java-link")!
    button.hidden = !active
    if (!active) return
    const used = this.rows.filter((row) => row.block && !row.error).length
    document.getElementById("java-progress")!.textContent = this.rows.length ? used + "/" + this.rows.length : ""
    button.title = "绑定 Java 方块 · " + used + " / " + this.rows.length + " 种材质已绑定"
  }
  async pick(doc: Composition, units: Units, selected: string, code: string) {
    if (!this.resources || !this.current) return false
    const data = await this.resources
    const selectedFile = sourceFile(doc, units, selected)
    const selectedKey =
      this.lastHit?.id === selected ? this.lastHit.key : doc.index.get(selected)?.fill?.split("::").at(-1)
    this.thumbnails ??= thumbnailer(data.pack.models)
    let saved = false
    await showJavaPicker({
      rows: this.rows,
      items: data.items,
      selectedFile,
      selectedKey,
      thumbnail: this.thumbnails.thumbnail,
      async bind(row, block) {
        await saveBinding({ file: row.file, key: row.key, block, previous: row.imported ? undefined : row.block, code })
        saved = true
      },
    })
    return saved
  }
  leave() {
    this.signature = ""
  }
  dispose() {
    this.whole?.dispose()
    this.isolated?.dispose()
    this.thumbnails?.dispose()
  }
}
