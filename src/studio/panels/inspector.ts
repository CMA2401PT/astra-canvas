import { pixel, strength } from "../viewport/patterns.ts"
import type { Camera, Material, Part, Point, Project, Shape, Transform } from "../../scene/types.ts"
import { type Entry, type Mark } from "../../scene/document.ts"
import { icon, symbols, escapeText as esc, type SymbolName } from "../symbols.ts"
import { round } from "../viewport/camera.ts"
import type { TerrainShape } from "../../geometry/terrain.ts"
import { junction } from "../../scene/roads.ts"

export const kinds = {
  group: "组",
  box: "长方体",
  cylinder: "圆柱 / 圆台",
  ring: "圆环",
  ellipsoid: "椭球",
  line: "折线",
  face: "面",
  point: "点",
  road: "道路",
  junction: "十字路口",
  terrain: "实体地形",
}

export const features = { plain: "平原", mountain: "山体", ridge: "山脊", river: "河流", lake: "湖泊" }
export const featureLabels: Record<TerrainShape["features"][number]["kind"], string> = { ...features, heightfield: "高度场" }

export function insertPart(kind: Exclude<keyof typeof kinds, "road" | "terrain">, camera: Camera): Part {
  const center: Point = [0, 0, 0]
  const id = kind + "-" + crypto.randomUUID().slice(0, 8)
  if (kind === "junction")
    return junction(id, [Math.round(camera.target[0]), 1, Math.round(camera.target[2])], { name: kinds[kind] })
  const shapes: Record<Exclude<Shape["kind"], "road" | "terrain" | "junction">, Shape> = {
    point: { kind: "point", center },
    box: { kind: "box", center, size: [8, 8, 8] },
    cylinder: { kind: "cylinder", center, radius: 6, height: 4 },
    ring: { kind: "ring", center, radius: 7, tube: 1 },
    ellipsoid: { kind: "ellipsoid", center, radii: [5, 5, 5] },
    line: {
      kind: "line",
      points: [
        [-6, -3, 0],
        [0, 5, 0],
        [6, -3, 0],
      ],
      radius: 0.75,
    },
    face: {
      kind: "face",
      points: [
        [-6, 0, -6],
        [-6, 0, 6],
        [6, 0, 6],
        [6, 0, -6],
      ],
    },
  }
  return {
    id,
    name: kinds[kind],
    transform: { translate: camera.target },
    fill: "porcelain",
    ...(kind === "group" ? { kind, children: [] } : shapes[kind]),
  }
}

export function button(
  name: SymbolName,
  label: string,
  title: string,
  action: string,
  opts: boolean | { active?: boolean; className?: string } = false,
) {
  const active = typeof opts === "boolean" ? opts : Boolean(opts.active)
  const classes = [typeof opts === "object" ? opts.className : "", active ? "on" : ""].filter(Boolean).join(" ")
  return (
    '<button data-action="' +
    esc(action) +
    '" title="' +
    esc(title) +
    '" class="' +
    esc(classes) +
    '">' +
    icon(symbols[name]) +
    label +
    "</button>"
  )
}

export type Tool = "select" | "pointTool" | "brush" | "erase" | "pick"

interface Controls {
  action(name: string): void
  change(prop: string, value: unknown): void
}

function bind(root: HTMLElement, events: Controls) {
  const filter = root.querySelector<HTMLInputElement>(".material-search")
  if (filter) {
    filter.oninput = () => {
      const term = filter.value.trim().toLowerCase()
      root
        .querySelectorAll<HTMLButtonElement>(".palette button")
        .forEach((el) => (el.hidden = !el.title.toLowerCase().includes(term)))
    }
  }
  root
    .querySelectorAll<HTMLButtonElement>("[data-action]")
    .forEach((el) => (el.onclick = () => events.action(el.dataset.action!)))
  root.querySelectorAll<HTMLInputElement | HTMLSelectElement>("[data-key]").forEach((el) => {
    el.onchange = () => {
      if (!el.checkValidity() || el.value === "") {
        el.reportValidity()
        return
      }
      const group = el.closest(".vector")
      const value = group
        ? [...group.querySelectorAll("input")].map((x) => Number(x.value))
        : el.type === "number"
          ? Number(el.value)
          : el.value
      events.change(el.dataset.key!, value)
    }
    el.onkeydown = (e) => {
      if (e.key === "Enter") el.blur()
    }
  })
}

