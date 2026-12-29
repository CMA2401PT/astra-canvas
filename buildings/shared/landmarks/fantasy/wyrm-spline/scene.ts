import { defineBuilding, type BuildContext, type Building, type Node, type Point } from "astra-canvas"
import head from "../../../parts/special/wyrm-mouth/scene.ts"
import { path, scales, girth, carving, clamp, horn, taper } from "../../../parts/special/wyrm-mouth/carving.ts"

const DEG = Math.PI / 180

const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const add = (a: Point, b: Point, k = 1): Point => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const cross = (a: Point, b: Point): Point => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
function unit(v: Point, fallback: Point = [0, 0, 1]): Point {
  const len = Math.hypot(v[0], v[1], v[2])
  return len > 1e-5 ? [v[0] / len, v[1] / len, v[2] / len] : fallback
}

/** 沿脊线计算稳定的局部正交标架：tangent 指向尾端，right 水平垂直于脊线，up 朝背脊上方。 */
function frameAt(line: readonly Point[], index: number) {
  const prev = line[Math.max(0, index - 2)]
  const next = line[Math.min(line.length - 1, index + 2)]
  const tangent = unit(sub(next, prev), [0, 0, -1])
  let right = unit([tangent[2], 0, -tangent[0]], [1, 0, 0])
  let up = unit(cross(tangent, right), [0, 1, 0])
  if (up[1] < 0) {
    up = [-up[0], -up[1], -up[2]]
    right = [-right[0], -right[1], -right[2]]
  }
  return { tangent, right, up }
}

/** 根据颈端前向向量计算匹配 astra-canvas (rotateZ * rotateY * rotateX) 顺序的龙头欧拉角。 */
export function orientHead(neck: Point, behind: Point): Point {
  const dir = unit(sub(neck, behind), [0, 0, 1])
  const horiz = Math.hypot(dir[0], dir[2])
  const ry = (Math.atan2(dir[0], dir[2]) * 180) / Math.PI
  const rawPitch = (-Math.atan2(dir[1], Math.max(1e-4, horiz)) * 180) / Math.PI
  const rx = Math.max(-28, Math.min(28, rawPitch))
  return [rx, ry, 0]
}

export interface CoilOptions {
  /** 盘绕轴心 [cx, cz]。 */
  readonly center?: readonly [number, number]
  /** 龙尾起始高度。 */
  readonly baseY?: number
  /** 螺旋攀升总高度。 */
  readonly height?: number
  /** 盘绕圈数，例如 2.2 圈。 */
  readonly turns?: number
  /** 底部盘绕半径（靠尾端更舒展）。 */
  readonly baseRadius?: number
  /** 顶部盘绕半径（靠塔尖/峰顶更贴合）。 */
  readonly topRadius?: number
  /** 龙首从顶部盘环向外、向前昂起伸出的距离。 */
  readonly headLead?: number
  /** 颈部昂起的弧度抬升。 */
  readonly headRise?: number
  /** 龙首探出时的方位角（度数，0 为 +X，90 为 +Z）。 */
  readonly headAngle?: number
  /** 盘绕方向：false 逆时针攀升，true 顺时针攀升。 */
  readonly clockwise?: boolean
  /** 龙身自然起伏幅度，避免像硬弹簧。 */
  readonly wave?: number
  /** 尾端向外自然甩出的长度。 */
  readonly tailSweep?: number
}

