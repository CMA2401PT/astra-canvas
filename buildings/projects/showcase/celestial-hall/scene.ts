import { defineBuilding, type BuildContext, type Node, type Sample, type Point } from "astra-canvas"
import vigil, { vigilPlan } from "@/shared/landmarks/fantasy/seraph-vigil"
import wyrm from "@/shared/landmarks/fantasy/wyrm-orbit"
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
import sanctuary, { roof } from "./sanctuary/scene.ts"
import terrace, { upper, lower, wing, pool, islandRadius, pondRadius } from "./terrace/scene.ts"
import { mount, stone } from "./stone.ts"

function corona({ local }: Sample) {
  const [x, y, z] = local.map(Math.floor)
  const r = Math.hypot(x, y), a = Math.atan2(y, x)
  const beam = Math.abs(Math.sin(a * 16)) * r / 16
  const major = Math.abs(Math.sin(a * 4)) * r / 4
  const ray = Math.round(a * 16 / Math.PI)
  const end = ray % 4 === 0 ? 53 : ray % 2 === 0 ? 47 : 42
  if (Math.abs(r - 35) < 1.2 || Math.abs(r - 29) < 0.95) return "gold"
  if (r >= 28 && r <= end && beam < 0.74 + 0.036 * (end - r))
    return r > end - 2 || (major < 0.7 && !z) ? "sun" : "gold"
  if (r > 30 && r < 34 && major < 2.5) return "sun"
}