function row(label: string, content: string, css = "") {
  return (
    '<div class="attr ' + css + '"><span title="' + esc(label) + '">' + esc(label) + "</span>" + content + "</div>"
  )
}

function num(key: string, value: number, min?: number, max?: number) {
  return (
    '<input required type="number" step="any" data-key="' +
    esc(key) +
    '" value="' +
    round(value) +
    '"' +
    (min == null ? "" : ' min="' + min + '"') +
    (max == null ? "" : ' max="' + max + '"') +
    ">"
  )
}

function vector(label: string, key: string, p: Point, selected = false, min?: number) {
  return row(
    label,
    p.map((n, i) => "<label><b>" + "XYZ"[i] + "</b>" + num(key, n, min) + "</label>").join(""),
    "vector" + (selected ? " chosen" : ""),
  )
}

function select(key: string, options: Record<string, string>, value: string, css = "") {
  return (
    '<select class="' +
    css +
    '" data-key="' +
    key +
    '">' +
    Object.entries(options)
      .map(
        ([k, v]) =>
          '<option value="' + esc(k) + '" ' + (k === value ? "selected" : "") + ">" + esc(v) + "</option>",
      )
      .join("") +
    "</select>"
  )
}

function heading(name: SymbolName, title: string, extra = "") {
  return (
    '<div class="subhead">' + icon(symbols[name], 15) + title + '<span class="spacer"></span>' + extra + "</div>"
  )
}

function block(content: string) {
  return '<div class="block">' + content + "</div>"
}

function note(content: string) {
  return '<p class="fine">' + content + "</p>"
}

export function cameraPanel(root: HTMLElement, events: Controls, c: Camera, removable: boolean) {
  root.innerHTML =
    block(
      heading("camera", "相机", removable ? button("trash", "", "移除相机", "remove-camera") : "") +
        '<input class="field" required data-key="name" value="' +
        esc(c.name) +
        '">' +
        vector("位置", "eye", c.eye) +
        vector("目标", "target", c.target) +
        row(
          "投影",
          select("projection", { ortho: "正交", perspective: "透视" }, c.ortho ? "ortho" : "perspective"),
        ) +
        (c.ortho ? row("视高", num("ortho", c.ortho, 0.001)) : row("视角 °", num("fov", c.fov, 1, 179))),
    ) +
    block(
      heading("grid", "画框", "<small>占视区百分比</small>") +
        c.rect
          .map((v, i) => row(["左侧", "顶部", "宽度", "高度"][i], num("rect." + i, 100 * v, i < 2 ? 0 : 1, 100)))
          .join("") +
        note("拖动视口左上角的名称移动相机画框，拖动右下角调整尺寸。") +
        button("grid", "平铺所有相机", "重新排列视口", "layout", { className: "linebutton" }),
    )
  bind(root, events)
}

function vertexButtons(removable: boolean) {
  return (
    '<div class="inline">' +
    button("plus", "加点", "在所选点后插入", "add-point") +
    (removable ? button("minus", "删点", "删除所选点", "remove-point") : "") +
    "</div>"
  )
}

function terrainPanel(p: TerrainShape, index: number, selected: number) {
  const f = p.features[index]
  const list = p.features.map((v, i) => [i, i + 1 + " · " + featureLabels[v.kind]])
  const water = "depth" in f
  const removable = water || p.features.some((v, i) => i !== index && !("depth" in v))
  return block(
    heading("terrain", "地形轮廓") +
      row("底面 Y", num("base", p.base)) +
      '<div class="inline">' +
      Object.entries(features)
        .map(([kind, name]) => button("plus", name, "绘制" + name, "sketch:" + kind))
        .join("") +
      "</div>" +
      row(
        "当前轮廓",
        select("feature", Object.fromEntries(list), String(index)) +
          (removable ? button("trash", "", "删除当前轮廓", "remove-feature") : ""),
      ) +
      row(water ? "水面 Y" : f.kind === "mountain" ? "山脚 Y" : "地面 Y", num("feature.y", f.y)) +
      ("height" in f ? row("山高", num("feature.height", f.height, 0.01)) : "") +
      (water ? row("水深", num("feature.depth", f.depth, 0.01)) : "") +
      (f.kind === "river" || f.kind === "ridge"
        ? row(f.kind === "river" ? "河宽" : "脊宽", num("feature.width", f.width, 0.01)) +
          row("路径", select("feature.smooth", { no: "折线", yes: "平滑曲线" }, f.smooth ? "yes" : "no"))
        : "") +
      note("拖动圆点调整轮廓。画河湖时会自动挖出河床和湖底。") +
      f.points
        .map((v, i) =>
          row(
            "点 " + (i + 1),
            v.map((n, j) => "<label><b>" + "XZ"[j] + "</b>" + num("outline." + i, n) + "</label>").join(""),
            "vector" + (selected === i ? " chosen" : ""),
          ),
        )
        .join("") +
      vertexButtons(f.points.length > (f.kind === "river" || f.kind === "ridge" ? 2 : 3)),
  )
}

