import { escapeText as esc, icon, symbols } from "../symbols.ts"

const groups = {
  project: "作品",
  recent: "最近打开",
  library: "共享建筑",
  child: "子建筑",
}
type Group = keyof typeof groups
interface Item {
  path: string
  title: string
  group: Group
  entry: string
}
interface Catalog {
  current: string
  items: Item[]
}

export function bindProjectPicker(beforeOpen: () => Promise<void>) {
  const dialog = document.querySelector<HTMLDialogElement>("#project-picker")!
  dialog.setAttribute("aria-labelledby", "picker-heading")
  dialog.innerHTML = `
    <div class="files-heading">
      ${icon(symbols.open, 18)}
      <h2 id="picker-heading">打开建筑</h2>
      <span class="spacer"></span>
      <button id="close-projects" aria-label="关闭" title="关闭 · Esc">${icon(symbols.x)}</button>
    </div>
    <form>
      <label>${icon(symbols.search)}
        <input id="project-search" aria-label="搜索建筑或输入路径" placeholder="搜索建筑，或输入目录、scene.ts 路径" autocomplete="off" spellcheck="false" autofocus />
      </label>
      <button id="project-open" type="submit">打开</button>
    </form>
    <div id="project-filters" role="group" aria-label="筛选建筑"></div>
    <div id="project-error" role="alert" hidden></div>
    <div id="project-list"></div>
    <div class="picker-note">${icon(symbols.code, 15)}建筑会运行 TypeScript，只打开可信来源</div>`
  const input = dialog.querySelector<HTMLInputElement>("#project-search")!
  const submit = dialog.querySelector<HTMLButtonElement>("#project-open")!
  const filters = dialog.querySelector<HTMLElement>("#project-filters")!
  const list = dialog.querySelector<HTMLElement>("#project-list")!
  const error = dialog.querySelector<HTMLElement>("#project-error")!
  const order = Object.keys(groups) as Group[]
  let catalog: Catalog | undefined
  let group: Group | "all" = "all"
  let request: AbortController

  function message(text = "") {
    error.textContent = text
    error.hidden = !text
  }

  function render() {
    const query = input.value.trim().toLowerCase()
    submit.disabled = input.readOnly || !query
    for (const button of filters.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(group === button.dataset.group))
    }
    if (!catalog) return
    list.replaceChildren()
    for (const key of order) {
      if (group !== "all" && group !== key) continue
      const items = catalog.items.filter(
        (item) =>
          item.group === key &&
          (!query || [item.title, item.path, item.entry].some((value) => value.toLowerCase().includes(query))),
      )
      if (!items.length) continue
      const heading = document.createElement("h3")
      heading.textContent = groups[key] + " · " + items.length
      list.append(heading)
      for (const item of items) {
        const button = document.createElement("button")
        button.dataset.project = item.path
        button.dataset.name = item.title
        button.title = item.entry
        const current = item.entry === catalog.current
        if (current) button.setAttribute("aria-current", "page")
        button.innerHTML =
          icon(key === "project" ? symbols.group : symbols.box, 17) +
          "<span>" +
          esc(item.title || item.path) +
          "<small>" +
          esc(item.path) +
          "</small></span>" +
          (current ? "<b>当前</b>" : icon(symbols.right, 15))
        button.onclick = () => void open(item.entry)
        list.append(button)
      }
    }
    if (!list.childElementCount) {
      const empty = document.createElement("p")
      empty.textContent = query
        ? "没有匹配的建筑。输入本机目录或 scene.ts 的路径后，点击「打开」。"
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
      for (const [key, label] of Object.entries({ all: "全部", ...groups })) {
        if (key !== "all" && !data.items.some((item: Item) => item.group === key)) continue
        const button = document.createElement("button")
        button.textContent = label
        button.dataset.group = key
        button.onclick = () => {
          group = key as Group | "all"
          render()
        }
        filters.append(button)
      }
      render()
    } catch (e) {
      if (!signal.aborted) {
        list.textContent = "也可以输入本机目录或 scene.ts 的路径打开。"
        message(e instanceof Error ? e.message : String(e))
      }
    }
  }

  function busy(loading: boolean) {
    list.inert = filters.inert = input.readOnly = loading
    submit.disabled = loading || !input.value.trim()
    submit.textContent = loading ? "打开中…" : "打开"
  }

  async function open(path: string) {
    if (!path || input.readOnly) return
    const { signal } = request
    message()
    busy(true)
    try {
      await beforeOpen()
      if (signal.aborted) return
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
  dialog.querySelector("form")!.onsubmit = (e) => {
    e.preventDefault()
    const query = input.value.trim()
    const rows = [...list.querySelectorAll<HTMLButtonElement>("button")]
    const match = rows.find(
      (row) => row.dataset.project === query || row.title === query || row.dataset.name === query,
    )
    const byName = rows.length === 1 && !query.includes("/") ? rows[0] : undefined
    void open(match?.title ?? byName?.title ?? query)
  }
  dialog.onkeydown = (e) => {
    if (e.isComposing || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return
    const rows = [input, ...list.querySelectorAll<HTMLButtonElement>("button")]
    const index = rows.findIndex((row) => row === e.target)
    if (index < 0) return
    e.preventDefault()
    rows[index + (e.key === "ArrowDown" ? 1 : -1)]?.focus()
  }
  dialog.querySelector<HTMLButtonElement>("#close-projects")!.onclick = () => dialog.close()
  dialog.onclose = () => {
    if (!dialog.open) request.abort()
  }
  return (entry = "") => {
    if (dialog.open) return
    request?.abort()
    request = new AbortController()
    group = "all"
    catalog = undefined
    input.value = entry
    busy(false)
    message()
    filters.replaceChildren()
    list.textContent = "正在读取建筑列表…"
    dialog.showModal()
    input.select()
    if (entry) void open(entry)
    void load(request.signal)
  }
}
