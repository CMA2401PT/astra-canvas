import { defineBuilding, type Node, type Point } from "astra-canvas"
import { Euler, Quaternion, Vector3 } from "three"
import camshaft, { spindlePose } from "../camshaft/scene.ts"
import head, { headPose } from "../head/scene.ts"
import piston from "../piston/scene.ts"
import { alloy, gaussian, shade } from "../alloy.ts"
import { grouped, path, shell, skin, yAxis, type Frame, type UV } from "../machine.ts"
import { casting, castingFills, centres, deck } from "./casting.ts"

const rad = Math.PI / 180
const embed = 12
const rotation = ([x, y, z]: Point) =>
  new Quaternion().setFromEuler(new Euler(x * rad, y * rad, z * rad, "ZYX"))
const headNormal = new Vector3(0, 0, 1).applyQuaternion(rotation(headPose.rotate))

function stroke(i: number, l: number, spread: number) {
  const mouth = deck(0, l, 0)
  const u = new Vector3(...deck(0, l, 1)).sub(new Vector3(...mouth)).normalize()
  const distance = [85, 97, 113, 128][i] * Math.max(0.8, spread)
  const pos = new Vector3(...mouth).addScaledVector(u, distance).toArray()
  const rotate: Point = [Math.asin(u.y) / rad, Math.atan2(-u.x, -u.z) / rad, 0]
  const scale: Point = [0.65 + i * 0.105, 0.56 + i * 0.045, 0.77 + 0.095 * i]

  // 把缸盖法向转入活塞坐标系。底面在缸盖局部 Z=30，气门伸到 37，再留三格。
  const n = headNormal.clone().applyQuaternion(rotation(rotate).invert())
  const clearance = new Vector3(...mouth).sub(new Vector3(...headPose.translate)).dot(headNormal) - 40
  const reach = n.z * (distance + 27.6 * scale[2]) + 46.6 * Math.hypot(n.x * scale[0], n.y * scale[1])
  return { i, mouth, distance, pos, rotate, scale, n, clearance, reach }
}

// 与活塞共用旋转，缸口为原点。行程沿局部 -Z，悬高沿 +Y。
function guides(axis: ReturnType<typeof stroke>, clearance: number): Node[] {
  const { i, distance, rotate, scale, n } = axis
  const f: Frame = (w, t, h) => [w, h, -t]
  const k = scale[2]
  const h = 46.6 * scale[1] + 3
  const limit = (w: number, y: number) => (clearance + n.y * y - Math.abs(n.x * w)) / n.z
  // 正投影中抵消悬高造成的偏移，箭尖与半径 21 的大端外缘相隔两格。
  const tip = h * Math.tan(rotate[0] * rad) + 21 * k - embed + 2
  const head: UV[] = [
    [0, tip],
    [7.2 * k, tip + 17 * k],
    [0, tip + 14 * k],
    [-7.2 * k, tip + 17 * k],
  ]
  const stop = Math.min(distance - 30 * k, limit(0, h))
  const parts: Node[] = [
    path("vector-shadow", "emerald", [f(0, tip + 10 * k, h - 2), f(0, stop, h - 2)], 2.7 * k),
    path("vector", "mint", [f(0, tip + 10 * k, h), f(0, stop, h)], 2 * k),
    ...shell("tip", "mint", "emerald", f, head, h - 2, h + 1),
  ]
  // 扣除圆头后仍留三格空白。空间不足时减段，保留原有虚线 ID。
  const dashStart = distance + 32 * k
  const gap = 5.5
  const span = limit(0, h) - dashStart
  const count = Math.min(i + 4, Math.floor((span + gap) / (gap + 1.5)))
  for (let j = 0; j < count; j++) {
    const step = (span + gap) / count
    const t = dashStart + j * step
    parts.push(path("dash-" + (34 + 13 * j), "mint", [f(0, t, h), f(0, t + step - gap, h)], 1.24))
  }
  for (const sign of [-1, 1]) {
    // 每道速度线朝活塞顶收紧，并在裙壁上方反出一束细长的银光。
    const centre = distance + 25 * k
    const offset = sign * 17 * k
    const end = limit(Math.abs(offset) + 7 * k, h - 2)
    const strip = (w: number): Point[] => [
      f(offset + w * 7 * k, centre, h - 2),
      f(offset + w * 4.7 * k, centre + 0.4 * (end - centre), h - 2),
      f(offset + w * 0.5, end, h - 2),
    ]
    if (end > centre + 1)
      parts.push({
        ...skin("shaft-light-" + sign, "motion", [strip(-1), strip(1)], false),
        params: { centre, offset },
      })
    for (const [j, jx] of [7, 11, 15, 19, 23, 26].entries()) {
      const w = sign * jx * k,
        depth = h - 1 + (j % 3) * 0.5
      const start = distance + 18 + ((2 * i + j) % 3) * 5
      const tail = limit(w, depth) - ((i + j * 2) % 4) * 2
      if (tail <= start + 1) continue
      const glint = j === 3 || j === 0
      parts.push(
        path("streak-" + sign + "-" + j, glint ? "pewter" : "carbon", [f(w, start, depth), f(w, tail, depth)]),
      )
    }
  }
  return parts
}

