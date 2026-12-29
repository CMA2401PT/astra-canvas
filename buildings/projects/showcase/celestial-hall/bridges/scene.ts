import { defineBuilding, type Node, type Sample } from "astra-canvas"
import { finish, stone } from "../stone.ts"

// 沿局部 +Z 修桥，z=0 为第一格踏面。水券贯通整个桥宽，两头的坡道另计标高。
function arcade({ local, params: p }: Sample) {
  const x = Math.abs(Math.floor(local[0])), y = Math.floor(local[1]), z = Math.floor(local[2])
  const { night, half, length, level, rise, spans, radius, main } = p
  const { ashlar, bevel, tile, shade, lamp } = finish(night)
  const edge = half - x
  const deck = level + Math.min(rise, Math.max(0, Math.floor((z - length + rise * 2 + 2) / 2)))
  const h = y - deck
  const crossing = main && Math.abs(z - 60) <= 8
  if (h >= 0) {
    if (crossing || edge > 1) return
    const post = z % 11 < 2 || z >= length - 2
    if (post) {
      if (h > 5) return
      if (h === 5 || h === 2) return "gold"
      return h > 2 ? lamp : ashlar
    }
    if (edge === 0 && h < 3) return h === 2 ? "gold" : h === 0 ? tile : z % 3 ? undefined : ashlar
    return
  }
  if (h === -1) {
    if (crossing || (main && Math.abs(z - 60) <= 13)) {
      const r = Math.round(Math.hypot(z - 60, x))
      if (r === 10 || r === 7 || !r) return "gold"
      if (r < 10) {
        const spoke = Math.min(x, Math.abs(z - 60), Math.abs(x - Math.abs(z - 60)))
        return !spoke ? lamp : r < 7 ? tile : "lapis"
      }
      if (crossing && z === 60) return "gold"
    }
    if (x === 5 || edge === 2 || !x) return !x && z % 8 === 0 ? lamp : "gold"
    return edge === 0 ? tile : x < 5 ? shade : ashlar
  }
  // 半圆拱的起拱线就在水面，券腹和桥下的水都不覆写。交叉口避开三道拱顶。
  const pitch = length / spans
  const offset = main ? Math.min(Math.abs(z - 16), Math.abs(z - 44), Math.abs(z - 83))
    : Math.abs(z + 0.5 - (Math.floor(z / pitch) + 0.5) * pitch)
  const lip = Math.hypot(offset, Math.max(0, local[1])) - radius
  if (lip < 0) return
  if (h === -2) return edge < 2 ? "brass" : bevel
  if (lip < 2.5) {
    if (edge < 2) return lip < 1.1 ? "gold" : offset < 1.1 ? lamp : shade
    return edge === 2 ? tile : ashlar
  }
  if (edge > 1 && z > 1 && z < length - 2 && z % 9) return
  if (y <= 0) return "basalt"
  return y === 1 ? "brass" : z % 6 < 2 ? bevel : ashlar
}

// 北山东角退入湖湾。东廊由整跨扁券托住，两端分别落在山墙与孤峰的湖边岩脚上。
function viaduct({ local, params: { night } }: Sample) {
  const x = Math.floor(local[0]), y = Math.floor(local[1]), z = Math.abs(Math.floor(local[2]) + 68)
  const { ashlar, bevel, tile, shade, lamp } = finish(night)
  const u = Math.abs(x - 84)
  const edge = (u > 35 ? 11 : 7) - z
  if (edge < 0 || u > 54) return
  const lip = Math.hypot(u * 0.35, Math.max(0, local[1])) - 12.4
  if (lip < 0) return
  if (y === 15) return edge === 0 ? tile : edge === 1 ? "gold" : ashlar
  if (y === 14) return u % 8 === 0 ? lamp : "brass"
  if (lip < 2.1) return lip < 1 ? "gold" : shade
  if (edge > 1 && x % 8 && u < 53 && Math.abs(u - 35) > 1) return
  if (y < 2) return y === 1 ? "brass" : "basalt"
  return u % 9 < 2 ? bevel : ashlar
}

export default defineBuilding({
  name: "天河 · 三券与星灯桥",
  environment: "ink",
  params: { night: 0 },
  palette: stone,
  fills: {
    arcade: { name: "通水石券与望柱灯", preview: "pearl", apply: arcade },
    viaduct: { name: "东廊跨水长券", preview: "pearl", apply: viaduct },
  },
  build({ params: { night } }) {
    function bridge(
      id: string, x: number, z: number, rotate: number, length: number, half: number,
      level: number, rise: number, spans: number, radius: number,
    ): Node {
      const height = level + rise + 13
      return {
        id, kind: "box", size: [2 * half + 1, height, length], center: [0.5, height / 2 - 7, length / 2],
        fill: "arcade", params: { night, half, length, level, rise, spans, radius, main: +(id === "meridian") },
        transform: { rotate, translate: [x + +(rotate < 0), 0, z + +(rotate > 0)] },
      }
    }
    return [
      bridge("meridian", 0, -26, 0, 102, 13, 8, 0, 3, 6.45),
      bridge("hall", -14, 34, -90, 40, 8, 8, 4, 2, 6.45),
      bridge("isle", 14, 34, 90, 66, 8, 8, 2, 3, 6.45),
      bridge("telescope", 146, 65, 0, 47, 7, 10, 0, 2, 8.4),
      bridge("forum-link", -89, 166, -90, 9, 6, 8, 2, 1, 3.35),
      bridge("scope-link", 89, 166, 90, 17, 6, 8, 2, 1, 6.4),
      { id: "bay", kind: "box", center: [84.5, 4.5, -67.5], size: [109, 23, 23], fill: "viaduct", params: { night } },
    ]
  },
})
