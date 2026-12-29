import { defineBuilding, type Node, type Point } from "astra-canvas"
import head from "../../../parts/special/wyrm-mouth/scene.ts"
import { path, scales, girth, carving, clamp, horn, taper } from "../../../parts/special/wyrm-mouth/carving.ts"

// DRAGAL149 在空中拢出两圈，近圈粗，远圈逐渐收成尾丝。控制点从后颈到尾穗，均相对于嘴朝 +Z 的龙头。
// 手改这条脊线就能改飞行姿态。按路程重采样后，棘与鳞不随控制点疏密变化。
const flight: Point[] = [
  [0, 0, 0],
  [0, 0, -2],
  [2, 1, -5],
  [6, 2.5, -7],
  [9, 2, -6],
  [10, 0, -3],
  [9, -2, 0],
  [6, -3, 0.5],
  [4, -3, -1],
  [4, -2, -4],
  [5.5, 0, -8],
  [4, 1, -11],
  [0, 2, -12],
  [-5, 2.5, -10],
  [-8, 1, -6],
  [-8, -2, -2],
  [-6, -4, 1],
  [-3, -5, 2],
  [0, -5, 2],
]
const defaults = { radius: 11, stretch: 106, lift: 100, flip: 0, tone: 1, ring: 1 }
export function flightPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const r = clamp(p.radius, 7, 16),
    sign = p.flip ? -1 : 1,
    tone = clamp(p.tone, 0, 2)
  const stretch = (r * clamp(p.stretch, 85, 150)) / 100,
    lift = (r * clamp(p.lift, 70, 148)) / 100,
    step = r * 0.38
  const line = path(
    flight.map(([x, y, z]) => [0.5 + x * stretch * sign, 0.5 + y * lift, 0.5 + z * r]),
    step,
  )
  return { line, r, sign, tone, step, ring: +!!p.ring }
}
export default defineBuilding({
  namespace: "shared-wyrm-orbit",
  name: "回澜 · 双环游龙",
  environment: "ink",
  params: defaults,
  palette: carving,
  fills: { scales: { name: "腹甲与流鳞", preview: "teal", apply: scales }, taper },
  build({ params, place }) {
    const { line, sign, tone, r, step, ring } = flightPlan(params)
    const nodes: Node[] = [
      { id: "body", kind: "line", points: line, radius: r, fill: "scales", params: { r, tone, step } },
    ]
    for (let i = 4; i < line.length * 0.82; i += 2) {
      const [x, y, z] = line[i],
        k = girth(r, i / (line.length - 1)),
        next = line[i + 2]
      const a = x - 0.5,
        b = y - 0.5,
        c = z - 0.5
      nodes.push(
        horn(
          "fin-" + i,
          [
            [a, b + k * 0.58, c],
            [a, b + k * 1.16, c],
            [next[0] - 0.5, b + k * 1.5, next[2] - 0.5],
          ],
          k * 0.34,
          tone,
          1,
        ),
      )
    }
    // 错开的两对足，腕部绕向腹侧，三趾张开。
    for (const [n, t] of [0.103, 0.442].entries()) {
      for (const side of [-1, 1]) {
        const index = Math.round((t + side * 0.03) * line.length),
          [x, y, z] = line[index],
          next = line[index + 1]
        const a = Math.atan2(next[2] - z, next[0] - x)
        const offset = (u: number, h: number, w: number): Point => [
          x + (w * Math.cos(a) - u * side * Math.sin(a)) * r,
          y + h * r,
          z + (w * Math.sin(a) + u * side * Math.cos(a)) * r,
        ]
        const palm = offset(1.18, -1.5, -0.65)
        const id = "paw-" + n + "-" + side
        nodes.push(horn(id, [offset(0.43, -0.3, 0), offset(1.3, -0.67, 0.5), palm], 0.42 * r, tone, 3))
        for (const j of [-1, 0, 1])
          nodes.push(
            horn(
              id + "-claw-" + j,
              [palm, offset(1.18 + j * 0.35, -1.62, -1), offset(1.18 + j * 0.45, -2, -1.27)],
              r * 0.16,
              tone,
            ),
          )
      }
    }
    const [x, y, z] = line.at(-1)!
    for (let j = -3; j <= 3; j++) {
      nodes.push(
        horn(
          "tail-" + j,
          [
            [x, y, z],
            [x + sign * r * 1.2, y + j * r * 0.31, z],
            [x + sign * r * 2.4, y + (j * 0.38 + 0.16) * r, z - 0.31 * r],
            [x + sign * r * (3.9 - 0.25 * Math.abs(j)), y + (0.59 + j * 0.3) * r, z - r],
          ],
          r * 0.32,
          tone,
          j % 2 === 0 ? 1 : 2,
        ),
      )
    }
    if (ring) {
      // 环的后缘穿过颈背，拉宽姿态后仍然相接。前缘留在眼睛后方。
      const [nx, ny, nz] = line[13],
        center = 0.5 - 2.3 * r
      nodes.push({
        id: "orbit",
        kind: "ring",
        center: [0.5, ny, center],
        radius: Math.hypot(nx - 0.5, nz - center),
        tube: 1.14,
        fill: "gold",
      })
    }
    nodes.push(
      place("head", head, {
        params: { radius: Math.round(1.4 * r), gape: Math.round(0.85 * r), tone, whiskers: 1, pearl: 0 },
      }),
    )
    return nodes
  },
})
