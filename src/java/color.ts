import type { JavaBlock } from "./models.ts"

export function srgbToLinear(v: number): number {
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
}

export function linearToSrgb(v: number): number {
  return v < 0.0031308 ? v * 12.92 : 1.055 * Math.min(1, v) ** (1 / 2.4) - 0.055
}

/** 0..255 sRGB 像素值到线性光强的查找表。 */
export const SRGB_TO_LINEAR_LUT = Float32Array.from({ length: 256 }, (_, i) => srgbToLinear(i / 255))

export function shortBlockId(id: string): string {
  return id.replace(/^minecraft:/, "")
}

/** 收集方块所有可见状态中出现过的属性及可选值集合。 */
export function blockPropertyValues(block: Pick<JavaBlock, "states">): Record<string, string[]> {
  const values: Record<string, Set<string>> = {}
  for (const state of Object.keys(block.states))
    for (const pair of state.split(",")) {
      const [key, value] = pair.split("=")
      if (key && value) (values[key] ??= new Set()).add(value)
    }
  return Object.fromEntries(Object.entries(values).map(([k, v]) => [k, [...v].sort()]))
}
