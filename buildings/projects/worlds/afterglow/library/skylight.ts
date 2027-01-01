import type { Point } from "astra-canvas"
import { Joinery, seq, tau } from "@/shared/lib/joinery.ts"
import { sun as dawn, reader as seat } from "../stations.ts"

// 本馆内的点都相对于书墙圆心。云上的日心由全图给定。
export const libraryOrigin: Point = [455.5, 0, -38.5]
export const reader: Point = [seat[0] - libraryOrigin[0], seat[1], seat[2] - libraryOrigin[2]]
export const companion: Point = [reader[0] - 1.08, reader[1], reader[2]]
export const sunlight: Point = [dawn[0] - libraryOrigin[0], dawn[1], dawn[2] - libraryOrigin[2]]

const dx = (sunlight[0] - reader[0]) / (sunlight[1] - reader[1])
const dz = (sunlight[2] - reader[2]) / (sunlight[1] - reader[1])
const { sin, cos, hypot, sqrt } = Math

/** 从两枚地钉向天上看。挨着站时，近处的金球会移动，远处的日光几乎不动。 */
export function markers(g: Joinery): void {
  const m = g.group("markers", { translate: [reader[0], 31.5, reader[2]] }, "双星")
  m.cylinder("rim", "brass", [0, 0, 0], 4.3, 1)
  m.cylinder("inset", "night", [0, 0, 0], 3.6, 1)
  for (let j = 0; j < 8; j++) {
    const a = tau * j / 8
    m.box("tick-" + j, "gold", [Math.round(3 * sin(a)), 0, Math.round(3 * cos(a))], [1, 1, 1])
  }
  m.box("gold", "honey", [0, 0, 0], [1, 1, 1])
  m.box("blue", "star", [-1, 0, 0], [1, 1, 1])
}

/** 把天窗的圆形金边沿视线投向椭球。人在地面抬头时，斜瓦上的长椭圆正好是圆的。 */
export function skylight(
  cap: Joinery, center: Point, radius: number, rise: number,
): void {
  const [x0, y0, z0] = center
  const x = reader[0] - x0 + (y0 - reader[1]) * dx
  const z = reader[2] - z0 + (y0 - reader[1]) * dz
  // 横向和纵向两根轴均垂直于实测光路，距中心相同的点在眼前等大。
  const k = hypot(1, dx), l = hypot(1, dx, dz)
  const target = (angle: number, r: number, depth: number): Point => {
    const a = r * cos(angle) / k, b = r * sin(angle) / (k * l)
    const u = x + a - b * dz * dx, v = z + b * k * k
    const h = -a * dx - b * dz
    const scale = ((radius - depth) / (rise - depth)) ** 2
    const A = dx * dx + dz * dz + scale
    const B = dx * u + dz * v + scale * h
    const C = u * u + v * v + scale * h * h - (radius - depth) ** 2
    const t = (sqrt(B * B - A * C) - B) / A
    return [u + dx * t, t + h, v + dz * t]
  }
  const g = cap.group("oculus", undefined, "通向日面的天窗")
  for (const [i, [r, inset, paint, width]] of ([
    [4, 0.6, "brass", 1.22],
    [4, 1.9, "gold", 0.86],
    [6.3, 1.4, "bronze", 1.13],
    [7.2, 1.7, "brass", 0.82],
    [4.4, -1.7, "brass", 1.42],
    [5.1, -2.5, "gold", 0.91],
  ] as const).entries()) {
    g.line("inlay-" + i, paint, seq(64, t => target(t * tau, r, inset)), width)
  }
  for (let j = 0; j < 12; j++) {
    const angle = tau * j / 12
    const tip = j % 3 === 0 ? 11 : 9
    g.line("hour-" + j, "gold", [target(angle, 5.6, 1.65), target(angle, tip, 1.65)], 0.76)
    if (j % 3 === 0) g.oval("pearl-" + j, "star", target(angle, tip, 1.7), [1.35, 1.35, 1.35])
  }
  // 在所有瓦片和压条就位后一次开孔，免得铜条穿过孔心。
  g.line("pupil", "air", [target(0, 0, 6), target(0, 0, -6)], 2.65)
}
