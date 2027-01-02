import { FILTER_FORMAT, readFilter, type ColorFilter } from "neomega-r2-color/document"

export { FILTER_PRESETS, readFilter, type ColorFilter } from "neomega-r2-color/document"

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

/** 作品只需声明要调整的参数，其余采用中性值。已有完整文档时直接用 readFilter。 */
export function defineFilter(name: string, options: FilterOptions = {}): ColorFilter {
  return readFilter({ ...options, format: FILTER_FORMAT, version: 1, name })
}
