import {
  isShared,
  placementExample,
  searchCatalog,
  type CatalogItem,
  type ProjectGroup,
} from "../../workspace/asset-info.ts"
import { escapeText as esc, icon, symbols } from "../symbols.ts"

const groups = { project: "作品", library: "共享素材", child: "作品部件", recent: "最近打开" }
type Tab = ProjectGroup | "all"
interface Catalog {
  current: string
  items: CatalogItem[]
}

function tabOf(item: CatalogItem) {
  return isShared(item) ? "library" : item.group
}

export function bindProjectPicker(
  beforeOpen: () => Promise<void>,
  canPlace: () => boolean,
  place: (path: string) => Promise<void>,
) {
  const dialog = document.querySelector<HTMLDialogElement>("#project-picker")!
  dialog.setAttribute("aria-labelledby", "picker-heading")
  dialog.innerHTML = `
    <div class="files-heading">
      ${icon(symbols.open, 18)}
      <h2 id="picker-heading">作品与素材</h2>
      <span class="spacer"></span>
      <button id="close-projects" aria-label="关闭" title="关闭 · Esc">${icon(symbols.x)}</button>
    </div>
    <form>
      <label>${icon(symbols.search)}
        <input id="project-search" aria-label="搜索建筑或输入路径" placeholder="搜索名称、用途、出处或输入路径" autocomplete="off" spellcheck="false" autofocus />
      </label>
      <button id="project-open" type="submit">打开</button>
    </form>
    <div id="project-filters" role="group" aria-label="筛选建筑"></div>
    <div id="project-categories" role="group" aria-label="素材类别"></div>
    <div id="project-error" role="alert" hidden></div>
    <div id="project-list"></div>
    <div class="picker-note">${icon(symbols.code, 15)}打开和放置会运行 TypeScript，请只使用可信来源</div>`
  const input = dialog.querySelector<HTMLInputElement>("#project-search")!
  const submit = dialog.querySelector<HTMLButtonElement>("#project-open")!
  const close = dialog.querySelector<HTMLButtonElement>("#close-projects")!
  const filters = dialog.querySelector<HTMLElement>("#project-filters")!
  const categories = dialog.querySelector<HTMLElement>("#project-categories")!
  const list = dialog.querySelector<HTMLElement>("#project-list")!
  const error = dialog.querySelector<HTMLElement>("#project-error")!
  const order = Object.keys(groups) as ProjectGroup[]
  let catalog: Catalog | undefined
  let tab: Tab
  let owner: CatalogItem | undefined
  let category = ""
  let request: AbortController

  function message(text = "") {
    error.textContent = text
    error.hidden = !text
  }

  function control(label: string, action: () => void) {
    const button = document.createElement("button")
    button.type = "button"
    button.textContent = label
    button.onclick = action
    return button
  }

  function card(item: CatalogItem) {
    const { path, title, entry, info } = item
    const current = entry === catalog!.current
    const tile = document.createElement("article")
    const open = control("", () => void run(entry, false))
    open.dataset.project = path
    open.dataset.name = title
    open.title = entry
    open.setAttribute("aria-label", "打开 " + title + " " + path)
    if (current) open.setAttribute("aria-current", "page")
    const image = item.preview
      ? `<img src="${esc(item.preview)}" alt="" loading="lazy" />`
      : icon(item.group === "project" ? symbols.group : symbols.box, 28)
    open.innerHTML =
      `<span class="tile-cover">${image}${current ? "<b>当前</b>" : ""}</span>` +
      `<strong>${esc(title || path)}</strong><small>${esc(path)}</small>`
    tile.append(open)
    if (info) {
      const body = document.createElement("div")
      body.className = "tile-info"
      body.innerHTML = `<b>${esc(info.category)}</b> ${esc(info.source || info.tags?.slice(0, 3).join(" · ") || "")}`
      tile.append(body)
      if (info.sample) {
        const { size, controls } = info.sample
        const dims = document.createElement("div")
        dims.className = "tile-dims"
        dims.textContent =
          "样例 " + size.join("×") + (controls.length ? " · " + controls.length + " 参数" : " · 固定")
        dims.title = "默认体素宽 × 高 × 深" + (controls.length ? "\n" + controls.join("、") : "")
        tile.append(dims)
      }
      if (info.use) {
        const summary = document.createElement("p")
        summary.textContent = info.use
        summary.title = info.use
        tile.append(summary)
      }
    }
    const actions = document.createElement("div")
    actions.className = "tile-actions"
    if (item.group === "project" || item.group === "library") {
      const n = catalog!.items.filter((child) => child.owner === path).length
      if (n) {
        const parts = control("查看部件 · " + n, () => {
          owner = item
          tab = "child"
          category = input.value = ""
          render()
        })
        parts.dataset.owner = path
        actions.append(parts)
      }
    }
    if (isShared(item) && path.startsWith("@/") && !current) {
      if (canPlace()) {
        const insert = control("放置", () => void run(path, true))
        insert.dataset.place = path
        insert.title = "加入本作的放置菜单，并在视口中心地面放置一个实例"
        actions.append(insert)
      }
      const copy = control("复制用法", async () => {
        const code = placementExample(path)
        const text = code.import + "\n// 放进 build 返回的数组，按需改实例 ID\n" + code.place
        try {
          await navigator.clipboard.writeText(text)
          copy.textContent = "已复制"
        } catch {
          message(text)
        }
      })
      actions.append(copy)
    }
    if (actions.childElementCount) tile.append(actions)
    return tile
  }

  function render() {
    const query = input.value.trim()
    submit.disabled = input.readOnly || !query
    if (!catalog) return
    const items = searchCatalog(catalog.items, query)
    filters.replaceChildren()
    categories.replaceChildren()
    list.replaceChildren()
    function filter(key: Tab, label: string, n: number) {
      const button = control(label + " " + n, () => {
        tab = key
        owner = undefined
        category = ""
        render()
      })
      button.dataset.group = key
      button.setAttribute("aria-pressed", String(!owner && tab === key))
      filters.append(button)
    }
    if (query) filter("all", "全部", items.length)
    for (const key of order) {
      const count = items.filter((i) => tabOf(i) === key).length
      if (key !== "recent" || count) filter(key, groups[key], count)
    }
    if (owner) {
      const back = control("‹ 返回作品", () => {
        owner = undefined
        tab = "project"
        input.value = ""
        render()
      })
      categories.append(back, document.createTextNode(owner.title + " · 全部部件"))
    } else if (tab === "library") {
      const names = new Set(catalog.items.filter(isShared).map((i) => i.info?.category))
      for (const name of ["", ...[...names].filter(Boolean).sort()]) {
        if (name === undefined) continue
        const button = control(name || "全部", () => {
          category = name
          render()
        })
        button.setAttribute("aria-pressed", String(name === category))
        categories.append(button)
      }
    }
    categories.hidden = !categories.childElementCount
    let visible = 0
    for (const key of order) {
      if (owner && key !== "child") continue
      const rows = owner
        ? items.filter((i) => i.owner === owner!.path)
        : items.filter((i) => tabOf(i) === key && (!category || i.info?.category === category))
      if (!rows.length) continue
      const section = document.createElement("section")
      section.hidden = tab !== "all" && tab !== key
      if (!section.hidden) visible += rows.length
      if (tab === "all") {
        const heading = document.createElement("h3")
        heading.textContent = groups[key] + " · " + rows.length
        section.append(heading)
      }
      if (key === "child" && !query) rows.sort((a, b) => Number(!!b.info) - Number(!!a.info))
      for (const row of rows) section.append(card(row))
      list.append(section)
    }
    if (!visible) {
      const empty = document.createElement("p")
      empty.textContent = query
        ? "没有匹配的建筑。可换用部件名，或输入本机目录或 scene.ts 的路径打开。"
        : "这里还没有建筑。"
      list.append(empty)
    }
    list.scrollTop = 0
  }

  async function load(signal: AbortSignal) {
    try {
      const response = await fetch("projects", { signal })
      const data = await response.json()
      if (signal.aborted) return
      if (!response.ok) throw new Error(data.error ?? "无法读取建筑列表")
      catalog = data
      render()
    } catch (e) {
      if (!signal.aborted) {
        list.textContent = "也可以输入本机目录或 scene.ts 的路径打开。"
        message(e instanceof Error ? e.message : String(e))
      }
    }
  }

  function busy(loading: boolean, inserting = false) {
    list.inert = filters.inert = categories.inert = input.readOnly = loading
    close.disabled = loading && inserting
    submit.disabled = loading || !input.value.trim()
    submit.textContent = loading ? (inserting ? "放置中…" : "打开中…") : "打开"
  }

  async function run(path: string, inserting: boolean) {
    if (!path || input.readOnly) return
    const { signal } = request
    message()
    busy(true, inserting)
    try {
      await beforeOpen()
      if (signal.aborted) return
      if (inserting) {
        await place(path)
        dialog.close()
        return
      }
      const response = await fetch("open", {
        method: "POST",
        signal,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ path }),
      })
      const data = await response.json()
      if (signal.aborted) return
      if (!response.ok) throw new Error(data.error ?? "无法打开这座建筑")
      dialog.close()
      location.assign(data.url)
    } catch (e) {
      if (!signal.aborted) {
        busy(false)
        message(e instanceof Error ? e.message : String(e))
        input.focus()
      }
    }
  }

  input.oninput = () => {
    message()
    if (!owner && tab !== "library") tab = input.value.trim() ? "all" : "project"
    render()
  }
  const visibleRows = () => [
    ...list.querySelectorAll<HTMLButtonElement>("section:not([hidden]) button[data-project]"),
  ]
  dialog.querySelector("form")!.onsubmit = (e) => {
    e.preventDefault()
    const query = input.value.trim()
    const rows = visibleRows()
    const match = rows.find(
      (row) => row.dataset.project === query || row.title === query || row.dataset.name === query,
    )
    const byName = rows.length === 1 && !query.includes("/") ? rows[0] : undefined
    void run(match?.title ?? byName?.title ?? query, false)
  }
  dialog.onkeydown = (e) => {
    if (e.isComposing || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return
    const rows = [input, ...visibleRows()]
    const index = rows.findIndex((row) => row === e.target)
    if (index < 0) return
    e.preventDefault()
    rows[index + (e.key === "ArrowDown" ? 1 : -1)]?.focus()
  }
  close.onclick = () => dialog.close()
  dialog.oncancel = (e) => {
    if (close.disabled) e.preventDefault()
  }
  dialog.onclose = () => {
    if (!dialog.open) request.abort()
  }
  return (entry = "", library = false) => {
    if (dialog.open) return
    request?.abort()
    request = new AbortController()
    tab = library ? "library" : "project"
    owner = catalog = undefined
    category = ""
    input.value = entry
    busy(false)
    message()
    filters.replaceChildren()
    categories.replaceChildren()
    list.textContent = "正在读取建筑列表…"
    dialog.showModal()
    input.select()
    if (entry) void run(entry, false)
    void load(request.signal)
  }
}
