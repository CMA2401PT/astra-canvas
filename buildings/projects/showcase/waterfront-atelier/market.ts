import type { BuildContext, Node, Palette, Sample, Transform } from "astra-canvas"
import hall, { hallPlan } from "@/shared/architecture/chinese/jade-hall"
import villa, { housePlan } from "@/shared/architecture/chinese/jin-house"
import gate, { paifangPlan } from "@/shared/parts/chinese/arc-paifang"
import loft, { loftPlan } from "@/shared/architecture/chinese/akane-loft"
import stageHouse from "@/shared/architecture/chinese/arc-zither"
import lamp from "@/shared/props/lighting/paradise-lamp"
import beacon, { beaconPlan } from "@/shared/props/lighting/haru-beacon"
import { deck, deckZ, northward, quay, stage, stageX, stageZ, wharfX } from "./plan.ts"

export const silks: Palette = {
  petal: { name: "河灯花瓣", color: "#f27c54", shape: "slab" },
  wick: { name: "蜡心", color: "#ffcb65", glow: 0.95 },
  red: { name: "绛纱", color: "#ce452a", glow: 0.21 },
  silk: { name: "缃帛", color: "#ffe4ad" },
  teal: { name: "海青", color: "#266f72" },
  cord: { name: "灯索", color: "#825336", shape: "fence" },
  shelf: { name: "摊案", color: "#9c5b34", pattern: "plank" },
  orange: { name: "金橘", color: "#f19c31", shape: "slab" },
  fruit: { name: "青梅", color: "#95ae46", shape: "slab" },
}

export function stall({ local, params: { red } }: Sample) {
  const [u, y, z] = local.map(Math.floor),
    x = Math.abs(u)
  const top = 7 - Math.max(0, z)
  if (y === top || (y === top - 1 && z === 3)) return (u + 4) % 4 < 2 ? "silk" : red ? "red" : "teal"
  if (y > top) return
  if (x === 3 && Math.abs(z) === 1) return "wood"
  if (x < 3 && z === 1 && y <= 2) return y === 2 ? ((u + red) % 2 ? "orange" : "fruit") : "shelf"
  if (x === 2 && z === 2 && y === top - 1) return "lamp"
  if (z === -1 && x <= 3) {
    if (y === 3) return "shelf"
    if (y === 4 && x % 2 === 0) return red ? "red" : "teal"
  }
}

// 灯索两端各落到一根码头桩，跨中略垂，逐格补齐折处。
export function stringLights({ local, params: { half, lift = 0 } }: Sample) {
  const [x, y] = local.map(Math.floor)
  const line = (t: number) => 8 + lift + Math.round(3 * (t / half) ** 2)
  const h = line(x)
  if (Math.abs(x) === half) return y <= h ? "wood" : y === h + 1 ? "gilt" : "lamp"
  if (y === h || y === line(x + 1)) return "cord"
  if (x % 4 || Math.abs(x) >= half - 1) return
  if (y === h - 1 || y === h - 4) return "gilt"
  if (y === h - 2 || y === h - 3) return (x % 8 === 0) === (y === h - 2) ? "lamp" : "red"
}

// 四瓣荷灯浮在水面上一格，夜市的暖色一直延伸到船边。
export function votive({ local }: Sample) {
  const [x, , z] = local.map(Math.floor)
  const radius = Math.abs(x) + Math.abs(z)
  if (radius === 1) return "petal"
  if (!radius) return "wick"
}