/** 生成盘绕塔尖、峰峦或立柱的 3D 游龙脊线控制点（索引 0 为后颈，末点为尾尖）。 */
export function coilSpine(options: CoilOptions = {}): Point[] {
  const [cx, cz] = options.center ?? [0, 0]
  const baseY = options.baseY ?? 14
  const height = options.height ?? 136
  const turns = Math.max(0.75, options.turns ?? 2.2)
  const baseRadius = options.baseRadius ?? 48
  const topRadius = options.topRadius ?? 30
  const headLead = options.headLead ?? 36
  const headRise = options.headRise ?? 12
  const headAngle = (options.headAngle ?? 150) * DEG
  const dirSign = options.clockwise ? 1 : -1
  const wave = options.wave ?? 4.5
  const tailSweep = options.tailSweep ?? 24

  const samples = Math.max(20, Math.round(turns * 14))
  const radial: Point = [Math.cos(headAngle), 0, Math.sin(headAngle)]
  const tangent: Point = [-dirSign * Math.sin(headAngle), 0, dirSign * Math.cos(headAngle)]
  const gaze = unit(add(add([0, 0, 0], radial, 0.72), tangent, 0.68), [0, 0, 1])

  const topY = baseY + height
  const topPoint: Point = [cx + topRadius * radial[0], topY, cz + topRadius * radial[2]]

  // 前三点构成昂首探出的龙颈：先借切线舒展，再微昂平望前方。
  const neck2: Point = [
    topPoint[0] + (tangent[0] * 0.72 + radial[0] * 0.42) * headLead * 0.38,
    topY + headRise * 0.55,
    topPoint[2] + (tangent[2] * 0.72 + radial[2] * 0.42) * headLead * 0.38,
  ]
  const neck1: Point = [
    topPoint[0] + gaze[0] * headLead * 0.76,
    topY + headRise,
    topPoint[2] + gaze[2] * headLead * 0.76,
  ]
  const neck0: Point = [
    topPoint[0] + gaze[0] * headLead * 1.12,
    topY + headRise * 0.72,
    topPoint[2] + gaze[2] * headLead * 1.12,
  ]

  const pts: Point[] = [neck0, neck1, neck2]
  for (let i = 0; i <= samples; i++) {
    const u = i / samples
    const theta = headAngle - dirSign * u * turns * 2 * Math.PI
    const r =
      topRadius +
      (baseRadius - topRadius) * Math.pow(u, 0.85) +
      Math.sin(u * Math.PI * turns * 2) * (wave * 0.42)
    const y = baseY + height * (1 - u) + Math.sin(u * Math.PI * turns * 1.5) * (wave * 0.65)
    pts.push([cx + r * Math.cos(theta), y, cz + r * Math.sin(theta)])
  }

  // 尾端顺切线向外舒展甩尾。
  const endTheta = headAngle - dirSign * turns * 2 * Math.PI
  const endRad: Point = [Math.cos(endTheta), 0, Math.sin(endTheta)]
  const endTan: Point = [dirSign * Math.sin(endTheta), 0, -dirSign * Math.cos(endTheta)]
  const last = pts.at(-1)!
  pts.push(
    [
      last[0] + (endTan[0] * 0.82 + endRad[0] * 0.4) * (tailSweep * 0.55),
      Math.max(baseY - 4, last[1] - 3),
      last[2] + (endTan[2] * 0.82 + endRad[2] * 0.4) * (tailSweep * 0.55),
    ],
    [
      last[0] + (endTan[0] * 0.68 + endRad[0] * 0.72) * tailSweep,
      Math.max(baseY - 7, last[1] - 6),
      last[2] + (endTan[2] * 0.68 + endRad[2] * 0.72) * tailSweep,
    ],
  )
  return pts
}

export interface ArchOptions {
  readonly from: Point
  readonly to: Point
  readonly arch?: number
  readonly sway?: number
  readonly waves?: number
}

/** 生成从龙首 (from) 到尾尖 (to) 的 3D 游空 S 形曲线，用于腾跃山谷或桥梁上空。 */
export function archSpine({ from, to, arch = 26, sway = 22, waves = 1.5 }: ArchOptions): Point[] {
  const span = sub(to, from)
  const side = unit([span[2], 0, -span[0]], [1, 0, 0])
  const pts: Point[] = []
  const count = 16
  for (let i = 0; i <= count; i++) {
    const u = i / count
    const lift = Math.sin(u * Math.PI) * arch + Math.sin(u * Math.PI * waves * 2) * (arch * 0.22)
    const swing = Math.sin(u * Math.PI * waves * 2) * sway * Math.sin(u * Math.PI)
    pts.push([
      from[0] + span[0] * u + side[0] * swing,
      from[1] + span[1] * u + lift,
      from[2] + span[2] * u + side[2] * swing,
    ])
  }
  return pts
}

export interface SplineWyrmStyle {
  readonly radius?: number
  readonly tone?: number
  readonly pearl?: number
  readonly paws?: number
  readonly fins?: number
}