function sweep(): Node[] {
  const arc = (s: number, h: number, w: number): Point => {
    const width = (0.58 + 1.7 * s) * w
    return [645 - 28 * s - 78 * s * s + width * (1 - s), h - 45 * s, 25 + 158 * s - 28 * s * s + width * s]
  }
  const stroke = (h: number, w: number) => Array.from({ length: 31 }, (_, i) => arc(i / 30, h, w))
  return [
    skin("arc", "mint", [stroke(253, -0.9), stroke(253, 0.9)], false),
    skin("arc-edge", "emerald", [stroke(251.6, -1), stroke(251.6, 1)], false),
    ...shell(
      "arc-head",
      "mint",
      "emerald",
      yAxis,
      [
        [515, 163],
        [542, 146],
        [539, 155],
        [548, 160],
      ],
      206,
      208,
    ),
  ]
}

export default defineBuilding({
  name: "单侧四缸分解",
  namespace: "axiom-v8-bank",
  palette: alloy,
  fills: {
    ...castingFills,
    motion: {
      name: "行程余光",
      preview: "oxide",
      apply({ local: [x, , z], params: p }) {
        const d = -z - p.centre
        const w = x - p.offset
        return shade(2.6 + 6 * gaussian(d / 23) + 2.8 * gaussian(w / 1.35) - 0.13 * Math.abs(w))
      },
    },
  },
  params: { spread: 1, guides: 1 },
  build({ place, params }) {
    const parts: Node[] = [{ id: "casting", name: "缸体", kind: "group", children: casting() }]
    const axes = centres.map((l, i) => stroke(i, l, params.spread))
    // 大行程下按活塞冠的投影让出气门净空。缸盖与配气机构一起退，额外抬高一倍以避开指尖。
    const extra = Math.max(0, ...axes.map(({ reach, clearance }) => reach - clearance))
    const slide = new Vector3(...deck(0, 0, 1)).sub(new Vector3(...deck(0, 0, 0)))
    slide.y *= 2
    slide.multiplyScalar(-extra / slide.dot(headNormal))
    const shifted = (pose: typeof headPose) => ({
      ...pose,
      translate: new Vector3(...pose.translate).add(slide).toArray(),
    })
    for (const axis of axes) {
      const { i, mouth, distance, pos, rotate, scale, clearance } = axis
      parts.push(
        place("piston-" + (i + 1), piston, {
          name: "活塞总成 " + (i + 1),
          params: { rod: (distance + embed) / scale[2] },
          transform: { translate: pos, rotate, scale },
        }),
      )
      if (params.guides)
        parts.push({
          id: "guides-" + (i + 1),
          name: "行程 " + (i + 1),
          kind: "group",
          transform: { translate: mouth, rotate },
          children: guides(axis, clearance + extra),
        })
    }
    parts.push(
      place("head", head, { transform: shifted(headPose) }),
      place("camshaft", camshaft, { transform: shifted(spindlePose) }),
    )
    const model = grouped(parts, 1.04)
    if (params.guides)
      model.push({
        id: "rotation",
        kind: "group",
        name: "旋向",
        transform: { translate: slide.toArray() },
        children: sweep(),
      })
    return model
  },
  cameras: [
    {
      id: "plate",
      name: "气缸列",
      target: [345, 178, 189],
      eye: [345, 918, 189.1],
      fov: 35,
      ortho: 565,
      rect: [0, 0, 1, 1],
    },
    {
      id: "block",
      name: "缸体",
      target: [252, 178, 234],
      eye: [610, 598, -230],
      fov: 38,
      ortho: 565,
      rect: [0, 0, 1, 1],
    },
  ],
})