function geometry(p: Part, selected: number, feature: number) {
  let html = ""
  if (p.kind === "terrain") return terrainPanel(p, feature, selected)
  if (p.kind === "road" || p.kind === "junction") {
    html = row("路宽", num("width", p.width, 0.01)) + row("厚度", num("thickness", p.thickness, 0.01))
    if (p.kind === "junction")
      return block(
        heading("junction", "十字路口") +
          html +
          vector("中心", "center", p.center) +
          note("从四边的橙色吸附点拖出道路。拖动中心点移动整个路口。"),
      )
    html +=
      row("路径", select("smooth", { yes: "平滑曲线", no: "折线" }, p.smooth === false ? "no" : "yes")) +
      note("拖动中心线控制点转弯，滚轮调高度。端点靠近橙点时自动连接，拖开即可断开。")
    for (const [i, v] of p.points.entries()) {
      const link = i === 0 ? p.start : i === p.points.length - 1 ? p.end : null
      html += link
        ? row(
            i ? "终点" : "起点",
            esc(link.junction + " · " + link.side) +
              button("x", "", "断开连接", i ? "detach-end" : "detach-start"),
          )
        : vector("点 " + (i + 1), "points." + i, v, selected === i)
    }
    return block(heading("road", "道路中心线") + html + vertexButtons(p.points.length > 2))
  }
  if (p.kind === "group") {
    html = note(p.children.length + " 个直接子部件 · 未单独指定填充的子部件会继承本组设置。")
  } else if ("points" in p) {
    if (p.kind === "face" && p.points.length > 96)
      return block(
        heading("box", p.solid ? "闭合实体" : "三角网面") +
          note(p.points.length + " 个顶点 · 拖动中心锚点移动，形状由上级建筑参数控制。"),
      )
    html = p.points.map((v, i) => vector("点 " + (i + 1), "points." + i, v, selected === i)).join("")
    if (p.kind === "line" || !p.triangles) html += vertexButtons(p.points.length > (p.kind === "line" ? 2 : 3))
    if (p.kind === "line")
      html += row("路径", select("smooth", { no: "折线", yes: "平滑曲线" }, p.smooth ? "yes" : "no"))
    html +=
      p.kind === "line"
        ? row("半径", num("radius", p.radius ?? 0, 0))
        : p.solid
          ? note("闭合实体 · 填充内部体积")
          : row("厚度", num("thickness", p.thickness ?? 0, 0))
  } else {
    html += vector("中心", "center", p.center)
    if (p.kind === "box") html += vector("尺寸", "size", p.size, false, 0.0001)
    if (p.kind === "ellipsoid") html += vector("半径", "radii", p.radii, false, 0.0001)
    if ("radius" in p || p.kind === "point")
      html += row(
        p.kind === "cylinder" ? "底半径" : "半径",
        num("radius", p.radius ?? 0, p.kind === "point" ? 0 : 0.0001),
      )
    if (p.kind === "cylinder")
      html +=
        row("顶半径", num("topRadius", p.topRadius ?? p.radius, 0)) + row("高度", num("height", p.height, 0.0001))
    if (p.kind === "ring") html += row("管半径", num("tube", p.tube, 0.0001))
  }
  return block(heading("box", "几何形状") + html)
}