export function sampleWyrmLine(points: readonly Point[], radius: number) {
  const r = clamp(radius, 7, 14)
  const step = r * 0.36
  const line = path(
    points.map(([x, y, z]) => [x + 0.5, y + 0.5, z + 0.5] as Point),
    step,
  )
  return { line, r, step }
}

/** 沿任意 3D 控制点序列生成整条游龙节点（龙身鳞甲、背鳍、四爪、尾穗与自适应朝向的龙首）。 */
export function buildWyrmNodes(
  ctx: BuildContext,
  points: readonly Point[],
  style: SplineWyrmStyle = {},
): Node[] {
  const { line, r, step } = sampleWyrmLine(points, style.radius ?? 8)
  const tone = clamp(style.tone ?? 1, 0, 2)
  const pearl = style.pearl === undefined ? 1 : +!!style.pearl
  const nodes: Node[] = [
    { id: "body", kind: "line", points: line, radius: r, fill: "scales", params: { r, tone, step } },
  ]

  // 沿真实三维背脊法向与切向排布背鳍，盘旋陡升段也顺畅贴脊后掠。
  if (style.fins !== 0) {
    const finStride = line.length > 260 ? 3 : 2
    for (let i = 4; i < line.length * 0.85; i += finStride) {
      const p = line[i]
      const k = girth(r, i / (line.length - 1))
      const { tangent, up } = frameAt(line, i)
      const base: Point = [p[0] - 0.5, p[1] - 0.5, p[2] - 0.5]
      nodes.push(
        horn(
          "fin-" + i,
          [
            add(base, up, k * 0.52),
            add(add(base, up, k * 1.15), tangent, k * 0.28),
            add(add(base, up, k * 1.52), tangent, k * 0.92),
          ],
          k * 0.34,
          tone,
          1,
        ),
      )
    }
  }

  // 两对龙足按局部标架自然张开，肘部后弯、三趾抓握。
  if (style.paws !== 0 && line.length > 36) {
    for (const [pair, t] of [0.15, 0.48].entries()) {
      for (const side of [-1, 1]) {
        const index = clamp((t + side * 0.025) * line.length, 6, line.length - 8)
        const p = line[index]
        const { tangent, right, up } = frameAt(line, index)
        const localR = Math.max(4.5, girth(r, index / (line.length - 1)) * 1.18)
        const offset = (out: number, rise: number, back: number): Point => [
          p[0] - 0.5 + (right[0] * side * out + up[0] * rise + tangent[0] * back) * localR,
          p[1] - 0.5 + (right[1] * side * out + up[1] * rise + tangent[1] * back) * localR,
          p[2] - 0.5 + (right[2] * side * out + up[2] * rise + tangent[2] * back) * localR,
        ]
        const palm = offset(1.22, -1.45, -0.58)
        const id = "paw-" + pair + "-" + side
        nodes.push(horn(id, [offset(0.42, -0.28, 0), offset(1.28, -0.62, 0.45), palm], 0.42 * localR, tone, 3))
        for (const j of [-1, 0, 1]) {
          nodes.push(
            horn(
              id + "-claw-" + j,
              [palm, offset(1.22 + j * 0.34, -1.62, -0.98), offset(1.22 + j * 0.44, -2.02, -1.28)],
              localR * 0.16,
              tone,
            ),
          )
        }
      }
    }
  }

  // 七股尾穗沿真实尾端切向自然扇开，起点微嵌尾节确保连接稳固。
  const tail = line[Math.max(0, line.length - 2)]
  const tailBase: Point = [tail[0] - 0.5, tail[1] - 0.5, tail[2] - 0.5]
  const { tangent: tailDir, right: tailRight, up: tailUp } = frameAt(line, line.length - 1)
  for (let j = -3; j <= 3; j++) {
    const spread = j * 0.3
    const sideFan = (j % 2 === 0 ? 0.14 : -0.14) * Math.abs(j)
    const reach = 3.8 - 0.26 * Math.abs(j)
    const p1 = add(add(tailBase, tailDir, r * 1.15), tailUp, spread * r)
    const p2 = add(
      add(add(tailBase, tailDir, r * 2.35), tailUp, (spread * 1.25 + 0.16) * r),
      tailRight,
      sideFan * r,
    )
    const p3 = add(
      add(add(tailBase, tailDir, r * reach), tailUp, (spread * 1.1 + 0.56) * r),
      tailRight,
      sideFan * 1.45 * r,
    )
    nodes.push(horn("tail-" + j, [tailBase, p1, p2, p3], Math.max(2.1, r * 0.3), tone, j % 2 === 0 ? 1 : 2))
  }

  // 龙首自动对齐颈部前向切线，并向后微嵌 0.25r 确保与龙颈无缝衔接。
  const neck = line[0]
  const behind = line[Math.min(4, line.length - 1)]
  const headDir = unit(sub(neck, behind), [0, 0, 1])
  const headRot = orientHead(neck, behind)
  const headPos: Point = [
    neck[0] - 0.5 - headDir[0] * r * 0.25,
    neck[1] - 0.5 - headDir[1] * r * 0.25,
    neck[2] - 0.5 - headDir[2] * r * 0.25,
  ]
  nodes.push(
    ctx.place("head", head, {
      params: {
        radius: Math.round(1.38 * r),
        gape: Math.round(0.84 * r),
        tone,
        whiskers: 1,
        pearl,
      },
      transform: { rotate: headRot, translate: headPos },
    }),
  )
  return nodes
}

