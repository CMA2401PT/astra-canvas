import { defineBuilding, type Leaf, type Node, type Point } from "astra-canvas"
import {
  galleryLength,
  galleryPoint,
  oilRadius,
  outletY,
  passageEnd,
  passageFloor,
  passageStart,
} from "../crankshaft/layout.ts"
import { alloy } from "../alloy.ts"
import {
  circle,
  grouped,
  path,
  plate,
  points,
  skin,
  tau,
  trace,
  wall,
  yAxis,
  type Frame,
  type UV,
} from "../machine.ts"

function box(id: string, fill: string, center: Point, size: Point): Leaf {
  return { id, fill, center, size, kind: "box" }
}

// 斜切口沿花键端面取样，短套筒逐渐转为竖直圆口。踏板从斜坡末端铺到序厅甲板。
function crossPassage(): Node[] {
  const ring: Frame = (x, y, z) => [x + 0.5, y, z]
  const section: UV[] = [
    [-7, passageFloor],
    [-7, 200.5],
    [-4, 203.5],
    [4, 203.5],
    [7, 200.5],
    [7, passageFloor],
  ]
  const rib: UV[] = [
    [-6, passageFloor],
    [-6, 199.5],
    [-4, 201.5],
    [4, 201.5],
    [6, 199.5],
    [6, passageFloor],
  ]
  const throat = 407
  const length = passageEnd - throat
  const centre = (throat + passageEnd) / 2
  const outlet = circle(oilRadius, -0.5, outletY)
  const parts: Node[] = [
    skin("sleeve", "graphite", [
      points(galleryPoint, circle(oilRadius), galleryLength),
      points(ring, outlet, throat),
    ]),
    plate("adapter", "iron", ring, throat, outlet, [section]),
    box("landing", "walk", [0.5, passageFloor, (passageStart + throat) / 2], [11, 1, throat - passageStart]),
    box("floor", "walk", [0.5, passageFloor, centre], [15, 1, length]),
    skin("wall", "enamel", [points(ring, section, throat), points(ring, section, passageEnd)], false),
    box("keel", "graphite", [0.5, 202.5, centre], [3, 1, length]),
  ]
  for (const s of [-1, 1]) {
    parts.push(
      box("sill-" + s, "iron", [0.5 + s * 6, 193.5, centre], [2, 1, length]),
      box("curb-" + s, "nickel", [0.5 + s * 6, 194.5, centre], [2, 1, length]),
      box("reveal-" + s, "emerald", [0.5 + s * 7, 197.5, centre], [1, 1, length]),
      box("arch-" + s, "honed", [0.5 + s * 3, 202.5, centre], [1, 1, length]),
    )
  }
  const stops = [throat + 1, centre - 1, passageEnd - 3]
  for (const [i, z] of stops.entries()) {
    const bright = i !== 1
    parts.push(
      skin(
        "collar-" + i,
        bright ? "nickel" : "pewter",
        [points(ring, rib, z), points(ring, section, z + 2)],
        false,
      ),
      path("arch-line-" + i, "oxide", points(ring, rib, z)),
      box("lintel-" + i, "iron", [0.5, 201.5, z + 1], [7, 1, 2]),
      box("keystone-" + i, bright ? "beacon" : "mint", [0.5, 201.5, z + 0.5], [3, 1, 1]),
      path("arrows-" + i, "mint", [
        [-1.5, passageFloor, z + 0.5],
        [0.5, passageFloor, z + 2.5],
        [2.5, passageFloor, z + 0.5],
      ]),
    )
    for (const s of [-1, 1]) {
      parts.push(
        box("jamb-" + i + "-" + s, "carbon", [0.5 + s * 6, 197, z + 1], [1, 6, 2]),
        box("lamp-" + i + "-" + s, "beacon", [0.5 + s * 6, 196, z + 0.5], [1, 2, 1]),
        box("stud-" + i + "-" + s, "satin", [0.5 + s * 6, 198.5, z + 0.5], [1, 1, 1]),
        box("gauge-" + i + "-" + s, "silver", [0.5 + s * 4, passageFloor, z + 0.5], [1, 1, 1]),
      )
    }
  }
  return parts
}

