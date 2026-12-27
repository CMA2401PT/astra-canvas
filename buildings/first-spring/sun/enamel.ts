import { range } from "../works.ts"
import type { Palette } from "astra-canvas"

export const cells: Palette = {
  ...range(
    "silk",
    "steel",
    "carbon",
    "dark",
    "blueSteel",
    "amber",
    "chalk",
    "gilt",
    "cyan",
    "teal",
    "stripe",
    "noon",
    "brass",
  ),
  cobalt: { name: "钴蓝晶片", color: "#1e428f", pattern: "glass", texture: 0.12 },
  sea: { name: "蓝晶片", color: "#275db0", pattern: "glass", texture: 0.16 },
  ink: { name: "蓝紫晶片", color: "#292c73", pattern: "glass", texture: 0.16 },
  trace: { name: "银色栅线", color: "#7fb5d3", pattern: "metal", texture: 0.12 },
  flash: { name: "高光", color: "#aceaff", pattern: "glass", texture: 0.16, glow: 0.17 },
}