function transform(t: Transform = {}) {
  const s = t.scale ?? 1
  return block(
    heading("move", "局部变换") +
      vector("移动", "translate", t.translate ?? [0, 0, 0]) +
      vector("旋转 °", "rotate", typeof t.rotate === "number" ? [0, t.rotate, 0] : (t.rotate ?? [0, 0, 0])) +
      vector("缩放", "scale", typeof s === "number" ? [s, s, s] : s),
  )
}

const thumbnails = new Map<string, string>()
function swatch(m: Material) {
  const amount = Math.round(strength(m) * 7) / 7
  if (!amount) return ""
  const pattern = m.pattern ?? "grain"
  const key = pattern + amount
  if (!thumbnails.has(key)) {
    const canvas = document.createElement("canvas")
    canvas.width = canvas.height = 16
    const ctx = canvas.getContext("2d")!
    for (let i = 0; i < 16; i++)
      for (let j = 0; j < 16; j++) {
        const v = pixel(pattern, i, j, amount)
        ctx.fillStyle = "rgb(" + v + "," + v + "," + v + ")"
        ctx.fillRect(i, 15 - j, 1, 1)
      }
    thumbnails.set(key, ";background-image:url(" + canvas.toDataURL() + ")")
  }
  return thumbnails.get(key)!
}

function library(project: Project, selected: string, brush = false) {
  const style = project.palette[selected]
  const list = Object.entries(project.palette)
    .map(
      ([key, m]) =>
        '<button style="--tone:' +
        esc(m.color) +
        swatch(m) +
        '" data-action="material:' +
        esc(key) +
        '" class="' +
        (key === selected ? "selected" : "") +
        '" title="' +
        esc(m.name + " · " + key + "  " + m.color + "  " + (m.shape ?? "cube") + "  " + (m.pattern ?? "")) +
        '"></button>',
    )
    .join("")
  return block(
    heading("swatch", brush ? "笔刷材质" : "素材库", style ? "<small>" + esc(style.name) + "</small>" : "") +
      '<input type="search" class="field material-search" placeholder="筛选材质、纹样或颜色" aria-label="筛选材质">' +
      '<div class="palette">' +
      list +
      "</div>" +
      (style
        ? note(
            esc(style.color) +
              "　纹理 " +
              Math.round(strength(style) * 100) +
              "%　不透明度 " +
              Math.round((style.opacity ?? 1) * 100) +
              "%",
          )
        : ""),
  )
}

export interface PartPanelOptions {
  project: Project
  entry: Entry
  selectedPoint: number
  feature?: number
  buildingName?: string
  dimensions?: Point
  owner?: string
  sourcePath?: string
  allowTrial?: boolean
}