// 六角锁紧螺母下方是开放的飞行井。逐层旋转加强环，每隔两层错开灯组，
// 自上而下看见一串向工坊收拢的六边形。中轴始终留空。
function lightwell(): Node[] {
  const f: Frame = (x, z, y) => yAxis(x, z + 485, y + 0.5)
  const collar = circle(9, 0, 0, 6)
  const liner = circle(17, 0, 0, 24)
  const parts: Node[] = [
    wall("liner", "carbon", f, liner, 224, 289),
    plate("mouth", "graphite", f, 289, liner, [collar]),
    trace("key", "pewter", f, collar, 289.1),
  ]
  for (let i = 0; i < 8; i++) {
    const angle = (i * tau) / 48
    const h = 285 - i * 8
    const r = 10.4 + Math.sin((i * Math.PI) / 7) * 2.4
    const small = circle(r, 0, 0, 6, angle)
    const shoulder = circle(16.8, 0, 0, 6, angle)
    const rim = points(f, small, h)
    parts.push(
      skin("chamfer-" + i, i % 2 === 0 ? "iron" : "oxide", [points(f, shoulder, h + 2), rim]),
      skin("reveal-" + i, "graphite", [rim, points(f, shoulder, h - 3)]),
      trace("ring-" + i, i % 2 === 0 ? "satin" : "pewter", f, small, h),
    )
    for (let j = 0; j < 6; j++) {
      const angleJ = angle + (j * tau) / 6
      const x = Math.cos(angleJ) * r,
        z = Math.sin(angleJ) * r
      const bright = (i + j) % 2 === 0
      parts.push(
        path("inlay-" + i + "-" + j, bright ? "mint" : "emerald", [f(x, z, h), f(x * 1.2, z * 1.2, h - 1.5)]),
        box("marker-" + i + "-" + j, bright ? "beacon" : "emerald", f(x, z, h), [1.5, 1.5, 1.5]),
      )
    }
  }
  const skirting = circle(10.5, 0, 0, 20)
  parts.push(plate("base", "honed", f, 224, liner, [skirting]), trace("seal", "ink", f, skirting, 224.2))
  return parts
}

export default defineBuilding({
  name: "轴心通廊与六角飞行井",
  namespace: "axiom-v8-passages",
  palette: alloy,
  fills: {
    walk: {
      name: "踏板",
      preview: "honed",
      apply({ cell: [x, , z] }) {
        const a = Math.abs(x)
        if (a === 4) return "emerald"
        if (a > 4 || z % 5 === 0) return "graphite"
        if (a === 0) return "carbon"
        return a === 3 ? "pewter" : "iron"
      },
    },
    enamel: {
      name: "搪瓷壁板",
      preview: "graphite",
      apply({ cell: [, y, z] }) {
        if (y === 195 || y === 199) return "soot"
        if (z % 5 === 0 || y >= 201) return "carbon"
        return "graphite"
      },
    },
  },
  build() {
    return grouped([
      { id: "cross", name: "轴心连廊", kind: "group", children: crossPassage() },
      { id: "shaft", name: "六角飞行井", kind: "group", children: lightwell() },
    ])
  },
  cameras: [
    {
      id: "cross",
      name: "通往工坊",
      eye: [0.5, outletY - 1, passageStart - 3],
      target: [0.5, outletY, passageEnd],
      fov: 65,
      rect: [0, 0, 1, 1],
    },
    {
      id: "shaft",
      name: "六角飞行井",
      eye: [0, 295, 485.1],
      target: [0, 231, 485],
      fov: 64,
      rect: [0, 0, 1, 1],
    },
  ],
})
