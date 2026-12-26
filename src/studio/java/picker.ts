import { escapeText as esc, icon, symbols } from "../symbols.ts"
import { stateKey } from "../../java/bindings.ts"
import { searchBlocks, type JavaItem } from "../../java/catalog.ts"

import type { BindingRow } from "../../java/bindings.ts"
export interface PickerOptions {
  rows: BindingRow[]
  items: JavaItem[]
  selectedFile?: string
  selectedKey?: string
  thumbnail: (block: JavaItem) => string
  bind: (row: BindingRow, block: string | undefined) => Promise<void>
}

const shapes: Record<string, string> = {
  cube: "实心块",
  glass: "玻璃",
  leaves: "树叶",
  slab: "台阶",
  stairs: "楼梯",
  fence: "栅栏",
  pane: "玻璃板与栏杆",
  wall: "墙",
  flower: "花草",
  door: "门",
  light: "灯具",
  fluid: "流体",
  other: "其他",
}
const propertyNames: Record<string, string> = {
  facing: "朝向",
  axis: "轴向",
  shape: "形状",
  type: "类型",
  half: "半部",
  east: "东",
  west: "西",
  north: "北",
  south: "南",
  up: "上",
  down: "下",
  lit: "点亮",
  open: "开启",
  age: "生长",
  level: "等级",
  rotation: "旋转",
  hinge: "门轴",
  powered: "通电",
  hanging: "悬挂",
}
const valueNames: Record<string, string> = {
  east: "东",
  west: "西",
  north: "北",
  south: "南",
  up: "向上",
  down: "向下",
  true: "是",
  false: "否",
  top: "上半",
  bottom: "下半",
  upper: "上部",
  lower: "下部",
  double: "双层",
  none: "无",
  low: "矮",
  tall: "高",
  straight: "直",
  inner_left: "左内角",
  inner_right: "右内角",
  outer_left: "左外角",
  outer_right: "右外角",
  left: "左",
  right: "右",
}
const short = (id: string) => id.replace(/^minecraft:/, "")

// A lone fence post or the edge of an isolated pane hides its silhouette.
// Only the thumbnail shows an example connection. No added states are saved.
function sampleModel(item: JavaItem, overrides: Record<string, string> = {}) {
  const state = { ...item.defaults }
  if (item.shape === "wall") state.east = state.west = "low"
  if (item.shape === "fence" || item.shape === "pane") state.east = state.west = "true"
  const model = item.states[stateKey({ ...state, ...overrides })] ?? item.model
  return model === item.model ? item : { ...item, model }
}

