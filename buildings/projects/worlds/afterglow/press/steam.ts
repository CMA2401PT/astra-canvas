import type { Fill, Point } from "astra-canvas"
import { Joinery, grain, seq, wave } from "@/shared/lib/joinery.ts"

// 每一股蒸汽从炉口上升，越高越顺风展开。风把核心掀成浪头，再从梢部分出细缕。
function plume(length: number, height: number, seed: number): Fill {
  const point = (u: number): Point => [
    length * u ** 1.83 + 2.36 * Math.sin(u * 13 + seed) * Math.sin(Math.PI * u),
    height * (u + .56 * (u - u * u)) + 1.51 * Math.sin(u * 18 + seed) * u,
    (2.5 * Math.sin(9 * u + seed) + 2.4) * u,
  ]
  const centers = seq(44, u => ({
    at: point(u),
    radius: (1.41 + 2.13 * Math.sin(Math.PI * u) + Math.sin(u * 16 + seed) * u) * (1 - .7 * u ** 5),
  }))
  // 加一缕从主烟中分岔的弯丝，细的一端渐渐消散。
  for (const t of seq(14, u => u)) {
    const [x, y, z] = point(.55 + .38 * t)
    centers.push({ at: [x + t * 1.53, y - 5.65 * Math.sin(t * 2.63), z + 1.77 * t], radius: 1.8 - 1.43 * t })
  }
  return {
    name: "炉口东去的白汽", preview: "mist",
    apply({ local: [x, y, z] }) {
      let d = 7, axis = 7
      for (const { at: [a, b, c], radius } of centers) {
        const dx = a - x, dy = b - y, dz = c - z
        if (Math.abs(dx) > 7 || Math.abs(dy) > 7) continue
        const l = Math.sqrt(dx * dx + dy * dy + dz * dz)
        axis = Math.min(axis, l)
        d = Math.min(d, l - radius)
      }
      if (d > 1.32 || y < 0) return
      d += (wave(x / 3 + z / 5, y / 3 - z / 5, seed) - .5) * 3.15
        + (wave(x / 2 - y / 7, z / 3, seed + 42) - .5) * 1.1
      if (d > .43 && axis > 1.25) return
      if (d < -1.71 || d < -.62 && y > .58 * x + height / 4) return "mist"
      if (d > -.39 || y > height - 1.54) return "veil"
      return "steam"
    },
  }
}

export const vapors = {
  kilnPlume: plume(24, 22, 15),
  tallPlume: plume(26, 21, 3),
  boilerPlume: plume(22, 19, 8),
  shortPlume: plume(11, 11, 21),
  brick: {
    name: "退火砖", preview: "rose",
    apply({ local: [x, y, z] }) {
      const course = Math.floor(y / 2)
      const block = Math.floor(Math.atan2(z, x) * 1.7 + course / 2)
      const hue = grain(course, block, 29)
      if (hue > .79) return "persimmon"
      return hue > .2 ? "rose" : "wine"
    },
  } satisfies Fill,
}

function stack(g: Joinery, height: number, width: number, steam: keyof typeof vapors): void {
  const top = height - 12
  g.cylinder("kiln", "brick", [0, 12 + top * .5, 0], width + 1.64, top, width)
  g.cylinder("foot", "iron", [0, 16.5, 0], width + 1.91, 9.1)
  g.cylinder("lip", "copper", [0, 21.5, 0], width + 2.21, 2.73)
  for (const [i, y] of [27, height - 21, height - 12, height - 5.6].entries()) {
    const r = width + 1.64 * (height - y) / top
    g.cylinder("clamp-" + i, "bronze", [0, y, 0], r + .57, 1.76)
    g.cylinder("brass-" + i, i % 2 ? "gold" : "copper", [0, y + .74, 0], r + .68, 1.04)
  }
  g.cylinder("collar", "wine", [0, height - 2.2, 0], width + .1, 3.34, width + 1.01)
  g.cylinder("rim", "copper", [0, height - 1, 0], width + 1.17, 1.48)
  g.cylinder("throat", "iron", [0, height - .13, 0], width + .7, 1.32)
  g.cylinder("hole", "ebony", [0, height + .17, 0], width - .26, 1.61)
  const puff = g.group("wind", { translate: [0, height, 0] })
  puff.box("smoke", steam, [12, 12, 2], [37, 24, 15])
}

export function chimneys(g: Joinery): void {
  stack(g.group("kiln", { translate: [-43.5, 0, 127.5] }), 67, 2.43, "kilnPlume")
  stack(g.group("tall", { translate: [-14.5, 0, 126.5] }), 78, 2.91, "tallPlume")
  stack(g.group("boiler", { translate: [47.5, 0, 126.5] }), 66, 2.72, "boilerPlume")
  stack(g.group("short", { translate: [68.5, 0, 134.5] }), 55, 1.99, "shortPlume")
}