/** 工厂函数：把任意自定义 3D 脊线包装成独立 Building，供大型场景无调色盘冲突地放置。 */
export function defineSplineWyrm(
  name: string,
  spineOf: (params: Record<string, number>) => Point[],
  defaults: Record<string, number> = { radius: 8, tone: 1, pearl: 1 },
): Building {
  return defineBuilding({
    name,
    environment: "ink",
    params: defaults,
    palette: carving,
    fills: { scales: { name: "腹甲与流鳞", preview: "teal", apply: scales }, taper },
    build(ctx) {
      const points = spineOf(ctx.params)
      return buildWyrmNodes(ctx, points, {
        radius: ctx.params.radius ?? 8,
        tone: ctx.params.tone ?? 1,
        pearl: ctx.params.pearl ?? 1,
      })
    },
  })
}

const defaults = {
  radius: 8,
  turns: 22,
  height: 138,
  baseRadius: 46,
  topRadius: 28,
  headLead: 34,
  headAngle: 145,
  clockwise: 0,
  tone: 1,
  pearl: 1,
}

export function splinePlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const r = clamp(p.radius, 5, 14)
  const turns = clamp(p.turns, 10, 40) / 10
  const height = clamp(p.height, 60, 240)
  const baseRadius = clamp(p.baseRadius, 22, 95)
  const topRadius = clamp(p.topRadius, 16, 80)
  const headLead = clamp(p.headLead, 16, 72)
  const headAngle = ((Math.round(p.headAngle) % 360) + 360) % 360
  const clockwise = !!p.clockwise
  const tone = clamp(p.tone, 0, 2)
  const pearl = +!!p.pearl
  const points = coilSpine({
    baseY: 14,
    height,
    turns,
    baseRadius,
    topRadius,
    headLead,
    headRise: Math.round(r * 1.4),
    headAngle,
    clockwise,
    wave: Math.round(r * 0.55),
    tailSweep: Math.round(r * 2.8),
  })
  const { line, step } = sampleWyrmLine(points, r)
  return { points, line, r, step, turns, height, baseRadius, topRadius, headAngle, clockwise, tone, pearl }
}

export default defineBuilding({
  namespace: "shared-wyrm-spline",
  name: "盘龙 · 自由脊线游龙",
  environment: "ink",
  params: defaults,
  palette: carving,
  fills: { scales: { name: "腹甲与流鳞", preview: "teal", apply: scales }, taper },
  cameras: [
    {
      id: "hero",
      name: "盘旋昂首",
      rect: [0, 0, 1, 1],
      eye: [-192, 148, 226],
      target: [-6, 94, 4],
      fov: 48,
    },
  ],
  build(ctx) {
    const plan = splinePlan(ctx.params)
    return buildWyrmNodes(ctx, plan.points, { radius: plan.r, tone: plan.tone, pearl: plan.pearl })
  },
})
