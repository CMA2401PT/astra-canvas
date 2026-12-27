import { defineBuilding, type Node, type Point } from "astra-canvas"
import camshaft, { spindlePose } from "../camshaft/scene.ts"
import head, { headPose } from "../head/scene.ts"
import piston from "../piston/scene.ts"
import { alloy, gaussian, shade } from "../alloy.ts"
import { grouped, path, shell, skin, yAxis, type Frame, type UV } from "../machine.ts"
import { casting, castingFills, centres, deck } from "./casting.ts"

// 箭头与虚线悬浮在活塞运动轴线上方。尾迹在缸头底面之前收住。
function guides(i: number, distance: number, angle: number, centre: Point, y: number): Node[] {
  const pi = Math.PI / 180,
    c = Math.cos(angle * pi),
    s = Math.sin(angle * pi)
  const [x0, h0, z0] = centre
  const f: Frame = (w, t, h) => [x0 + w * c + s * t, h, z0 + w * s - c * t]
  const k = 0.78 + 0.09 * i
  const head: UV[] = [
    [0, -3],
    [7.2 * k, 17 * k],
    [0, 14 * k],
    [-7.2 * k, 17 * k],
  ]
  const h = Math.max(h0 + 27, y + 24)
  const stop = distance - 23 * k
  const parts: Node[] = [
    path("vector-shadow", "emerald", [f(0, 8, h - 2), f(0, stop, h - 2)], 2.7 * k),
    path("vector", "mint", [f(0, 8, h), f(0, stop, h)], 2 * k),
    ...shell("tip", "mint", "emerald", f, head, h - 2, h + 1),
  ]
  const span = [83, 99, 112, 128][i]
  for (let t = 34; t < span - 4; t += 13) {
    parts.push(path("dash-" + t, "mint", [f(0, distance + t, y + 18), f(0, distance + t + 7.8, y + 18)], 1.24))
  }
  for (const sign of [-1, 1]) {
    // 每道速度线朝活塞顶收紧，并在裙壁上方反出一束细长的银光。
    const centre = distance + 25 * k
    const offset = sign * 24 * k
    const limit = distance + span - (i === 3 && sign > 0 ? 40 : 17)
    const strip = (w: number): Point[] => [
      f(offset + w * 7, centre, y - 19),
      f(offset + w * 4.7, centre + 18, y - 19),
      f(offset + w * 0.5, limit, y - 19),
    ]
    parts.push({
      ...skin("shaft-light-" + sign, "motion", [strip(-1), strip(1)], false),
      params: { x: x0, z: z0, c, s, centre, offset },
    })
    for (const [j, jx] of [11, 19, 26, 31, 40, 43].entries()) {
      const w = sign * jx * k,
        depth = y - 12 + (j % 3) * 4
      const outer = sign === 1 && i === 3 ? 7 + j * 5 : 0
      const tail = distance + span - ((i + j * 2) % 4) * 6 - outer
      const start = distance + 18 + ((2 * i + j) % 3) * 8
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
        const d = (x - p.x) * p.s - (z - p.z) * p.c - p.centre
        const w = (x - p.x) * p.c + (z - p.z) * p.s - p.offset
        return shade(2.6 + 6 * gaussian(d / 23) + 2.8 * gaussian(w / 1.35) - 0.13 * Math.abs(w))
      },
    },
  },
  params: { spread: 1, guides: 1 },
  build({ place, params }) {
    const parts: Node[] = [{ id: "casting", name: "缸体", kind: "group", children: casting() }]
    for (const [i, l] of centres.entries()) {
      const centre = deck(0, l, 0)
      const angle = [42, 43, 42, 42][i]
      const distance = [85, 97, 113, 128][i] * Math.max(0.8, params.spread)
      const a = (angle * Math.PI) / 180
      const y = [101, 148, 197, 247][i]
      const x = centre[0] + distance * Math.sin(a)
      const z = centre[2] - distance * Math.cos(a)
      const k = 0.77 + 0.095 * i
      parts.push(
        place("piston-" + (i + 1), piston, {
          name: "活塞总成 " + (i + 1),
          params: { rod: (distance + 6) / (k * Math.cos((8 * Math.PI) / 180)) },
          transform: {
            translate: [x, y, z],
            rotate: [8, -angle, 0],
            scale: [0.72 + i * 0.105, 0.56 + i * 0.045, k],
          },
        }),
      )
      if (params.guides)
        parts.push({
          id: "guides-" + (i + 1),
          name: "行程 " + (i + 1),
          kind: "group",
          children: guides(i, distance, angle, centre, y),
        })
    }
    parts.push(
      place("head", head, { transform: headPose }),
      place("camshaft", camshaft, { transform: spindlePose }),
    )
    const model = grouped(parts, 1.04)
    if (params.guides) model.push({ id: "rotation", kind: "group", name: "旋向", children: sweep() })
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
