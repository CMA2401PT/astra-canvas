import type { Palette } from "astra-canvas"
import { abs, clamp, cos, matte, metal, PI, round } from "../atelier.ts"

export const pigment: Palette = {
  key: matte("焦墨", "#06090e"),
  graphite: matte("螺钿墨", "#11161c"),
  kohl: matte("鸦羽", "#1c2026"),
  ebon: matte("玄黑", "#262a32"),
  charcoal: matte("松烟", "#363941"),
  iron: matte("铁灰", "#454851"),
  ink: matte("石墨", "#52545d"),
  smoke: matte("雾色", "#67686f"),
  grey: matte("冷灰", "#7c7c81"),
  grain: matte("青灰", "#929194"),
  pewter: matte("暗银", "#a4a2a5"),
  ash: matte("鸽灰", "#b5b1b4"),
  plaster: matte("素纸阴面", "#cbc6c8"),
  linen: matte("亚麻", "#d7d3d4"),
  under: matte("绢面", "#e4dfe0"),
  milk: matte("月色", "#eee9eb"),
  cream: matte("温白", "#f7f4f4"),
  snow: matte("银白", "#fefeff", 0.03, 0.025),
  light: metal("白金高光", "#fffdfa", 0.72),
  bead: metal("水晶光晕", "#cdfcee", 0.55),
  rim: metal("白银包边", "#e5eaf0", 0.13),
  moon: metal("银弧", "#bfc6c9", 0.07),
  shale: metal("银弧背光", "#707784"),
  darkTin: metal("灰锡", "#414751"),
  pupil: matte("瞳孔", "#001a1c", 0.025),
  jade0: metal("孔雀翎", "#003633", 0.065),
  jade1: metal("墨玉", "#006457", 0.16),
  jade2: metal("深碧", "#008e70", 0.29),
  jade3: metal("青玉", "#00bb83", 0.42),
  jade4: metal("翠光", "#00eda1", 0.65),
  jade5: metal("极光", "#50ffcd", 0.95),
  laser: metal("导向光", "#2bffd4", 1),
}
const tones = [
  "key",
  "graphite",
  "kohl",
  "ebon",
  "charcoal",
  "iron",
  "ink",
  "smoke",
  "grey",
  "grain",
  "pewter",
  "ash",
  "plaster",
  "linen",
  "under",
  "milk",
  "cream",
  "snow",
]
export const tone = (k: number) => tones[round(clamp(k, 0, 17))]
// 成对的斜排线。亮部留出大片白，暗部保留冷灰的小格。
export function screen(u: number, v: number, amount: number, scale = 6) {
  const a = (2 * PI) / scale
  const n = cos(a * (u - v)) * 0.5 + cos(a * (v + u)) * 0.5
  return n > 1 - clamp(amount) * 2
}
export function reed(u: number, v: number, k: number, period: number) {
  return abs(u + v * k - period * round((u + v * k) / period))
}
