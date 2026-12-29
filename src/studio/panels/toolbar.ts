import type { Building } from "../../scene/building.ts"
import type { Stage } from "../viewport/stage.ts"
import { escapeText as esc, icon, symbols, type SymbolName } from "../symbols.ts"
import { button, kinds, type Tool } from "./inspector.ts"
import { placeMenus } from "./workbench.ts"

const byId = (id: string) => document.getElementById(id)!
type Catalog = Record<string, Building>

interface Toolbar {
  stage: Stage
  tool: Tool
  mode: string
  solo?: string
  trial: string | null
  catalog: Catalog
}

export function renderViews(stage: Stage) {
  byId("views").innerHTML = stage.frames
    .map(({ camera: c }) =>
      button(
        "camera",
        '<span class="label">' + esc(c.name) + "</span><small>" + (c.ortho ? "正交" : "透视") + "</small>",
        c.id,
        "camera:" + c.id,
        c.id === stage.active,
      ),
    )
    .join("")
}

export function renderStats({
  stage,
  mode,
  tool,
  parts,
  count,
}: Pick<Toolbar, "stage" | "mode" | "tool"> & {
  parts: number
  count: number
}) {
  byId("stats").innerHTML =
    icon(symbols[mode === "java" ? "blocks" : mode === "model" ? "box" : "voxel"], 14) +
    (mode === "model" ? parts + " 个部件" : count.toLocaleString("en-US") + " 格") +
    '<span class="divider"></span>' +
    stage.frames.length +
    " 个视口"
  const stats = document.body.dataset.stats
  if (mode !== "model" && stats) {
    const { recomputed, parts, changed, chunks, meshed } = JSON.parse(stats)
    byId("stats").title =
      "重新采样 " +
      recomputed +
      " / " +
      parts +
      " 个部件，变化 " +
      changed +
      " / " +
      chunks +
      " 块，重建网格 " +
      meshed +
      " 块"
  } else byId("stats").title = ""
  const hint = byId("drawing-hint")
  hint.hidden = !stage.sketch
  hint.textContent = stage.sketch
    ? "画" +
      stage.sketch.label +
      (stage.sketch.closed ? "轮廓" : "中心线") +
      " · 点击加点 · 双击或 Enter 完成 · 退格删点 · Esc 取消"
    : ""
  byId("hint").textContent = stage.parcel
    ? "左键框选地块　·　Esc 取消"
    : isBrush(tool)
      ? "点击方块落笔　·　Esc 返回选择"
      : tool === "pointTool"
        ? "拖动圆点平移　·　滚轮调深度　·　Shift 微调　·　Alt 缩放"
        : "左键环绕　·　右键平移　·　滚轮缩放　·　Tab 切换视图"
}

export function isBrush(tool: Tool) {
  return tool === "brush" || tool === "erase" || tool === "pick"
}

export function renderTools({ stage, mode, tool, solo, trial, catalog }: Toolbar) {
  for (const el of byId("modes").querySelectorAll<HTMLButtonElement>("button")) {
    el.setAttribute("aria-pressed", String(el.dataset.action === mode))
  }
  const tools: [Tool, string][] = [
    ["select", "选择部件"],
    ["pointTool", "编辑控制点"],
    ["brush", "画笔"],
    ["erase", "擦除体素"],
    ["pick", "吸取材质"],
  ]
  const first = Object.entries(catalog).find(([, def]) => def.parcel)
  byId("tools").innerHTML =
    tools.map(([id, title]) => button(id, "", title, id, !stage.parcel && !stage.sketch && tool === id)).join("") +
    '<span class="divider"></span>' +
    (first
      ? button(
          "grid",
          "框地",
          "框选地块生成" + first[1].name + "，场景 ＋ 可选择其他建筑",
          "draw:" + first[0],
          !!stage.parcel,
        )
      : "") +
    button("focus", "", "聚焦所选 · F", "focus") +
    button("expand", "", "最大化或还原当前视口", "maximize")
  const context = byId("context")
  context.innerHTML =
    (trial ? '<strong title="单独试验中的修改不保存">试验</strong>' : "") +
    (stage.sketch
      ? button("check", "<span>完成</span>", "完成绘制 · Enter", "finish-sketch", true) +
        button("x", "", "取消绘制 · Esc", "select")
      : tool !== "select" || stage.parcel
        ? button(stage.parcel ? "grid" : tool, icon(symbols.x, 12), "结束当前工具 · Esc", "select", true)
        : "") +
    (solo
      ? button(
          "scan",
          "<span>只显示</span>" + icon(symbols.x, 12),
          "恢复全景与相机 · Esc",
          "leave-solo",
          true,
        )
      : "")
  context.hidden = !context.childElementCount
}

export function bindCreationMenu(getCatalog: () => Catalog | undefined) {
  const shapes = Object.entries(kinds)
    .filter(([k]) => k !== "group")
    .map(([k, v]) => button(k as SymbolName, v, v, "insert:" + k))
    .join("")
  byId("add").onclick = () => {
    const catalog = getCatalog()
    if (!catalog) return
    const menu = byId("creation")
    const entries = Object.entries(catalog).filter(([, child], i, all) =>
      all.findIndex(([, other]) => child === other) === i,
    )
    const rectangles = entries.filter(([, child]) => child.parcel)
    menu.innerHTML =
      button("stack", "共享素材…", "浏览并放置库中的建筑与构件", "library") +
      (rectangles.length
        ? "<h4>框选地块</h4>" +
          rectangles
            .map(([key, child]) =>
              button("grid", esc(child.name), "拖动矩形生成" + child.name, "draw:" + key),
            )
            .join("")
        : "") +
      (entries.length
        ? "<h4>放置建筑</h4>" +
          entries
            .map(([key, child]) => button("spark", esc(child.name), "按默认参数放到视口中心", "place:" + key))
            .join("") +
          "<h4>基础几何</h4>"
        : "") +
      shapes
    menu.showPopover()
    placeMenus()
  }
}
