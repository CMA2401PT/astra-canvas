import { FILTER_FORMAT, readFilter, type ColorFilter } from "neomega-r2-color/document"

export { FILTER_PRESETS, readFilter, type ColorFilter } from "neomega-r2-color/document"

/**
 * 作品调色滤镜契约（`neomega-r3-filter` v1，纯文档逻辑，零 GPU/DOM 依赖）。
 *
 * 参数范围与单位：
 * - `strength`: 0..1（0 时旁路）
 * - `toneMapping`: `"none" | "soft" | "aces"`
 * - `basic.exposure`: -4..4 EV；其余 `basic` 数值: -100..100
 * - `curves`: 2..16 个 `[x, y]` 控制点（0..1），`x` 须从 0 严格递增到 1
 * - `hsl.hue`: -180..180 度；`saturation` / `lightness`: -100..100
 * - `grading`: `{ color: "#RRGGBB", strength: 0..1 }`
 * - `effects`: `vignette` / `grain` 为 0..1
 *
 * 作用域与优先级：
 * - 修改层（`edits.json` 的 `filter`）优先于作品源码（`defineBuilding({ filter })`）。
 * - 工作台「滤镜」面板调整与「按住对比」仅在已采样 HDR 帧上实时重算调色，不重置采样历史且不自动落盘。
 * - 点击「保存滤镜到作品」才写入 `edits.json`；面板内「我的滤镜」与「本机参数组」仅保存在浏览器 `localStorage`。
 * - 非法字段、越界数值或非法控制点会由 `readFilter` / `defineFilter` 直接抛错。
 */
export interface FilterOptions {
  author?: string
  strength?: number
  toneMapping?: ColorFilter["toneMapping"]
  basic?: Partial<ColorFilter["basic"]>
  curves?: ColorFilter["curves"]
  hsl?: { [K in keyof ColorFilter["hsl"]]?: Partial<ColorFilter["hsl"][K]> }
  grading?: ColorFilter["grading"]
  effects?: Partial<ColorFilter["effects"]>
}

/** 作品只需声明要调整的参数，其余采用中性值。已有完整文档时直接用 `readFilter`。 */
export function defineFilter(name: string, options: FilterOptions = {}): ColorFilter {
  return readFilter({ ...options, format: FILTER_FORMAT, version: 1, name })
}
