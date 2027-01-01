import { defineBuilding, type BuildContext, type Node, type Sample, type Point } from "astra-canvas"
import vigil, { vigilPlan } from "@/shared/landmarks/fantasy/seraph-vigil"
import { coilSpine, defineSplineWyrm } from "@/shared/landmarks/fantasy/wyrm-spline"
import lotus from "@/shared/landmarks/fantasy/lotus-lantern"
import gate from "@/shared/architecture/classical/seraph-arch"
import waterCourt, { haloPlan as waterPlan } from "@/shared/props/decor/arc-halo"
import rotunda, { rotundaPlan } from "@/shared/architecture/classical/forum-rotunda"
import portico, { porticoPlan } from "@/shared/parts/stone-arch/forum-portico"
import orbit from "@/shared/props/decor/meridian-orbit"
import scope from "@/shared/props/decor/meridian-scope"
import coil from "@/shared/landmarks/monument/metro-coil"
import blossom from "@/shared/props/lighting/glade-glassblossom"
import canopy from "@/shared/props/lighting/pyre-canopy"
import gallery from "./gallery/scene.ts"
import sanctuary from "./sanctuary/scene.ts"
import mountain from "./mountain/scene.ts"
import spire from "./spire/scene.ts"
import lake from "./lake/scene.ts"
import bridges from "./bridges/scene.ts"
import terrace, { hallX, hallLevel, hallZ, lower, wingLevel, pool, islandRadius, pondRadius } from "./terrace/scene.ts"
import { mount, stone } from "./stone.ts"

const seraphCenter: Point = [0, 34, -142]
const sanctuaryCenter: Point = [hallX, hallLevel, hallZ]
const spireCenter: Point = [142, 0, -6]

const wyrm = defineSplineWyrm("东峰 · 青金盘龙", () => {
  const spine = coilSpine({
    turns: 2.2, baseY: 22, height: 118, baseRadius: 50, topRadius: 27,
    headLead: 36, headRise: 12, headAngle: 150, clockwise: false,
  })
  // 保留完整的盘升段，末梢沿西北山坳转向湖面，避开东廊下的长券。
  spine.splice(-2, 2, [-40, 17, -42], [-52, 14, -44], [-65, 11, -41])
  return spine
}, { radius: 8, tone: 1, pearl: 1 })

// 立体双倒角三十二芒日冕浮雕：内环与四正主芒厚实饱满，向芒尖渐薄收锋
function corona({ local }: Sample) {
  const [x, y, z] = local.map(Math.floor)
  const az = Math.abs(z)
  const r = Math.hypot(x, y), a = Math.atan2(y, x)
  const beam = Math.abs(Math.sin(a * 16)) * r / 16
  const major = Math.abs(Math.sin(a * 4)) * r / 4
  const ray = Math.round(a * 16 / Math.PI)
  const isMajor = ray % 4 === 0
  const end = isMajor ? 53 : ray % 2 === 0 ? 47 : 42

  if (Math.abs(r - 35) < 1.35 || Math.abs(r - 29) < 1.1) {
    if (az > 2) return
    return az === 2 ? "brass" : az === 0 && Math.abs(r - 35) < 0.7 ? "sun" : "gold"
  }
  if (r > 30 && r < 34 && major < 2.5) {
    if (az > 2) return
    return az === 0 ? "sun" : "gold"
  }
  if (r >= 28 && r <= end && beam < 0.76 + 0.038 * (end - r)) {
    const taperThickness = r > end - 5 ? 0 : isMajor && major < 1.3 ? 2 : r < 39 ? 1 : 0
    if (az > taperThickness) return
    if (r > end - 2 || (major < 0.7 && az === 0)) return "sun"
    return az === 2 ? "brass" : "gold"
  }
}

