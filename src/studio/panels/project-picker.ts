import {
  browseCatalog,
  childCountOf,
  generatorCountUnder,
  isGenerator,
  isShared,
  placementExample,
  searchCatalog,
  type CatalogItem,
  type FolderInfo,
  type TreeFolder,
} from "../../workspace/asset-info.ts"
import { escapeText as esc, icon, symbols } from "../symbols.ts"

type RootTab = "project" | "library" | "recent"
const rootLabels: Record<RootTab, string> = {
  project: "作品项目",
  library: "共享素材",
  recent: "最近打开",
}

interface Catalog {
  current: string
  items: CatalogItem[]
  folders?: Record<string, FolderInfo>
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
        <input id="project-search" aria-label="搜索建筑或输入路径" placeholder="搜索名称、主题、用途或输入路径（清空恢复目录浏览）" autocomplete="off" spellcheck="false" autofocus />
      </label>
      <button id="project-open" type="submit">打开</button>
    </form>
    <div id="project-filters" role="group" aria-label="浏览根目"></div>
    <nav id="project-breadcrumbs" aria-label="目录层级"></nav>
    <div id="project-error" role="alert" hidden></div>
    <div id="project-list"></div>
    <div class="picker-note">${icon(symbols.code, 15)}打开和放置会运行 TypeScript，请只使用可信来源</div>`
  const input = dialog.querySelector<HTMLInputElement>("#project-search")!
  const submit = dialog.querySelector<HTMLButtonElement>("#project-open")!
  const close = dialog.querySelector<HTMLButtonElement>("#close-projects")!
  const filters = dialog.querySelector<HTMLElement>("#project-filters")!
  const breadcrumbs = dialog.querySelector<HTMLElement>("#project-breadcrumbs")!
  const list = dialog.querySelector<HTMLElement>("#project-list")!
  const error = dialog.querySelector<HTMLElement>("#project-error")!

  let catalog: Catalog | undefined
  let root: RootTab = "project"
  let currentDir = ""
  let generatorsOnly = false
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

  function enterDir(nextRoot: RootTab, dir: string) {
    root = nextRoot
    currentDir = dir
    input.value = ""
    render()
  }

  function folderCard(folder: TreeFolder) {
    // If the folder is also an openable scene (e.g. atlas/islands), show it as a scene card with drill-down action.
    if (folder.item) return assetCard(folder.item, folder.count, folder.generatorCount)
    const tile = document.createElement("article")
    tile.className = "folder-card"
    const open = document.createElement("button")
    open.type = "button"
    open.className = "folder-open"
    open.dataset.folder = folder.path
    open.title = folder.path
    open.setAttribute("aria-label", "进入目录 " + folder.title)
    open.onclick = () => enterDir(root, folder.path)
    const coverHtml = folder.previews.length
      ? `<span class="folder-mosaic count-${Math.min(folder.previews.length, 4)}">` +
        folder.previews
          .slice(0, 4)
          .map((src) => `<img src="${esc(src)}" alt="" loading="lazy" />`)
          .join("") +
        `</span>`
      : `<span class="folder-glyph">${icon(symbols.group, 30)}</span>`
    const genBadge = folder.generatorCount
      ? `<span class="badge-gen" title="包含可编程生成的参数化建筑">${icon(symbols.spark, 11)} ${folder.generatorCount} 生成器</span>`
      : ""
    open.innerHTML =
      `<span class="tile-cover folder-cover">${coverHtml}<span class="folder-count">${folder.count} 项</span></span>` +
      `<div class="folder-head"><strong>${esc(folder.title)}</strong>${icon(symbols.right, 15)}</div>` +
      `<small>${esc(folder.path)}</small>` +
      `<div class="folder-meta">${genBadge}${folder.summary ? `<p>${esc(folder.summary)}</p>` : ""}</div>`
    tile.append(open)
    return tile
  }

  function assetCard(item: CatalogItem, nestedCount?: number, nestedGenerators?: number, showPathCrumb = false) {
    const { path, title, entry, info } = item
    const current = entry === catalog!.current
    const tile = document.createElement("article")
    tile.className = "asset-card" + (isGenerator(item) ? " is-generator" : "")

    const open = control("", () => void run(entry, false))
    open.dataset.project = path
    open.dataset.name = title
    open.title = entry
    open.setAttribute("aria-label", "打开 " + title + " " + path)
    if (current) open.setAttribute("aria-current", "page")

    const image = item.preview
      ? `<img src="${esc(item.preview)}" alt="" loading="lazy" />`
      : icon(item.group === "project" ? symbols.group : symbols.box, 28)
    const genCorner = isGenerator(item)
      ? `<span class="corner-gen" title="程序驱动生成器：可通过种子与结构参数批量生成多样建筑">${icon(symbols.spark, 11)} 可编程生成</span>`
      : ""
    open.innerHTML =
      `<span class="tile-cover">${image}${current ? "<b>当前</b>" : ""}${genCorner}</span>` +
      `<strong>${esc(title || path)}</strong><small>${esc(path)}</small>`
    tile.append(open)

    if (showPathCrumb && path.startsWith("@/")) {
      const segs = path.slice(2).split("/").slice(0, -1)
      if (segs.length) {
        const folders = catalog!.folders ?? {}
        const crumbText = segs
          .map((_, idx) => {
            const p = "@/" + segs.slice(0, idx + 1).join("/")
            return folders[p]?.title ?? segs[idx]
          })
          .join(" › ")
        const crumb = document.createElement("div")
        crumb.className = "tile-crumb"
        crumb.textContent = crumbText
        tile.append(crumb)
      }
    }

    if (info) {
      const body = document.createElement("div")
      body.className = "tile-info"
      const genTag = isGenerator(item)
        ? `<span class="badge-gen">${icon(symbols.spark, 11)} 生成器</span>`
        : ""
      body.innerHTML =
        `<b>${esc(info.category)}</b>${genTag} ` +
        esc(info.source || info.tags?.slice(0, 3).join(" · ") || "")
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
    const children = nestedCount ?? childCountOf(catalog!.items, path)
    if (children > 0) {
      const subGens = nestedGenerators ?? generatorCountUnder(catalog!.items, path)
      const label = "进入目录 · " + children + (subGens ? " · ✦" + subGens : "")
      const drill = control(label, () => enterDir(root === "library" && path.startsWith("@/shared") ? "library" : "project", path))
      drill.dataset.owner = path
      drill.title = "展开下一级子节点目录"
      actions.append(drill)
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

  function renderTopBar() {
    if (!catalog) return
    filters.replaceChildren()
    const items = catalog.items
    const projectCount = items.filter((i) => i.group === "project").length
    const libraryCount = items.filter(isShared).length
    const recentCount = items.filter((i) => i.group === "recent").length
    const tabs: [RootTab, number][] = [
      ["project", projectCount],
      ["library", libraryCount],
      ...(recentCount ? ([["recent", recentCount]] as [RootTab, number][]) : []),
    ]
    const searching = !!input.value.trim()
    for (const [key, count] of tabs) {
      const button = control(rootLabels[key] + " " + count, () => {
        root = key
        currentDir = ""
        input.value = ""
        render()
      })
      button.dataset.group = key
      button.setAttribute("aria-pressed", String(!searching && root === key))
      filters.append(button)
    }

    const spacer = document.createElement("span")
    spacer.className = "spacer"
    filters.append(spacer)

    const totalGens = items.filter(isGenerator).length
    const genToggle = document.createElement("button")
    genToggle.type = "button"
    genToggle.id = "project-generators-toggle"
    genToggle.className = "gen-toggle"
    genToggle.setAttribute("aria-pressed", String(generatorsOnly))
    genToggle.innerHTML = `${icon(symbols.spark, 13)} 仅看可编程生成 <span>${totalGens}</span>`
    genToggle.title = "筛出程序驱动生成、可批量变换结构的资产"
    genToggle.onclick = () => {
      generatorsOnly = !generatorsOnly
      render()
    }
    filters.append(genToggle)
  }

  function render() {
    const query = input.value.trim()
    submit.disabled = input.readOnly || !query
    if (!catalog) return
    renderTopBar()
    breadcrumbs.replaceChildren()
    list.replaceChildren()

    const foldersMeta = catalog.folders ?? {}

    // Search mode: flat ranked results across the entire catalog
    if (query) {
      const raw = searchCatalog(catalog.items, query, foldersMeta)
      const matched = generatorsOnly ? raw.filter(isGenerator) : raw
      const note = document.createElement("span")
      note.className = "crumb-summary"
      note.textContent = `搜索 “${query}” · 找到 ${matched.length} 项`
      breadcrumbs.append(note)
      const clear = control("返回目录", () => {
        input.value = ""
        render()
      })
      clear.className = "crumb-action"
      breadcrumbs.append(clear)
      breadcrumbs.hidden = false

      if (!matched.length) {
        const empty = document.createElement("p")
        empty.className = "picker-empty"
        empty.textContent = generatorsOnly
          ? "没有匹配的可编程生成建筑，可关闭「仅看可编程生成」重试，或直接输入目录路径打开。"
          : "没有匹配的建筑。可换用主题或部件名，或输入本机目录或 scene.ts 路径打开。"
        list.append(empty)
      } else {
        const section = document.createElement("section")
        for (const item of matched) section.append(assetCard(item, undefined, undefined, true))
        list.append(section)
      }
      list.scrollTop = 0
      return
    }

    // Hierarchical directory mode: render one folder level at a time
    const listing = browseCatalog(catalog.items, foldersMeta, root, currentDir, generatorsOnly)
    currentDir = listing.dir

    if (listing.breadcrumbs.length > 1) {
      const parentCrumb = listing.breadcrumbs[listing.breadcrumbs.length - 2]
      const up = control("‹ 上一级", () => enterDir(root, parentCrumb.path))
      up.className = "crumb-up"
      breadcrumbs.append(up)
    }

    listing.breadcrumbs.forEach((crumb, idx) => {
      if (idx > 0) {
        const sep = document.createElement("span")
        sep.className = "crumb-sep"
        sep.textContent = "›"
        breadcrumbs.append(sep)
      }
      const isLast = idx === listing.breadcrumbs.length - 1
      const btn = control(crumb.title, () => enterDir(root, crumb.path))
      btn.className = "crumb-btn"
      btn.disabled = isLast
      if (isLast) btn.setAttribute("aria-current", "location")
      breadcrumbs.append(btn)
    })

    if (listing.parentItem) {
      const openSelf = control("打开当前节点", () => void run(listing.parentItem!.entry, false))
      openSelf.className = "crumb-action"
      breadcrumbs.append(openSelf)
    }
    breadcrumbs.hidden = false

    const totalVisible = listing.folders.length + listing.items.length
    if (!totalVisible) {
      const empty = document.createElement("p")
      empty.className = "picker-empty"
      empty.textContent = generatorsOnly
        ? "此目录下没有标记为可编程生成的建筑，可返回上一级或关闭筛选。"
        : "此目录下暂时没有建筑。"
      list.append(empty)
    } else {
      if (listing.folders.length) {
        const folderSec = document.createElement("section")
        folderSec.className = "folder-grid"
        if (listing.items.length) {
          const h = document.createElement("h3")
          h.textContent = `子目录 · ${listing.folders.length}`
          folderSec.append(h)
        }
        for (const folder of listing.folders) folderSec.append(folderCard(folder))
        list.append(folderSec)
      }
      if (listing.items.length) {
        const itemSec = document.createElement("section")
        itemSec.className = "asset-grid"
        if (listing.folders.length) {
          const h = document.createElement("h3")
          h.textContent = `当前层级建筑 · ${listing.items.length}`
          itemSec.append(h)
        }
        for (const item of listing.items) itemSec.append(assetCard(item))
        list.append(itemSec)
      }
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
    list.inert = filters.inert = breadcrumbs.inert = input.readOnly = loading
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
    render()
  }
  const visibleRows = () => [
    ...list.querySelectorAll<HTMLButtonElement>("button[data-project], button[data-folder]"),
  ]
  dialog.querySelector("form")!.onsubmit = (e) => {
    e.preventDefault()
    const query = input.value.trim()
    const rows = visibleRows()
    const match = rows.find(
      (row) => row.dataset.project === query || row.title === query || row.dataset.name === query,
    )
    const byName = rows.length === 1 && !query.includes("/") ? rows[0] : undefined
    const target = match ?? byName
    if (target?.dataset.folder) {
      enterDir(root, target.dataset.folder)
      return
    }
    void run(target?.title ?? query, false)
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
    root = library ? "library" : "project"
    currentDir = ""
    generatorsOnly = false
    catalog = undefined
    input.value = entry
    busy(false)
    message()
    filters.replaceChildren()
    breadcrumbs.replaceChildren()
    breadcrumbs.hidden = true
    list.textContent = "正在读取建筑列表…"
    dialog.showModal()
    input.select()
    if (entry) void run(entry, false)
    void load(request.signal)
  }
}
