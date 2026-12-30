import type { Point } from "astra-canvas"
import { Frame } from "../shape.ts"

export const treads = {
  northStep: { name: "石英梯 · 北", color: "#f5e8d6" },
  southStep: { name: "石英梯 · 南", color: "#f5e8d6" },
  eastStep: { name: "石英梯 · 东", color: "#f5e8d6" },
  westStep: { name: "石英梯 · 西", color: "#f5e8d6" },
}

// 每层沿光井绕行一周。四段各自分配四至六级，短平台补齐到七格。
// 两翼镜像时，本地阶梯朝向也要跟随翻转。各层出口统一朝书廊内侧。
export function stair(g: Frame, levels: number[], west: boolean) {
  const h = levels.at(-1)!
  g.box("shaft", "air", [-6, 0, -6], [6, h + 5, 6])
  g.box("base", "ivory", [-6, -1, -6], [6, -1, 6])
  g.box("candle", "lamp", [-1, 0, -1], [1, h + 2, 1])
  g.disc("wick", "gold", [0, h + 3, 0], 1.42, 2, 0.93)
  for (const s of [-1, 1]) {
    for (const d of [-1, 1]) {
      const key = s + "-" + d
      g.box("post-" + key, "brass", [s * 6, 0, d * 6], [s * 6, h + 1, d * 6])
      g.box("spine-" + key, "gold", [s * 2, 0, d * 2], [s * 2, h + 2, d * 2])
      g.box("bead-" + key, "lamp", [s * 6, h + 2, d * 6])
    }
    g.box("glass-x" + s, "glass", [s * 6, 0, -5], [s * 6, h + 1, 5])
    g.box("glass-z" + s, "glass", [-5, 0, s * 6], [5, h + 1, s * 6])
    g.box("shaft-x" + s, "clear", [s * 2, 0, -1], [s * 2, h + 1, 1])
    g.box("shaft-z" + s, "clear", [-1, 0, s * 2], [1, h + 1, s * 2])
  }

  const flights = [
    { dx: 0, dz: -1, x: -4, z: 4, key: "northStep" },
    { dx: 1, dz: 0, x: -4, z: -4, key: west ? "westStep" : "eastStep" },
    { dx: 0, dz: 1, x: 4, z: -4, key: "southStep" },
    { dx: -1, dz: 0, x: 4, z: 4, key: west ? "eastStep" : "westStep" },
  ]
  for (const [i, y] of levels.entries()) {
    const f = g.group("storey-" + i, "转梯 · " + (i + 1), [0, y, 0])
    f.box("landing", "ivory", [-7, -2, 3], [-4, -1, 5])
    f.box("cut", "air", [-8, 0, 3], [-6, 4, 5])
    f.box("exit", "rim", [-6, 5, 3], [-6, 5, 5])
    f.box("light", "lamp", [-6, 5, 4])
    if (i === levels.length - 1) {
      f.box("court", "ivory", [-5, -1, -5], [5, -1, 5])
      f.box("hatch", "air", [1, -1, 4], [4, -1, 5])
      f.box("lantern", "lamp", [-1, 0, -1], [1, 2, 1])
      f.box("band", "gold", [-2, 3, -2], [2, 3, 2])
      continue
    }
    const rise = levels[i + 1] - y
    for (const [k, { x, z, dx, dz, key }] of flights.entries()) {
      const foot = Math.round((k * rise) / 4)
      const top = Math.round(((k + 1) * rise) / 4)
      f.box("turn-" + k, "ivory", [x, foot - 2, z], [x * 1.25, foot - 1, z * 1.25])
      for (let j = 1; j <= 7; j++) {
        const climbing = j <= top - foot
        const a = Math.min(top, foot + j)
        const p = (w: number, h: number): Point => [x + dx * j + dz * w, h, z + dz * j - dx * w]
        const id = k + "-" + j
        f.box("underside-" + id, j % 2 ? "ivory" : "shell", p(0, a - 2), p(1, a - 2))
        f.box("tread-" + id, climbing ? key : "ivory", p(0, a - 1), p(1, a - 1))
        f.box("edge-" + id, j === 4 ? "lamp" : "rim", p(-1, a - 1))
        f.box("rail-" + id, "post", p(-1, a))
      }
    }
  }
}