function crown(ctx: BuildContext) {
  const { night, reach } = ctx.params
  const figure = {
    pose: night ? 3 : 2, tone: night ? 2 : 0, fold: night ? 1 : 0,
    reach, sweep: -9, rise: 3, length: 77,
  }
  const { rise } = vigilPlan(figure)
  const [, base, north] = seraphCenter
  const sun = base + rise + (night ? 110 : 118)
  const nodes: Node[] = [
    ctx.place("guardian", vigil, { params: figure, transform: { translate: seraphCenter } }),
    {
      id: "corona", kind: "box", center: [0.5, 0.5, 0.5], size: [107, 107, 7],
      fill: "sunburst", transform: { translate: [-12, sun, north - 51] },
    },
  ]
  for (const side of [-1, 1]) {
    const root: Point = [side * 36 + 0.5, base, north - 39.5]
    nodes.push(
      { id: "hinge-" + side, kind: "cylinder", radius: 5.2, topRadius: 3.4, height: 5,
        center: [root[0], base + 2.5, root[2]], fill: "brass" },
      { id: "cradle-" + side, kind: "line", radius: 1.8, smooth: true, fill: "brass",
        points: [[side * 23 + 0.5, base, north - 47.5], [side * 22 - 5, base + 26, north - 52],
          [side * 18 - 11.5, sun - 47, north - 52], [side * 18 - 11.5, sun - 30, north - 51]] },
    )
    const arm: Point[] = [
      [36, 3, -40], [55, 7, -48], [77, 15, -53], [103, 31, -55],
      [123, 52, -56], [136, 77, -56], [143, 104, -56], [143, 132, -56],
      [138, 155, -56], [128, 174, -56],
    ].map(([x, y, z]) => [0.5 + x * side, base + y, north + 0.5 + z])
    nodes.push({ id: "ecliptic-" + side, kind: "line", radius: 1.65, points: arm, smooth: true, fill: "gold" })
    const outer = arm.map(([x, y, z], i): Point => [x + side * (i && i < 9 ? 6 : 0), y, z])
    nodes.push({ id: "limb-" + side, kind: "line", radius: 0.85, points: outer, smooth: true, fill: "brass" })
    for (const i of [4, 5, 6]) {
      const [x, y, z] = outer[i]
      const drop = y - (i === 5 ? 47 : 31)
      const id = "pendant-" + side + "-" + i
      nodes.push(
        { id: id + "-wire", kind: "line", points: [arm[i], outer[i], [x, drop, z]], radius: 0.72, fill: "gold" },
        { id: id + "-star", kind: "ellipsoid", center: [x, drop, z], radii: [2.3, 7, 2.3], fill: night ? "sun" : "moon" },
        { id: id + "-bar", kind: "ellipsoid", center: [x, drop, z], radii: [5, 1.5, 1.5], fill: "gold" },
      )
    }
    for (const i of [3, 5, 7, 9]) {
      const [x, y, z] = arm[i]
      nodes.push(
        { id: "planet-" + side + "-" + i, kind: "point", center: [x, y, z], radius: i === 9 ? 4 : 3, fill: "sun" },
        { id: "orbit-" + side + "-" + i, kind: "ring", center: [0, 0, 0], radius: i === 9 ? 7 : 5, tube: 1,
          fill: "brass", transform: { rotate: [90, 0, 0], translate: [x, y, z] } },
      )
    }
  }
  return nodes
}

function observatories(ctx: BuildContext) {
  const options = { radius: 24, height: 25, tone: 1, glass: 1 }
  const porch = { bays: 6, rows: 4, cell: 0, height: 13, tone: 1 }
  const step = (rotundaPlan(options).depth + porticoPlan(porch).depth) / 2
  return [
    mount(ctx, "rotunda", rotunda, [-158, wingLevel, 148], options),
    mount(ctx, "portico", portico, [-158, wingLevel, 148 + step], porch),
    mount(ctx, "orrery", orbit, [-112, wingLevel, 174], { radius: 12, tilt: 38, stars: 7, tone: 0 }),
    mount(ctx, "refractor", scope, [146, wingLevel, 154], { length: 51, angle: 37, radius: 9, tone: 0 }, { rotate: -153 }),
    mount(ctx, "dragon-lamp", coil, [-194, hallLevel, hallZ], { radius: 8, turns: 2, tone: ctx.params.night ? 1 : 2 }),
  ]
}

const fountain = { radius: 17, length: 27, height: 34, tone: 1 }
const lip = 68 - waterPlan(fountain).b

function court(ctx: BuildContext) {
  const { night } = ctx.params
  const lily = { rise: 12, twist: 120 }
  const k = (2 * islandRadius + 0.5) / ctx.measure(lotus, { params: lily }).size[0]
  const nodes: Node[] = [
    mount(ctx, "lotus", lotus, [0.5, lower - 4, pool + 0.5], lily, { scale: [k, 0.84, k], seed: ctx.seedFor("lotus") }),
    mount(ctx, "gate", gate, [0, lower, 214], { width: 17, height: 21, fold: 2, glass: 0, tone: night ? 2 : 0 }),
  ]
  for (const side of [-1, 1]) {
    const id = side < 0 ? "west" : "east"
    nodes.push(
      mount(ctx, id + "-court", waterCourt, [side * 68 + (side > 0 ? 1 : 0), lower, pool + (side < 0 ? 1 : 0)], fountain, {
        rotate: -side * 90,
      }),
      {
        id: id + "-cascade", kind: "box", fill: "spill", size: [lip - pondRadius + 2, 5, 5],
        center: [0.5 + side * (lip + pondRadius - 1) / 2, lower + 0.5, pool + 0.5],
      },
    )
  }
  return nodes
}

