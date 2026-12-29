import type { Composition } from "../../scene/document.ts"
import type { Units } from "../../workspace/sources.ts"
import { escapeText as esc, icon, symbols } from "../symbols.ts"

const get = (id: string) => document.getElementById(id)!
const dialog = get("workspace") as HTMLDialogElement
const filter = get("filter-files") as HTMLInputElement
const sources = get("sources")
const code = get("file-code")
let ticket = 0

function fileKind(path: string) {
  if (path.endsWith(".obj")) return "OBJ"
  if (path.endsWith(".mtl")) return "MTL"
  return path.split(".").at(-1)!.toUpperCase()
}

export async function showFiles(
  doc: Composition,
  units: Units,
  preferred: string | undefined,
  locate: (id: string, solo: boolean) => void,
  openEntry: (path: string) => void,
) {
  const request = ++ticket
  get("close-files").onclick = () => dialog.close()
  dialog.showModal()
  sources.textContent = "正在读取…"
  code.textContent = ""
  filter.value = ""
  const paths: string[] = await (await fetch("sources")).json()
  if (ticket !== request) return
  const entries = new Map([...units].map(([def, file]) => [file, def]))
  const uses = new Map<string, string[]>()
  for (const [id, { definition }] of doc.instances) {
    const file = units.get(definition)
    if (!file) continue
    if (!uses.has(file)) uses.set(file, [])
    uses.get(file)!.push(id)
  }
  let active = preferred ?? paths.find((p) => p === "./scene.ts") ?? paths[0]
  function list() {
    sources.replaceChildren()
    const term = filter.value.trim().toLowerCase()
    for (const [key, title] of [
      ["local", "本作品"],
      ["shared", "引用的建筑"],
      ["asset", "代码与资源"],
    ]) {
      const rows = paths.filter((p) => {
        const kind = entries.has(p) ? (p.startsWith("@/") ? "shared" : "local") : "asset"
        return kind === key && (p + " " + (entries.get(p)?.name ?? "")).toLowerCase().includes(term)
      })
      if (rows.length === 0) continue
      const head = document.createElement("h4")
      head.textContent = title + " · " + rows.length
      sources.append(head)
      for (const path of rows) {
        const def = entries.get(path)
        const el = document.createElement("button")
        el.className = path === active ? "on" : ""
        el.innerHTML =
          icon(def ? symbols.spark : symbols.code, 15) +
          "<span>" +
          esc(def?.name ?? path.split("/").at(-1)!) +
          "<small>" +
          esc(path) +
          "</small></span><b>" +
          (def ? String(uses.get(path)?.length ?? 0) : esc(fileKind(path))) +
          "</b>"
        el.title = path
        el.onclick = () => {
          active = path
          list()
          void show(path)
        }
        sources.append(el)
      }
    }
    if (!sources.childElementCount) sources.textContent = "没有匹配的文件"
  }
  async function show(path: string) {
    get("filename").textContent = path
    const refs = get("references")
    refs.replaceChildren()
    const ids = uses.get(path) ?? []
    if (ids.length) {
      const select = document.createElement("select")
      select.setAttribute("aria-label", "场景中的实例")
      const search = document.createElement("input")
      search.placeholder = "过滤 " + ids.length.toLocaleString() + " 个实例"
      search.className = "field"
      const update = () => {
        const matches = ids.filter((id) => id.includes(search.value)).slice(0, 120)
        select.replaceChildren(...matches.map((id) => new Option(id, id)))
        select.disabled = !matches.length
      }
      search.oninput = update
      update()
      if (ids.length > 120) refs.append(search)
      refs.append(select)
      for (const solo of [false, true]) {
        const b = document.createElement("button")
        b.textContent = solo ? "只显示" : "定位"
        b.onclick = () => {
          if (select.value) {
            dialog.close()
            locate(select.value, solo)
          }
        }
        refs.append(b)
      }
    }
    if (entries.has(path) && path !== "./scene.ts") {
      const open = document.createElement("button")
      open.textContent = "独立打开"
      open.title = "打开这座建筑自己的工程与编辑记录"
      open.onclick = () => {
        dialog.close()
        openEntry(path)
      }
      refs.append(open)
    }
    if (path.endsWith(".schem")) {
      code.textContent = "Sponge 结构文件。请在画布中查看方块，在所属建筑的 scene.ts 中调整裁剪与材质。"
      return
    }
    code.textContent = "读取中…"
    try {
      const data = await (await fetch("source?" + new URLSearchParams({ name: path }))).json()
      if (ticket !== request || active !== path) return
      code.textContent = data.error ?? data.text + (data.truncated ? "\n… 仅预览前 20 万个字符" : "")
      code.scrollTo(0, 0)
    } catch {
      if (active === path) code.textContent = "读取失败"
    }
  }
  filter.oninput = list
  list()
  sources.querySelector(".on")?.scrollIntoView({ block: "nearest" })
  if (active) await show(active)
}