export function market({ place, measure, params: { tone }, seedFor }: BuildContext) {
  const parts: Node[] = []
  const y = quay + 1
  const academy = { bays: 5, rows: 3, spacing: 5, centerBay: 9 }
  const [{ depth }] = hallPlan(academy)
  const arch = { span: 14, side: 9, height: 16, tone }
  const entry = paifangPlan(arch)
  const inn = { width: 15, depth: 13, floors: 4, tone, ivy: 1 }
  const seed = seedFor("inn")
  const { front } = loftPlan(seed, inn)
  parts.push(
    place("academy", hall, { params: academy, transform: northward(48, y, 31 + (depth - 1) / 2) }),
    place("paifang", gate, { params: arch, transform: { translate: [0, y, 49 + (entry.depth - 1) / 2] } }),
    place("inn", loft, { seed, params: inn, transform: { translate: [-86, y, 59 - front] } }),
    place("music", stageHouse, {
      params: { width: stage.width, depth: stage.depth, height: stage.h, tone },
      transform: northward(stageX, y, stageZ),
    }),
  )
  // 茶楼向南临河，绸铺向北对着灯市，东厢朝西，留出书院一侧的游巷。
  function shop(
    id: string,
    width: number,
    depth: number,
    form: number,
    floors: number,
    kind: number,
    facing: (front: number) => Transform,
  ) {
    const seed = seedFor(id)
    const params = { width, depth, form, floors, kind, tone: kind === 2 ? tone : 1 - tone }
    const lot = housePlan(seed, params)
    parts.push(place(id, villa, { params, seed, transform: facing(lot.front) }))
  }
  shop("tea", 33, 23, 3, 2, 2, (front) => ({ translate: [-68, y, -26 - front] }))
  shop("silk", 29, 23, 2, 1, 1, (front) => northward(-40, y, 45 + front))
  shop("books", 25, 19, 0, 1, 1, (front) => ({ rotate: -90, translate: [82 + front, y, 47] }))
  const tower = { width: 9, height: 6, tone }
  const { r } = beaconPlan(tower)
  for (const s of [-1, 1]) {
    parts.push(
      place("square-lamp-" + s, beacon, {
        params: tower,
        transform: { translate: [(entry.b + r - 1) * s, y, 39] },
      }),
    )
  }
  const bottom = measure(lamp).min[1]
  for (const [x, z] of [
    [-10, 31],
    [10, 31],
    [10, -29],
    [-10, -29],
    [-13, 59],
    [13, 59],
    [-53, 21],
    [-88, 21],
    [53, 20],
    [71, 21],
    [53, -20],
    [71, -20],
    [-47, -25],
    [-87, -25],
    [-69, 40],
    [-57, 41],
    [29, 34],
    [67, 34],
    [75, 40],
    [75, 54],
    [-18, -53],
    [18, -53],
    [58, -37],
    [82, -37],
  ]) {
    parts.push(place("lantern-" + x + "-" + z, lamp, { transform: { translate: [x, y - bottom, z] } }))
  }
  for (const [x, z, red] of [
    [-86, 29, 1],
    [-74, 29, 0],
    [-60, 31, 1],
    [-48, 31, 0],
    [91, 32, 1],
    [-38, -27, 1],
    [-25, -27, 0],
  ]) {
    parts.push({
      id: "awning-" + x + "-" + z,
      kind: "box",
      fill: "stall",
      params: { red },
      size: [9, 8, 6],
      center: [0.5, 4, 1],
      transform: z > 0 ? northward(x, y, z) : { translate: [x, y, z] },
    })
  }
  for (const [x, z, half] of [
    [-73, 23, 17],
    [-33, -19, 18],
    [32, 20, 17],
    [86, -20, 11],
    [83, 23, 8],
    [0, 65, 18],
    [-46, 66, 11],
    [-87, 66, 12],
  ]) {
    parts.push({
      id: "festoon-" + x + "-" + z,
      kind: "box",
      fill: "festoon",
      params: { half },
      size: [2 * half + 1, 14, 1],
      center: [0.5, 7, 0.5],
      transform: { translate: [x, y, z] },
    })
  }
  parts.push({
    id: "river-lights",
    kind: "box",
    fill: "festoon",
    params: { half: 19, lift: 10 },
    size: [39, 24, 1],
    center: [0.5, 12, 0.5],
    transform: { rotate: 90, translate: [51, y, 1] },
  })
  for (const offset of [-8, -2, 2, 8]) {
    for (const [i, fill] of ["gilt", "wick", "red"].entries()) {
      parts.push({
        id: "pier-light-" + offset + "-" + i,
        kind: "box",
        fill,
        size: [1, 1, 1],
        center: [wharfX + offset + 0.5, quay + deck.canopy - 2.5 + i, deckZ + deck.front + 0.5],
      })
    }
  }
  for (const [x, z] of [
    [14, -8],
    [25, -2],
    [48, 2],
    [-77, 9],
    [-45, 6],
    [-17, 2],
    [77, -3],
  ]) {
    parts.push({
      id: "water-light-" + x,
      kind: "box",
      fill: "votive",
      size: [3, 1, 3],
      center: [0.5, 0.5, 0.5],
      transform: { translate: [x, 1, z] },
    })
  }
  return parts
}
