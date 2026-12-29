import { defineBuilding, road, type Node, type Point } from "astra-canvas"
import block, { blockPlan } from "@/shared/architecture/modern/city-block"
import house from "@/shared/architecture/modern/city-house"
import boat from "@/shared/props/decor/sampan"
import tree from "@/shared/nature/trees/cloud-tree"

export default defineBuilding({
  name: "潮生埠",
  environment: "ink",
  seed: 321,
  params: { peak: 15, interiors: 1, signs: 1, stage: 3 },
  catalog: { house, block, tree },
  cameras: [
    {
      id: "harbor",
      name: "沿港全景",
      eye: [130, 181, 365],
      target: [0, 42, 0],
      ortho: 242,
      fitAspect: 1.38,
      fov: 38,
      avoidPanels: true,
      rect: [0, 0, 0.68, 1],
    },
    {
      id: "quay",
      name: "石桥和早市",
      eye: [81, 42, 164],
      target: [10, 22, 31],
      ortho: 112,
      fitAspect: 1.53,
      fov: 42,
      rect: [0.68, 0, 0.32, 0.5],
    },
    {
      id: "street",
      name: "沿街店面",
      eye: [-12, 13, 93],
      target: [-52, 14, 36],
      fov: 48,
      rect: [0.68, 0.5, 0.32, 0.5],
    },
  ],
  fills: {
    quay: {
      name: "砌石驳岸与铺地",
      preview: "silver",
      apply({ local, params: { left, right, back, front, level }, random }) {
        const [x, y, z] = local.map(Math.floor)
        const edge = Math.min(x - left, right - 1 - x, z - back, front - 1 - z)
        if (y === level) {
          if (edge === 0) return "limestone"
          if (edge === 1) return "slate"
          return x % 9 === 0 || z % 9 === 0 ? "silver" : "marble"
        }
        if (!edge) {
          if (y === level - 1) return "graphite"
          if (x % 9 === 0 && z === front - 1) return "wood"
          if (y < -2 && random() < 0.24) return "moss"
        }
        return random() < 0.12 ? "rock" : "slate"
      },
    },
    steps: {
      name: "石阶与扶手",
      preview: "marble",
      apply({ local: [x, y, z] }) {
        const h = 5 - Math.floor(z)
        if (Math.abs(x) > 6) return y < h + 1 ? "slate" : y < h + 2 ? "limestone" : undefined
        if (y < h + 1) return y < h ? "slate" : "marble"
      },
    },
    crossing: {
      name: "电车道",
      preview: "asphalt",
      apply({ road, along }) {
        const a = Math.abs(road?.offset ?? 0)
        if (a > 4) return "slate"
        if (a > 2 && a < 3) return "silver"
        if (a < 2 && Math.floor(along) % 3 === 0) return "wood"
        return "asphalt"
      },
    },
    bridge: {
      name: "石拱桥",
      preview: "limestone",
      apply({ local: [u, v, w] }) {
        const r = Math.abs(u),
          y = Math.floor(v)
        const side = Math.abs(w) > 4
        if (y > 0)
          return side && r < 12
            ? Math.floor(r) % 5 === 1
              ? "brass"
              : y === 1
                ? "lattice"
                : undefined
            : undefined
        if (!y) return side ? "limestone" : Math.abs(w) < 3 ? "oak" : "wood"
        const a = Math.floor(-1 - (r * r) / 24)
        if (y < a) return
        return side && y === a ? "limestone" : "slate"
      },
    },
    lamp: {
      name: "双头路灯",
      preview: "brass",
      apply({ local: [u, v, w] }) {
        const x = Math.floor(u),
          z = Math.floor(w),
          y = Math.floor(v)
        if (!x && !z) return y === 0 || y === 7 ? "brass" : "lattice"
        if (y === 7 && !z) return "graphite"
        if (Math.abs(x) === 2 && !z && y >= 4) return y === 4 ? "brass" : "lantern"
      },
    },
    sea: {
      name: "潮汐",
      preview: "ocean",
      apply({ local: [x, y, z], random }) {
        if (y < -5) return Math.sin(z * 0.5 + x * 0.09) + random() > 0.98 ? "lagoon" : "ocean"
        return "water"
      },
    },
    canopy: {
      name: "市集棚架",
      preview: "clay",
      apply({ local: [x, y, z], params: { color } }) {
        const h = 6 - Math.floor(Math.abs(z) * 0.6)
        if (Math.floor(y) === h) return Math.floor((x + 6) / 2) % 2 ? "porcelain" : color ? "clay" : "patina"
        if (Math.abs(x) > 4 && Math.abs(z) > 2 && y < h) return "baluster"
        if (Math.abs(z) < 2 && Math.abs(x) < 4 && y < 2)
          return y < 1 ? "wood" : Math.floor(x) % 3 ? "leaves" : "lantern"
      },
    },
  },
  palette: { leaves: { name: "摊上青蔬", color: "#80ad49", pattern: "leaf" } },
  build({ place, params, seedFor, random }) {
    const nodes: Node[] = [],
      streets: Node[] = []
    const doors: Point[] = []
    const { peak, interiors, stage, signs } = params
    let extent = 114
    // 运河与山阶的中线彼此错开。楼群从街口向两侧展开，地台跟着实际街宽延伸。
    function street(
      id: string,
      count: number,
      level: number,
      z: number,
      edge: number,
      direction: number,
      high: number,
      theme: number,
      depth: number,
    ) {
      const seed = seedFor(id),
        p = { count, rhythm: 0, peak: high, theme, depth, signs, stage, interiors }
      const { width, lots } = blockPlan(seed, p)
      const x = edge + Math.floor((direction * width) / 2)
      extent = Math.ceil(Math.max(extent, Math.abs(x) + width / 2 + 7))
      for (const lot of lots) doors.push([x + lot.x, level, z + lot.params.depth / 2])
      streets.push(place(id, block, { seed, params: p, transform: { translate: [x, level, z] } }))
    }
    street("ridge", 5, 12, -70, -7, 0, peak, 0, 40)
    street("kiln", 2, 6, -10, -28, -1, 7, 2, 36)
    street("exchange", 3, 6, -10, 0, 1, 10, 1, 38)
    street("market", 3, 0, 43, 5, -1, 5, 0, 34)
    street("pier", 2, 0, 39, 40, 1, 6, 2, 30)
    const edge = extent
    function box(id: string, fill: string, start: Point, end: Point, p: Record<string, number> = {}) {
      const [x, y, z] = start,
        [a, b, c] = end
      nodes.push({
        kind: "box",
        id,
        fill,
        params: p,
        size: [a - x, b - y, c - z],
        center: [(a + x) / 2, (b + y) / 2, (c + z) / 2],
      })
    }
    function platform(id: string, left: number, right: number, back: number, front: number, level: number) {
      box(id, "quay", [left, -7, back], [right, level + 1, front], { left, right, back, front, level })
    }
    platform("summit", -edge, edge, -99, -38, 12)
    platform("high", -edge, edge, -38, 19, 6)
    platform("west", -edge, 13, 19, 78, 0)
    platform("east", 33, edge, 19, 68, 0)
    box("inlet", "sea", [13, -7, 19], [33, -2, 78])
    box("inner", "sea", [33, -7, 68], [edge, -2, 78])
    box("bay", "sea", [-edge, -7, 78], [edge, -2, 110])
    for (const [x, y, z] of [
      [-14, 6, -38],
      [-55, 0, 19],
      [4, 0, 19],
      [42, 0, 19],
      [93, 0, 19],
    ]) {
      nodes.push({
        id: "stairs-" + x,
        kind: "box",
        size: [16, 8, 6],
        center: [0, 4, 3],
        fill: "steps",
        transform: { translate: [x, y, z] },
      })
    }
    for (const z of [32, 62])
      nodes.push({
        id: "cross-" + z,
        kind: "box",
        fill: "bridge",
        size: [24, 10, 12],
        center: [0, -2, 0],
        transform: { translate: [23, 0, z] },
      })
    nodes.push(
      road(
        "tram",
        [
          [-edge + 6, 1, 67],
          [-43, 1, 67],
          [-13, 1, 67],
          [21, 1, 62],
          [edge - 6, 1, 61],
        ],
        { width: 10, fill: "crossing" },
      ),
    )
    for (const [id, y, z] of [
      ["ridge-road", 13, -43],
      ["mid-road", 7, 14],
    ] as const)
      nodes.push(
        road(
          id,
          [
            [-edge + 5, y, z],
            [edge - 5, y, z],
          ],
          { width: 8, fill: "asphalt" },
        ),
      )
    const plant = (id: string, x: number, y: number, z: number, h: number) => {
      if (doors.some(([u, v, w]) => v === y - 1 && Math.abs(u - x) < 4 && Math.abs(w - z) < 7)) return
      nodes.push(
        place(id, tree, {
          seed: seedFor(id),
          params: { height: h, width: h - 3, blossom: +(random(id) < 0.28) },
          transform: { translate: [x, y, z] },
        }),
      )
    }
    for (const x of [-edge + 4, -23, -4, edge - 5]) plant("elm-" + x, x, 7, -20, 21)
    for (const [z, y] of [
      [-48, 13],
      [9, 7],
      [73, 1],
    ]) {
      for (let x = -edge + 9; x < edge - 5; x += 22) {
        if (z === 73 && x >= 9) break
        if (z !== -48 && Math.abs(x + 14) < 11) continue
        plant("tree-" + z + "-" + x, x, y, z, 13 + Math.round(7 * random(x)))
      }
    }
    for (const [x, z] of [
      [8, 40],
      [7, 55],
      [37, 47],
      [42, 67],
      [101, 66],
      [-edge + 3, 49],
      [edge - 5, 47],
    ])
      plant("bank-" + x, x, 1, z, 17)
    for (let x = -edge + 8; x < edge - 3; x += 17) {
      if (x > 11 && x < 35) continue
      const z = x < 13 ? 73 : 66
      nodes.push({
        id: "lamp-" + x,
        kind: "box",
        size: [5, 8, 1],
        center: [0.5, 4, 0.5],
        fill: "lamp",
        transform: { translate: [x, 1, z] },
      })
    }
    for (const [x, z] of [
      [-85, 75],
      [-34, 75],
      [71, 67],
    ]) {
      box("jetty-" + x, "oak", [x - 5, -2, z], [x + 5, 0, z + 18])
      for (const i of [-5, 4])
        for (const j of [3, 10, 17])
          box("pier-" + x + "-" + i + "-" + j, "wood", [x + i, -7, z + j], [x + i + 1, 1, z + j + 1])
    }
    for (const [x, z] of [
      [-71, 78],
      [-55, 78],
      [-18, 78],
      [-2, 78],
      [57, 72],
      [87, 72],
    ]) {
      box("plinth-" + x, "oak", [x - 6, -2, z - 6], [x + 6, 1, z + 2])
      nodes.push({
        id: "stall-" + x,
        kind: "box",
        fill: "canopy",
        params: { color: +(random("stall/" + x) < 0.5) },
        size: [12, 7, 8],
        center: [0, 3.5, 0],
        transform: { translate: [x, 1, z - 2] },
      })
    }
    for (const [x, z, r] of [
      [-99, 98, 0],
      [-59, 86, 180],
      [-17, 96, 0],
      [23, 83, 90],
      [52, 79, 180],
      [96, 92, 0],
    ]) {
      nodes.push(
        place("boat-" + x, boat, {
          seed: seedFor("boat-" + x),
          transform: { translate: [x, -2, z], rotate: r },
        }),
      )
    }
    return [...nodes, ...streets]
  },
})