function gardens(ctx: BuildContext) {
  const { night } = ctx.params
  const nodes: Node[] = []
  function tree(id: string, at: Point, height: number, spread: number) {
    nodes.push(mount(ctx, id, canopy, at, { height, spread, crowns: 7, tone: night ? 1 : 0 }, { seed: ctx.seedFor(id) }))
  }
  function flower(id: string, at: Point) {
    nodes.push(mount(ctx, id, blossom, at, { stem: 12, petal: 3, reach: 6, full: 1, tone: night ? 2 : 0 }))
  }
  for (const side of [-1, 1]) {
    const id = side < 0 ? "west" : "east"
    tree(id + "-tree-96", [side * 68, lower, 96], 31, 10)
    tree(id + "-tree-184", [side * 71, lower, 184], 36, 12)
    tree(id + "-tree-208", [side * 57, lower, 208], 23, 8)
    for (const [x, z] of [[30, 86], [53, 109], [54, 164], [34, 190]])
      flower(id + "-blossom-" + z, [side * x, lower, z])
  }
  tree("scope-maple", [173, wingLevel, 131], 32, 10)
  tree("scope-pine", [120, wingLevel, 181], 25, 8)
  flower("scope-flower", [169, wingLevel, 178])
  flower("scope-bud", [119, wingLevel, 132])
  tree("forum-maple", [-189, wingLevel, 188], 31, 9)
  flower("forum-bud", [-192, wingLevel, 133])
  return nodes
}

export default defineBuilding({
  name: "暮星观象殿 · 几何塑形与奇幻展廊",
  environment: "ink",
  params: { night: 0, reach: 96, dragon: 1 },
  normalize({ night, reach, dragon }) {
    return { night: +!!night, reach: Math.min(115, Math.max(54, Math.round(reach))), dragon: +!!dragon }
  },
  cameras: [
    {
      id: "grand", name: "暮星全景", rect: [0, 0, 0.58, 1],
      eye: [135, 355, 665], target: [-18, 76, 12], fov: 45,
    },
    {
      id: "dragon", name: "盘龙星塔", rect: [0.58, 0, 0.42, 0.48],
      eye: [158, 21, 128], target: [115, 94, -1], fov: 76,
    },
    {
      id: "inner", name: "天光入殿", rect: [0.58, 0.48, 0.42, 0.52],
      eye: [hallX + 0.5, hallLevel + 20, hallZ + 42.5], target: [hallX + 0.5, hallLevel + 31, hallZ + 0.5], fov: 76,
    },
  ],
  palette: stone,
  fills: {
    sunburst: { name: "三十二芒日轮", preview: "gold", apply: corona },
    wake: {
      name: "龙尾掠水", preview: "foam",
      apply({ local: [x, y, z], random }) {
        const r = Math.hypot(0.72 * x, z) + 0.5 * Math.sin(x)
        if (y > 0) {
          if (Math.abs(z) < 1 || r > 5 || random() < 0.48) return
          return random(1) < 0.16 ? "alabaster" : "foam"
        }
        if (r < 3 || Math.abs(r - 5) < 0.55) return "foam"
        if (r < 6 || (Math.abs(r - 9) < 0.65 && random() > 0.35)) return "shoal"
      },
    },
    spill: {
      name: "玉泉入池", preview: "foam",
      apply({ local }) {
        const x = Math.abs(Math.floor(local[0])), y = Math.floor(local[1]) - lower
        const bank = x - pondRadius, edge = Math.abs(Math.floor(local[2]) - pool) === 2
        const top = x >= lip - 2 ? 2 : bank > 3 ? 1 : 0
        if (edge) return bank >= 2 && y >= 0 && y <= top ? (y === top ? "gold" : "jade") : undefined
        if (x === lip) return y === 2 ? "sea" : undefined
        if (y >= (bank <= 0 ? -2 : 0) && y <= top) return y === top || bank < 0 ? "foam" : "sea"
      },
    },
  },
  build(ctx) {
    const { night, dragon } = ctx.params
    const nodes: Node[] = [
      ctx.place("lake", lake),
      ctx.place("precinct", terrace, { params: { night } }),
      ctx.place("mountain", mountain, { params: { night }, transform: { translate: [0, 0, seraphCenter[2]] } }),
      ctx.place("spire", spire, { params: { night }, transform: { translate: spireCenter } }),
      ctx.place("bridges", bridges, { params: { night } }),
      ctx.place("hall", sanctuary, { params: { night }, transform: { translate: sanctuaryCenter } }),
      ...observatories(ctx), ...court(ctx), ...gardens(ctx), ...crown(ctx),
    ]
    for (const side of [-1, 1])
      nodes.push(ctx.place(side < 0 ? "west-gallery" : "east-gallery", gallery, {
        params: { night, side }, transform: { translate: [side * 84 + 0.5, 16, -67.5] },
      }))
    if (dragon === 1) {
      nodes.push(
        { id: "tail-wake", kind: "box", center: [0, 0, 0], size: [29, 2, 20],
          transform: { translate: [64.5, 0, -46] }, fill: "wake" },
        ctx.place("dragon", wyrm, { transform: { translate: spireCenter } }),
      )
    }
    return nodes
  },
})