function crown(ctx: BuildContext) {
  const { night, reach, dragon } = ctx.params
  const figure = {
    pose: night ? 3 : 2, tone: night ? 2 : 0, fold: night ? 1 : 0,
    reach, sweep: -9, rise: 3, length: 77,
  }
  const { rise } = vigilPlan(figure)
  const bounds = ctx.measure(vigil, { params: figure })
  const base = upper + roof, sun = base + rise + (night ? 110 : 118)
  // 最大翼展及执剑姿势都让出后方的轮面。在天使座外另立一根铜脊承托日轮。
  const nodes: Node[] = [
    ctx.place("guardian", vigil, { params: figure, transform: { translate: [0, base - bounds.min[1], 0] } }),
    {
      id: "corona", kind: "box", center: [0.5, 0.5, 0.5], size: [107, 107, 3],
      fill: "sunburst", transform: { translate: [-12, sun, -36] },
    },
    {
      id: "stanchion", kind: "line", radius: 1.75, fill: "brass",
      points: [[0.5, base + 1.5, -49.5], [-11.5, sun - 64, -42.5], [-11.5, sun - 35, -37.5]],
    },
  ]
  for (const side of [-1, 1]) {
    const arm: Point[] = [
      [30, 76.5, -39], [50, 80, -48], [76, 88, -53], [104, 104, -55],
      [126, 127, -56], [139, 152, -56], [146, 179, -56], [146, 207, -56],
      [141, 230, -56], [131, 249, -56],
    ].map(([x,y,z]) => [0.5 + x * side, y, 0.5 + z])
    nodes.push({ id: "ecliptic-" + side, kind: "line", radius: 1.65, points: arm, smooth: true, fill: "gold" })
    // 黄道仪的外弦与内弧两端合拢，分度线从弦上垂下三枚星坠。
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
  if (dragon) {
    // 游龙以颈为原点。用最前端的龙须和天使背面的实测边界隔开整条航迹。
    const params = { radius: 9, stretch: 149, lift: 99, ring: 1, tone: 1 }
    const back = bounds.min[2]
    const flight = ctx.measure(wyrm, { params })
    const z = Math.floor(Math.min(-52, back) - flight.max[2]) - 6
    // 西臂灯珠向后伸出一枚托针，正抵双环最外侧的尾鳞下缘。
    const altitude = base + 228
    nodes.push(
      ctx.place("dragon", wyrm, { params, transform: { translate: [-70, altitude, z] } }),
      {
        id: "saddle", kind: "line", radius: 1.2, fill: "gold",
        points: [[-130.5, 249.5, -55.5], [-130.5, 253.5, z + 15.5], [-130.5, altitude - 44.5, z + 15.5]],
      },
    )
  }
  return nodes
}

function observatories(ctx: BuildContext) {
  // 圆厅和柱廊的台面相接。星轨仪位于西台的东南角，从水庭能看见完整的星环。
  const options = { radius: 24, height: 25, tone: 1, glass: 1 }
  const porch = { bays: 6, rows: 2, cell: 0, height: 13, tone: 1 }
  const step = (rotundaPlan(options).depth + porticoPlan(porch).depth) / 2
  const west = -wing - 8
  return [
    mount(ctx, "rotunda", rotunda, [west, upper, 1], options),
    mount(ctx, "portico", portico, [west, upper, 1 + step], porch),
    mount(ctx, "orrery", orbit, [-wing + 25, upper, 29], { radius: 12, tilt: 38, stars: 7, tone: 0 }),
    mount(ctx, "refractor", scope, [wing - 7, upper, 23], { length: 51, angle: 37, radius: 9, tone: 0 }, { rotate: -90 }),
    mount(ctx, "dragon-lamp", coil, [wing + 19, upper, -2], { radius: 8, turns: 2, tone: ctx.params.night ? 1 : 2 }),
  ]
}

function court(ctx: BuildContext) {
  const { night } = ctx.params
  const fountain = { radius: 17, length: 27, height: 34, tone: 1 }
  const lip = pondRadius + 5
  const axis = lip + waterPlan(fountain).b
  const lily = { rise: 12, twist: 120 }
  // 径向按外池石底放缩。竖向 0.84 能保住单格厚的地面、圈梁和八道门楣。
  const k = 2 * islandRadius / ctx.measure(lotus, { params: lily }).size[0]
  const nodes: Node[] = [
    mount(ctx, "lotus", lotus, [0.5, lower - 4, pool + 0.5], lily, { scale: [k, 0.84, k] }),
    mount(ctx, "gate", gate, [0, lower, 195], { width: 17, height: 21, fold: 2, glass: 0, tone: night ? 2 : 0 }),
  ]
  for (const side of [-1, 1]) {
    const id = side < 0 ? "west" : "east"
    // 构件的 +Z 是跌水下游。旋转后补半格轴心的偏移，接三格宽的溢水口。
    nodes.push(
      mount(ctx, id + "-court", waterCourt, [side * axis + (side > 0 ? 1 : 0), lower, pool + (side < 0 ? 1 : 0)], fountain, {
        rotate: -side * 90,
      }),
      {
        id: id + "-cascade", kind: "box", fill: "spill", size: [7, 5, 3],
        center: [0.5 + side * (lip - 3), lower + 0.5, pool + 0.5],
      },
      ctx.place(id + "-gallery", gallery, {
        params: { night, side }, transform: { rotate: -side * 90, translate: [side * 94 + 0.5, lower, pool + 0.5] },
      }),
    )
    for (const [x, z, height, spread] of [[118, 84, 34, 11], [111, 145, 28, 7], [66, 184, 33, 12]]) {
      nodes.push(mount(ctx, id + "-tree-" + z, canopy, [side * x, lower, z],
        { height, spread, crowns: 7, tone: night ? 1 : 0 }, { seed: ctx.seedFor("tree-" + z) }))
    }
    for (const [x, z] of [[35, 63], [64, 86], [64, 155], [38, 181], [45, 201]]) {
      nodes.push(mount(ctx, id + "-blossom-" + z, blossom, [side * x, lower, z], {
        stem: 13, petal: 4, reach: 7, full: 1, tone: night ? 2 : 0,
      }))
    }
  }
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
      id: "grand", name: "暮星巡天", rect: [0, 0, 0.57, 1], eye: [171, 350, 470], target: [9, 128, 50],
      fov: 52,
    },
    {
      id: "observatory", name: "隔水观星", rect: [0.57, 0, 0.43, 0.4],
      eye: [40, 131, 194], target: [5, 1, 57], fov: 63,
    },
    {
      id: "inner", name: "天光入殿", rect: [0.57, 0.4, 0.43, 0.6],
      eye: [0.5, 27, 44.5], target: [0.5, 35, 0.5], fov: 84,
    },
  ],
  palette: stone,
  fills: {
    sunburst: { name: "三十二芒日轮", preview: "gold", apply: corona },
    spill: {
      name: "玉泉入池", preview: "foam",
      apply({ local }) {
        const bank = Math.abs(Math.floor(local[0])) - pondRadius, y = Math.floor(local[1]) - lower
        if (bank >= 5) return y === 2 ? "sea" : undefined
        const top = bank >= 3 ? 2 : bank === 2 ? 1 : 0
        if (y >= (bank === -1 ? -2 : 0) && y <= top) return y === top ? "foam" : "sea"
      },
    },
  },
  build(ctx) {
    const { night } = ctx.params
    return [
      ctx.place("precinct", terrace, { params: { night } }),
      ctx.place("hall", sanctuary, { params: { night }, transform: { translate: [0, upper, 0] } }),
      ...observatories(ctx), ...court(ctx), ...crown(ctx),
    ]
  },
})
