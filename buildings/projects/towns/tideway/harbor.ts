import { road, type BuildContext, type Fills, type Node, type Point } from "astra-canvas"
import { Joinery } from "@/shared/lib/joinery.ts"
import arcade from "@/shared/architecture/folk/harbor-arcade"
import pergola from "@/shared/parts/special/quay-pergola"
import beaconTower from "@/shared/props/lighting/haru-beacon"
import boat from "@/shared/props/decor/sampan"

export const harborFills: Fills = {
  crossing: {
    name: "滨海有轨电车道",
    preview: "asphalt",
    apply({ road: r, along }) {
      const a = Math.abs(r?.offset ?? 0)
      if (a > 4) return "slate"
      if (a > 2 && a < 3) return "silver"
      if (a < 2 && Math.floor(along) % 3 === 0) return "wood"
      return "asphalt"
    },
  },
  bridge: {
    name: "跨渠石拱桥",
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
    name: "铸铁双头港灯",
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
}

export function buildHarborWorks(ctx: BuildContext, edge: number): Node[] {
  const { place, seedFor, random } = ctx
  const j = new Joinery()
  const nodes: Node[] = []

  // 三叠台地砌石挡土护墙与压顶栏杆
  j.span("retaining-upper", "slate", [-edge + 6, 6, -38], [edge - 6, 12, -37])
  j.span("retaining-upper-cap", "limestone", [-edge + 6, 13, -38], [edge - 6, 13, -38])
  j.span("retaining-mid-w", "slate", [-edge + 6, 0, 19], [12, 6, 20])
  j.span("retaining-mid-w-cap", "limestone", [-edge + 6, 7, 19], [12, 7, 19])
  j.span("retaining-mid-e", "slate", [34, 0, 19], [edge - 6, 6, 20])
  j.span("retaining-mid-e-cap", "limestone", [34, 7, 19], [edge - 6, 7, 19])

  // 连接三层街市的石阶与石栏（整数踏面深度，确保柱头逐格精准命中）
  for (const [idx, [x, y, z]] of [
    [-14, 6, -32],
    [-55, 0, 25],
    [2, 0, 25],
    [44, 0, 25],
    [93, 0, 25],
  ].entries()) {
    j.stairFlight("stairs-" + idx, {
      at: [x, y, z],
      width: 12,
      rise: 6,
      run: 6,
      rotate: 180,
      treadFill: "marble",
      cheekFill: "limestone",
      railFill: "brass",
    })
  }

  // 运河双石拱桥
  for (const z of [32, 62]) {
    nodes.push({
      id: "cross-" + z,
      kind: "box",
      fill: "bridge",
      size: [24, 10, 12],
      center: [0, -2, 0],
      transform: { translate: [23, 1, z] },
    })
  }

  // 有轨电车线与上中城横街
  nodes.push(
    road(
      "tram",
      [
        [-edge + 8, 1, 67],
        [-43, 1, 67],
        [-13, 1, 67],
        [23, 2, 62],
        [edge - 8, 1, 61],
      ],
      { width: 10, fill: "crossing" },
    ),
    road(
      "ridge-road",
      [
        [-edge + 8, 13, -43],
        [edge - 8, 13, -43],
      ],
      { width: 8, fill: "asphalt" },
    ),
    road(
      "mid-road",
      [
        [-edge + 8, 7, 14],
        [edge - 8, 7, 14],
      ],
      { width: 8, fill: "asphalt" },
    ),
  )

  // 运河两岸石券骑楼
  nodes.push(
    place("canal-arcade-west", arcade, {
      seed: seedFor("canal-arcade-west"),
      params: { bays: 4, baySpan: 6, floors: 2, depth: 14, tone: 0 },
      transform: { translate: [4, 1, 44], rotate: 90 },
    }),
    place("canal-arcade-east", arcade, {
      seed: seedFor("canal-arcade-east"),
      params: { bays: 3, baySpan: 6, floors: 2, depth: 12, tone: 1 },
      transform: { translate: [41, 1, 47], rotate: -90 },
    }),
  )

  // 滨海防波石堤与港嘴航标灯塔
  const molePoints: Point[] = [
    [edge - 14, -1, 68],
    [edge - 18, -1, 86],
    [edge - 34, -1, 98],
    [edge - 58, -1, 103],
  ]
  nodes.push({
    id: "breakwater-core",
    kind: "line",
    points: molePoints,
    radius: 3.6,
    smooth: true,
    fill: "slate",
  })
  nodes.push({
    id: "breakwater-walk",
    kind: "line",
    points: molePoints.map(([mx, , mz]): Point => [mx, 1.2, mz]),
    radius: 2.2,
    smooth: true,
    fill: "limestone",
  })
  const [lx, , lz] = molePoints[molePoints.length - 1]
  j.add({
    id: "lighthouse-plinth",
    kind: "cylinder",
    center: [lx, -1.5, lz],
    radius: 6.5,
    topRadius: 5.2,
    height: 9,
    fill: "slate",
  })
  j.add({
    id: "lighthouse-shaft",
    kind: "cylinder",
    center: [lx, 9, lz],
    radius: 4.2,
    topRadius: 3.2,
    height: 12,
    fill: "porcelain",
  })
  j.add({
    id: "lighthouse-band",
    kind: "cylinder",
    center: [lx, 10, lz],
    radius: 3.9,
    topRadius: 3.6,
    height: 3,
    fill: "clay",
  })
  nodes.push(
    place("lighthouse-lantern", beaconTower, {
      params: { width: 9, height: 6, tone: 1 },
      transform: { translate: [lx, 15, lz] },
    }),
  )

  // 木栈桥、晴棚早市水台与停泊乌篷舢板
  for (const [x, z] of [
    [-86, 77],
    [-34, 77],
    [68, 68],
  ]) {
    j.span("jetty-" + x, "oak", [x - 4, -1, z], [x + 4, 0, z + 17])
    for (const i of [-4, 4]) {
      for (const k of [3, 10, 16]) {
        j.span(`pile-${x}-${i}-${k}`, "wood", [x + i, -7, z + k], [x + i, 1, z + k])
      }
    }
  }

  for (const [idx, [x, z, bays, tone]] of [
    [-64, 73, 2, 0],
    [-14, 73, 2, 1],
    [54, 64, 1, 2],
    [86, 64, 1, 0],
  ].entries()) {
    nodes.push(
      place("market-pergola-" + idx, pergola, {
        seed: seedFor("pergola-" + idx),
        params: { bays, stilts: 1, height: 7, shade: 1, tone },
        transform: { translate: [x, 0, z] },
      }),
    )
  }

  // 铸铁岸灯
  for (let x = -edge + 12; x < edge - 10; x += 18) {
    if (x > 9 && x < 37) continue
    const z = x < 13 ? 75 : 66
    nodes.push({
      id: "lamp-" + x,
      kind: "box",
      size: [5, 8, 1],
      center: [0.5, 4, 0.5],
      fill: "lamp",
      transform: { translate: [x, 1, z] },
    })
  }

  // 港内乌篷船队（采用正交停泊角，确保细桅杆与灯钩零采样警告）
  for (const [idx, [x, z, r]] of [
    [-98, 96, 0],
    [-58, 88, 180],
    [-18, 95, 0],
    [23, 84, 90],
    [48, 82, 180],
    [94, 86, 0],
  ].entries()) {
    const jitter = Math.round((random("boat-j-" + idx) - 0.5) * 2)
    nodes.push(
      place("boat-" + idx, boat, {
        seed: seedFor("boat-" + idx),
        transform: { translate: [x, -1, z + jitter], rotate: r },
      }),
    )
  }

  return [...j.parts, ...nodes]
}