export function partPanel(root: HTMLElement, events: Controls, opts: PartPanelOptions) {
  const { entry, selectedPoint, buildingName, dimensions, owner, sourcePath, allowTrial = false } = opts
  const { part: p, fill } = entry
  // 当前建筑的私有素材优先排在共享素材之前。
  const local = (key: string) => Boolean(owner && key.startsWith(owner + "::"))
  function visible<M>(all: Record<string, M>) {
    return Object.fromEntries(
      Object.entries(all)
        .filter(([k]) => !k.includes("::") || local(k) || k === fill)
        .sort(([a], [b]) => Number(local(b)) - Number(local(a))),
    ) as Record<string, M>
  }
  const fn = fill ? opts.project.fills[fill] : undefined
  const project: Project = {
    ...opts.project,
    palette: visible(opts.project.palette),
    fills: visible(opts.project.fills),
  }
  const params = { ...fn?.params }
  function inherit(e: Entry) {
    if (e.parent) inherit(e.parent)
    for (const [k, v] of Object.entries(e.part.params ?? {})) if (k in params) params[k] = v
  }
  inherit(entry)
  if (p.kind === "road" && fill === "road") delete params.rails
  const draw = p.kind === "road" || p.kind === "junction" || p.kind === "terrain"
  const items: Record<string, string> = {}
  if (!fill) items["-"] = "未指定"
  for (const [k, f] of Object.entries(project.fills)) items[k] = (local(k) ? "本地 ƒ　" : "ƒ　") + f.name
  for (const [k, m] of Object.entries(project.palette)) items[k] = (local(k) ? "本地 ▪　" : "▪　") + m.name
  items.air = "擦除相交区域"
  let sampling = p.sampling
  for (let e = entry.parent; e && sampling == null; e = e.parent) sampling = e.part.sampling
  const key = fill ?? "-"
  const sourceLink = sourcePath
    ? '<button class="source-link" data-action="open-source:' +
      esc(sourcePath) +
      '" title="查看建筑源文件">' +
      icon(symbols.code, 14) +
      "<span>" +
      esc(sourcePath) +
      "</span></button>"
    : ""
  root.innerHTML =
    block(
      '<div class="item"><span class="kind">' +
        icon(symbols[p.kind], 18) +
        "</span>" +
        esc(p.name ?? p.id) +
        "<small>" +
        (buildingName ? "建筑" : kinds[p.kind]) +
        "</small></div>" +
        '<span class="ident">' +
        esc(p.id) +
        "</span>" +
        (dimensions
          ? '<span class="ident">' + dimensions.map((v) => +v.toFixed(2)).join(" × ") + " 格</span>"
          : "") +
        (entry.parent
          ? '<div class="inline">' +
            button("go", "上一级", entry.parent.part.name ?? entry.parent.part.id, "parent") +
            button("focus", "聚焦", "对准本部件", "focus") +
            "</div>"
          : "") +
        sourceLink,
    ) +
    (p.kind === "group" && buildingName
      ? block(
          heading("spark", "生成参数", "<small>" + esc(buildingName) + "</small>") +
            (allowTrial && entry.parent
              ? button("view", "单独试验", "用默认参数打开子树，试验不写回原稿", "inspect-branch", {
                  className: "linebutton trial",
                })
              : "") +
            row("种子", num("seed", p.seed ?? 1) + button("reset", "", "换一组种子", "reseed")) +
            Object.entries(p.controls ?? {})
              .map(([k, v]) => row(k, num("controls." + k, v)))
              .join(""),
        )
      : "") +
    (draw ? geometry(p, selectedPoint, opts.feature ?? 0) : "") +
    block(
      heading("code", "填充", "<small>" + (!p.fill && fill ? "继承 · " : "") + esc(fill ?? "") + "</small>") +
        select("fill", items, key, "wide") +
        Object.entries(params)
          .map(([k, v]) => row(k, num("params." + k, v)))
          .join("") +
        row(
          "采样",
          select(
            "sampling",
            { center: "格心", touch: "相交", fraction: "覆盖率阈值" },
            typeof sampling === "number" ? "fraction" : (sampling ?? "center"),
          ),
        ) +
        (typeof sampling === "number" ? row("占比", num("fraction", sampling, 0, 1)) : ""),
    ) +
    (draw ? "" : geometry(p, selectedPoint, 0)) +
    transform(p.transform) +
    library(project, key)
  bind(root, events)
}

export function brushPanel(
  root: HTMLElement,
  events: Controls,
  project: Project,
  tool: Tool,
  material: string,
  attached: boolean,
  extrude: boolean,
  marks: Mark[],
) {
  const n = marks.length
  const history = marks
    .slice(-100)
    .reverse()
    .map((m, i) => {
      const label = m.owner ?? m.at.join(",")
      const mat = m.material === "air" ? "擦除" : (project.palette[m.material]?.name ?? m.material)
      return (
        '<div class="row"><span class="label" title="' +
        esc(label) +
        '">' +
        esc(label) +
        "</span><small>" +
        esc(mat) +
        "</small>" +
        button("x", "", "移除此笔，显示原来的填充", "unmark:" + (n - i - 1)) +
        "</div>"
      )
    })
    .join("")
  root.innerHTML =
    block(
      heading(
        tool,
        tool === "erase" ? "擦除" : tool === "pick" ? "吸取材质" : "手修",
        "<small>" + n + " 笔</small>",
      ) +
        (tool === "brush"
          ? row("方式", select("extrude", { replace: "替换方块", add: "贴面放置" }, extrude ? "add" : "replace"))
          : "") +
        row(
          "锚点",
          select("attached", { part: "跟随所属部件", world: "固定世界坐标" }, attached ? "part" : "world"),
        ) +
        note(
          tool === "pick"
            ? "在画布中点选方块，吸取材质并切回画笔。"
            : "在体素上点击落笔。手修记录会在几何和填充更新后重放。",
        ),
    ) +
    (tool === "erase" ? "" : library(project, material, true)) +
    (n ? block(heading("stack", "最近手修") + history) : "")
  bind(root, events)
}
