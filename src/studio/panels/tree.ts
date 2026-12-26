import type { Composition } from "../../scene/document.ts"
import type { Part } from "../../scene/types.ts"
import { escapeText as esc, icon, symbols } from "../symbols.ts"
import { button } from "./inspector.ts"

const byId = (id: string) => document.getElementById(id)!

interface TreeState {
  doc: Composition
  rendered: Composition
  solo?: string
  selected?: string
  filter: string
  expanded: ReadonlySet<string>
}

/** Keep the reveal action bound to the same filtered rows as the current scroll handler. */
export function renderTree({ doc, rendered, solo, selected, filter, expanded }: TreeState) {
  const query = filter.trim().toLowerCase(),
    open = new Set<string>()
  if (query)
    for (const e of doc.index.values()) {
      const id = e.part.id
      const label = query.includes("/") ? id : id.slice(id.lastIndexOf("/") + 1)
      if ((label + " " + (e.part.name ?? "")).toLowerCase().includes(query)) {
        for (let parent: typeof e | undefined = e; parent; parent = parent.parent) open.add(parent.part.id)
      }
    }
  const rows: { p: Part; depth: number }[] = []
  function flatten(p: Part, depth = 0) {
    if (query && !open.has(p.id)) return
    rows.push({ p, depth })
    if (p.kind === "group" && (query || expanded.has(p.id)))
      for (const child of p.children) flatten(child, depth + 1)
  }
  for (const p of doc.project.scene.parts) flatten(p)
  function node({ p, depth }: (typeof rows)[number]): string {
    const group = p.kind === "group",
      expandedNow = !!query || expanded.has(p.id)
    const hidden = doc.index.get(p.id)!.hidden
    const outside = !!solo && !rendered.index.has(p.id)
    const id = esc(p.id)
    return (
      '<div data-part="' +
      id +
      '" title="' +
      id +
      '" class="row ' +
      (selected === p.id ? "on " : "") +
      (outside || rendered.index.get(p.id)?.hidden ? "muted" : "") +
      '" style="padding-left:' +
      Math.min(depth, 5) * 11 +
      'px">' +
      (group
        ? button(expandedNow ? "down" : "right", "", "展开或折叠", "toggle")
        : '<span class="pad"></span>') +
      '<span class="kind">' +
      icon(symbols[doc.instances.has(p.id) ? "spark" : group && expandedNow ? "open" : p.kind], 15) +
      '</span><span class="label">' +
      esc(p.name ?? p.id.slice(p.id.lastIndexOf("/") + 1)) +
      "</span>" +
      '<button class="solo ' +
      (solo === p.id ? "active" : "") +
      '" data-action="solo" title="' +
      (solo === p.id ? "退出只显示 · Esc" : "只显示此项 · S") +
      '">' +
      icon(symbols.scan, 14) +
      "</button>" +
      '<button class="eye" data-action="visible" title="' +
      (hidden ? "显示" : "隐藏") +
      '">' +
      icon(symbols[hidden ? "hidden" : "eye"], 14) +
      "</button></div>"
    )
  }
  byId("count").textContent = String(doc.index.size)
  const bar = byId("solo-bar")
  bar.hidden = !solo
  bar.innerHTML = solo
    ? icon(symbols.scan, 15) +
      "<span>只显示 · " +
      esc(doc.index.get(solo)?.part.name ?? solo) +
      "</span>" +
      button("x", "", "恢复场景与相机 · Esc", "leave-solo")
    : ""
  const list = byId("tree")
  // Only materialize rows close to the window, including during search.
  const height = 32,
    buffer = 12
  let start = -1,
    stop = -1
  function paint() {
    const first = Math.max(0, Math.min(rows.length - 1, Math.floor(list.scrollTop / height)) - buffer)
    const last = Math.min(rows.length, Math.ceil((list.scrollTop + list.clientHeight) / height) + buffer)
    if (first === start && last === stop) return
    start = first
    stop = last
    const spacer = (n: number) => (n ? '<div style="height:' + n * height + 'px"></div>' : "")
    list.innerHTML = rows.length
      ? spacer(first) + rows.slice(first, last).map(node).join("") + spacer(rows.length - last)
      : '<p class="fine">没有匹配的部件</p>'
  }
  list.onscroll = paint
  paint()
  return () => {
    const index = rows.findIndex(({ p }) => p.id === selected)
    if (index < 0) return
    const top = index * height
    if (top < list.scrollTop) list.scrollTop = top
    if (top + height > list.scrollTop + list.clientHeight) list.scrollTop = top + height - list.clientHeight
    paint()
  }
}