export async function showJavaPicker(opts: PickerOptions) {
  const dialog = document.querySelector<HTMLDialogElement>("#java-picker")!
  if (dialog.open) return
  dialog.setAttribute("aria-labelledby", "java-title")
  dialog.innerHTML = `
    <div class="files-heading">
      ${icon(symbols.swatch, 18)}<h2 id="java-title">Java 方块绑定</h2>
      <span id="java-count"></span>
      <span class="spacer"></span><button id="java-close" title="关闭 · Esc" aria-label="关闭">${icon(symbols.x)}</button>
    </div>
    <div class="java-left">
      <div class="java-filters">
        <label class="search">${icon(symbols.search)}<input type="search" id="java-material-search" aria-label="搜索建筑或材质" placeholder="建筑或材质" /></label>
        <label><input id="java-missing" type="checkbox" />仅未绑定</label>
      </div>
      <div id="java-materials"></div>
    </div>
    <div class="java-right">
      <div class="java-filters">
        <label class="search">${icon(symbols.search)}<input type="search" id="java-search" placeholder="搜索 Java 方块名称或 ID" aria-label="搜索 Java 方块" autocomplete="off" spellcheck="false" autofocus /></label>
        <select id="java-shape" aria-label="方块形状"><option value="">全部形状</option></select>
      </div>
      <div id="java-results"></div>
      <div class="java-scroll"><div id="java-blocks"></div><button id="java-more">显示更多</button></div>
      <div class="java-selection">
        <div id="java-preview"></div>
        <div id="java-states"></div>
        <div class="java-actions">
          <span id="java-message" role="status"></span>
          <button id="java-unbind">解除绑定</button><button id="java-bind">${icon(symbols.check, 15)}绑定</button>
        </div>
      </div>
    </div>`
  const get = <E extends HTMLElement = HTMLElement>(id: string) => dialog.querySelector<E>("#java-" + id)!
  const materials = get("materials"),
    blocks = get("blocks"),
    states = get("states")
  const filter = get<HTMLInputElement>("material-search"),
    missing = get<HTMLInputElement>("missing")
  const search = get<HTMLInputElement>("search"),
    shape = get<HTMLSelectElement>("shape")
  const bind = get<HTMLButtonElement>("bind"),
    unbind = get<HTMLButtonElement>("unbind")
  const more = get("more"),
    close = get("close")
  for (const [value, name] of Object.entries(shapes)) shape.add(new Option(name, value))

  let row =
    opts.rows.find(
      (r) =>
        (!opts.selectedFile || r.file === opts.selectedFile) && (!opts.selectedKey || r.key === opts.selectedKey),
    ) ?? opts.rows.find((r) => r.file === opts.selectedFile)
  let choice: JavaItem | undefined
  let props: Record<string, string> = {}
  let matches: JavaItem[] = []
  let shown = 0
  let saving = false

  function message(text: string, error = false) {
    get("message").textContent = text
    get("message").classList.toggle("error", error)
  }
  function swatch(material: BindingRow) {
    const el = document.createElement("i")
    el.style.backgroundColor = material.color
    el.title = material.color
    return el
  }
  function resultId() {
    if (!choice) return
    const explicit = stateKey(props)
    return choice.id + (explicit ? "[" + explicit + "]" : "")
  }
  function preview() {
    const view = get("preview")
    view.replaceChildren()
    unbind.disabled = !row?.block
    bind.disabled = !row || !choice || row.block === resultId()
    if (!row) {
      view.textContent = "选择左侧的视觉材质"
      return
    }
    const label = document.createElement("span")
    label.innerHTML = "<strong>" + esc(row.name) + "</strong><small>" + esc(row.building) + "</small>"
    label.title = row.file + " · " + row.key + " · " + row.color
    view.append(swatch(row), label)
    const target = document.createElement("span")
    if (choice && !choice.states[stateKey({ ...choice.defaults, ...props })]) {
      bind.disabled = true
      target.textContent = "此状态组合无可见模型，请调整属性"
    } else if (choice) {
      const img = new Image()
      img.alt = ""
      img.src = opts.thumbnail(sampleModel(choice, props))
      view.insertAdjacentHTML("beforeend", icon(symbols.right, 16))
      view.append(img)
      target.innerHTML = "<strong>" + esc(choice.name) + "</strong><small>" + esc(resultId()!) + "</small>"
      target.title = resultId()!
    } else target.textContent = row.block ? "当前方块不可用，选择其他方块" : "选择方块后点击绑定"
    view.append(target)
  }
  function select(item?: JavaItem) {
    choice = item
    props = {}
    states.replaceChildren()
    blocks
      .querySelectorAll<HTMLButtonElement>("button")
      .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.id === item?.id)))
    if (item) {
      const values = new Map<string, Set<string>>()
      for (const key of Object.keys(item.states)) {
        for (const p of key.split(",")) {
          const [name, value] = p.split("=")
          if (!value) continue
          if (!values.has(name)) values.set(name, new Set())
          values.get(name)!.add(value)
        }
      }
      const linked = ["fence", "pane", "wall"].includes(item.shape)
      const current = row?.block
      const saved =
        current && short(current.split("[")[0]) === short(item.id) ? current.match(/\[(.+)\]/)?.[1] : undefined
      for (const [name, options] of values) {
        const field = document.createElement("label")
        field.textContent = propertyNames[name] ? propertyNames[name] + " · " + name : name
        const pick = document.createElement("select")
        pick.dataset.property = name
        pick.setAttribute("aria-label", name)
        const connect = linked && ["east", "west", "south", "north", "up"].includes(name)
        const fallback = item.defaults[name]
        pick.add(new Option(connect ? "自动连接" : "默认 · " + (valueNames[fallback] ?? fallback), ""))
        for (const value of options)
          pick.add(new Option(valueNames[value] ? valueNames[value] + " · " + value : value, value))
        const prior = saved
          ?.split(",")
          .find((pair) => pair.startsWith(name + "="))
          ?.split("=")[1]
        if (prior && options.has(prior)) props[name] = pick.value = prior
        pick.onchange = () => {
          if (pick.value) props[name] = pick.value
          else delete props[name]
          message("")
          preview()
        }
        field.append(pick)
        states.append(field)
      }
    }
    preview()
  }
  function batch() {
    for (const item of matches.slice(shown, shown + 30)) {
      const button = document.createElement("button")
      button.dataset.id = item.id
      button.title = item.name + " · " + item.id + " · " + (shapes[item.shape] ?? item.shape)
      button.setAttribute("aria-pressed", String(choice?.id === item.id))
      const img = new Image()
      img.alt = ""
      img.src = opts.thumbnail(sampleModel(item))
      const name = document.createElement("span")
      name.textContent = short(item.name)
      button.append(img, name)
      button.onclick = () => {
        message("")
        select(item)
      }
      blocks.append(button)
      shown++
    }
    more.hidden = shown >= matches.length
  }
  function results() {
    const query = search.value.trim()
    const preferred = !query && !shape.value ? row?.shape : undefined
    matches = searchBlocks(opts.items, {
      query,
      shape: shape.value || undefined,
      color: row?.color,
      preferShape: preferred,
    })
    get("results").textContent =
      matches.length + " 种方块" + (row ? (preferred ? " · 相同形状、相近颜色优先" : " · 相近颜色优先") : "")
    shown = 0
    blocks.textContent = matches.length ? "" : "没有匹配的方块，请调整名称或形状"
    blocks.parentElement!.scrollTop = 0
    batch()
  }
  function list() {
    const query = filter.value.trim().toLowerCase()
    const visible = opts.rows.filter(
      (r) =>
        (!missing.checked || !r.block || r.error) &&
        [r.file, r.building, r.key, r.name, r.block].join(" ").toLowerCase().includes(query),
    )
    if (!row || !visible.includes(row)) row = visible[0]
    get("count").textContent =
      "已绑定 " + opts.rows.filter((r) => r.block && !r.error).length + " / " + opts.rows.length
    materials.replaceChildren()
    const groups = new Map<string, BindingRow[]>()
    for (const r of visible) {
      if (!groups.has(r.file)) groups.set(r.file, [])
      groups.get(r.file)!.push(r)
    }
    for (const [file, rows] of groups) {
      const heading = document.createElement("h3")
      heading.innerHTML = esc(rows[0].building) + "<small>" + esc(file) + "</small>"
      heading.title = file
      materials.append(heading)
      for (const r of rows) {
        const button = document.createElement("button")
        button.dataset.file = file
        button.dataset.key = r.key
        button.setAttribute("aria-pressed", String(r === row))
        button.title = r.name + " · " + r.key + " · " + (r.block ?? "未绑定")
        button.append(swatch(r))
        button.insertAdjacentHTML(
          "beforeend",
          "<span>" +
            esc(r.name) +
            "<small>" +
            esc(r.block ? short(r.block) : "未绑定") +
            "</small></span><small>" +
            r.count.toLocaleString() +
            " 格</small>",
        )
        button.onclick = () => {
          row = r
          materials.querySelector('[aria-pressed="true"]')?.setAttribute("aria-pressed", "false")
          button.setAttribute("aria-pressed", "true")
          updateRow()
        }
        materials.append(button)
      }
    }
    if (!visible.length) materials.textContent = opts.rows.length ? "没有匹配的材质" : "当前视图没有可绑定的材质"
    materials.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest" })
    updateRow()
  }
  function updateRow() {
    const id = row?.block?.split("[")[0]
    select(id ? opts.items.find((b) => short(b.id) === short(id)) : undefined)
    results()
    if (row?.error) message(row.error, true)
    else message(row?.block ? "同一建筑文件的实例共用绑定" : "未绑定的格子在 Java 视图中留空")
  }

  async function write(block?: string) {
    if (!row || saving) return
    saving = true
    dialog.inert = true
    message("保存中…")
    try {
      await opts.bind(row, block)
      row.block = block
      delete row.error
      list()
      message(block ? "已绑定 · " + short(block) : "已解除绑定")
    } catch (error) {
      message(error instanceof Error ? error.message : String(error), true)
    } finally {
      dialog.inert = false
      saving = false
    }
  }
  bind.onclick = () => void write(resultId())
  unbind.onclick = () => void write()
  dialog.oncancel = (e) => {
    if (saving) e.preventDefault()
  }
  dialog.onkeydown = (event) => {
    if (event.key === "Escape" && !event.isComposing && !saving) {
      event.preventDefault()
      event.stopPropagation()
      dialog.close()
    }
  }
  close.onclick = () => dialog.close()
  filter.oninput = missing.onchange = list
  search.oninput = shape.onchange = results
  more.onclick = batch
  dialog.showModal()
  try {
    list()
    await new Promise<void>((resolve) => (dialog.onclose = () => resolve()))
  } finally {
    dialog.onclose = dialog.oncancel = null
    dialog.close()
    dialog.replaceChildren()
  }
}
