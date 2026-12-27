import type { Fills, Node, Point } from "astra-canvas"
import { gaussian, shade } from "../alloy.ts"
import {
  circle,
  lathe,
  move,
  path,
  plate,
  shell,
  socket,
  tau,
  trace,
  wall,
  type Frame,
  type UV,
} from "../machine.ts"

const wheel: Frame = (x, z, y) => [x, y + 0.5, z + 485]

export const driveFill: Fills = {
  turned: {
    name: "端面车纹",
    preview: "honed",
    apply({ local: [x, , z], params }) {
      const a = Math.atan2(x, 485 - z)
      const r = Math.hypot(x, 485 - z)
      const reflection =
        5.8 +
        5.8 * gaussian((a + 0.13) / 0.29) +
        2.6 * gaussian((a - 1.21) / 0.15) -
        gaussian((a - 0.55) / 0.2) * 2.7 -
        gaussian((a + 1.53) / 0.4) * 3.2 +
        3.1 * gaussian((a + 2.33) / 0.27)
      return shade(reflection + 0.51 * Math.cos(1.5 * r) + (params.tone ?? 0))
    },
  },
}

function vent(i: number, shrink: number): UV[] {
  const centre = (i * tau) / 6 + tau / 12
  const profile = [
    [41, -0.26],
    [42, -0.31],
    [47, -0.34],
    [61, -0.39],
    [66, -0.34],
    [67, -0.3],
    [67, -0.18],
    [67, 0],
    [67, 0.18],
    [67, 0.3],
    [66, 0.34],
    [61, 0.39],
    [47, 0.34],
    [42, 0.31],
    [41, 0.26],
    [41, 0.13],
    [41, 0],
    [41, -0.13],
  ]
  return profile.map(([radius, delta]) => {
    const a = centre + delta * (1 - 0.06 * shrink)
    const r = radius + shrink * (radius > 50 ? -1 : 1)
    return [Math.sin(a) * r, -Math.cos(a) * r]
  })
}

function pulley(): Node[] {
  const openings = Array.from({ length: 6 }, (_, i) => vent(i, 0))
  const hub = circle(30, 0, 0, 36)
  const rim = circle(75, 0, 0, 72)
  const parts: Node[] = [
    plate("recess", "soot", wheel, 237, circle(100, 0, 0, 72), [circle(16.5, 0, 0, 24)]),
    lathe(
      "outer",
      "graphite",
      wheel,
      [
        [102, 235],
        [102, 261],
        [98.5, 266],
      ],
      88,
    ),
    {
      ...lathe(
        "step",
        "turned",
        wheel,
        [
          [100, 263],
          [96, 268],
          [74, 268],
          [72, 270],
        ],
        88,
      ),
      params: { tone: -0.7 },
    },
    trace("step-ink", "ink", wheel, circle(97, 0, 0, 88), 268),
    trace("step-glint", "silver", wheel, circle(95.6, 0, 0, 88), 268.4),
    trace("step-rim", "chrome", wheel, circle(75.8, 0, 0, 88), 268),
    trace("step-lip", "soot", wheel, circle(73, 0, 0, 88), 270),
    lathe(
      "rubber",
      "soot",
      wheel,
      [
        [72.8, 269],
        [72.8, 273],
        [69, 273],
        [69, 264],
      ],
      72,
    ),
    trace("rubber-lip", "pewter", wheel, circle(71, 0, 0, 72), 273),
    { ...plate("spokes", "turned", wheel, 266, rim, [...openings, hub]), params: { tone: -0.55 } },
    wall("spindle", "graphite", wheel, hub, 237, 267),
  ]
  for (let j = 0; j < 3; j++)
    parts.push(
      lathe(
        "belt-" + j,
        j === 2 ? "honed" : "iron",
        wheel,
        [
          [102, 240 + j * 8],
          [105, 241 + j * 8],
          [105, 244 + j * 8],
          [102, 245 + j * 8],
        ],
        76,
      ),
    )
  for (const [i, opening] of openings.entries()) {
    parts.push(
      wall("port-" + i, "carbon", wheel, opening, 238, 266),
      trace("shadow-" + i, "ink", wheel, opening, 264),
      trace("edge-" + i, "nickel", wheel, opening, 266.1),
      trace("facet-" + i, "iron", wheel, vent(i, 1), 261),
    )
    const a = (i * tau) / 6
    const bolt = move(wheel, Math.sin(a) * 84.6, -Math.cos(a) * 84.6)
    parts.push(
      lathe(
        "washer-" + i,
        "carbon",
        bolt,
        [
          [7, 268],
          [7, 270],
          [4, 270],
        ],
        20,
      ),
      ...socket("damper-bolt-" + i, bolt, 270, 5, 5, false),
    )
  }
  return parts
}

function hub(): Node[] {
  const shape = circle(20, 0, 0, 6, tau / 12)
  const bore = circle(9, 0, 0, 6)
  const parts: Node[] = [
    lathe(
      "hub",
      "turned",
      wheel,
      [
        [37, 263],
        [37, 280],
        [34, 284],
        [23, 284],
      ],
      48,
    ),
    trace("outer-line", "ink", wheel, circle(36, 0, 0, 48), 281),
    trace("outer-bevel", "silver", wheel, circle(34, 0, 0, 48), 284),
    lathe(
      "spacer",
      "carbon",
      wheel,
      [
        [26, 284],
        [26, 290],
        [20, 291],
      ],
      40,
    ),
    trace("spacer-light", "satin", wheel, circle(25), 290),
    ...shell("nut", "turned", "iron", wheel, shape, 289, 303, [bore]),
    trace("nut-bevel", "chrome", wheel, shape, 303),
    trace("nut-cut", "soot", wheel, bore, 302.5),
  ]
  for (let i = 0; i < 6; i++) {
    const a = tau * (i / 6 + 1 / 12)
    const edge = (r: number): Point => wheel(Math.cos(a) * r, Math.sin(a) * r, 303.1)
    parts.push(path("lug-" + i, "silver", [edge(17), edge(20)]))
  }
  return parts
}

export function damper(): Node[] {
  return [
    { id: "pulley", name: "多楔带轮与减振圈", kind: "group", children: pulley() },
    { id: "hub", name: "锁紧螺母", kind: "group", children: hub() },
  ]
}
