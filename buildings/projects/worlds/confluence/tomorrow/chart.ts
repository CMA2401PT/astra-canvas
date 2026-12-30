import type { Point } from "astra-canvas"

// 全部标高指脚下的位置。与外界的接驳在 west，往东一格即进入接桥平台。
export const west: Point = [-108, 9, 105]
export const book: Point = [38, 20, -58]
export const court: Point = [9, 20, 13]
export const crossing: Point = [-48, 13, 67]
export const westArc: Point = [-9, 20, -14]
export const eastArc: Point = [86, 19, -13]

export interface Islet {
  id: string
  at: Point
  radius: number
  kind: "bud" | "draft" | "study" | "garden"
  rise: number
  turn: number
}

export const sites = {
  first: { id: "prologue", at: [-80, 22, 16], radius: 22, kind: "bud", rise: 32, turn: -8 },
  second: { id: "nest", at: [-71, 39, -48], radius: 26, kind: "bud", rise: 45, turn: 11 },
  skeleton: { id: "frame", at: [-106, 29, 65], radius: 15, kind: "draft", rise: 26, turn: -20 },
  folio: { id: "folio", at: [-101, 66, -104], radius: 18, kind: "draft", rise: 39, turn: 8 },
  zenith: { id: "draft", at: [-58, 84, -155], radius: 20, kind: "draft", rise: 44, turn: 27 },
  terrace: { id: "foundry", at: [-1, 92, -184], radius: 23, kind: "draft", rise: 33, turn: -4 },
  east: { id: "return", at: [155, 38, -83], radius: 20, kind: "bud", rise: 34, turn: -18 },
  eastHigh: { id: "evening", at: [145, 54, -147], radius: 25, kind: "bud", rise: 39, turn: -20 },
  melon: { id: "melon", at: [111, 18, 31], radius: 32, kind: "garden", rise: 29, turn: 0 },
  lily: { id: "lily", at: [153, 25, -29], radius: 26, kind: "garden", rise: 33, turn: 0 },
  ferry: { id: "morning", at: [8, 5, 61], radius: 12, kind: "study", rise: 12, turn: 6 },
  lagoon: { id: "afternoon", at: [52, 4, 91], radius: 16, kind: "study", rise: 16, turn: -20 },
  cove: { id: "midnight", at: [65, 5, 20], radius: 11, kind: "study", rise: 11, turn: -18 },
} as const satisfies Record<string, Islet>

export const trail: Record<string, { width: number; span: number; path: Point[]; main?: boolean }> = {
  quay: { width: 13, span: 19, main: true, path: [west, [-94, 9, 102], [-67, 11, 83], crossing] },
  walk: { width: 13, span: 23, main: true, path: [crossing, [-31, 15, 46], [-10, 19, 22], court] },
  ascent: {
    width: 17,
    span: 24,
    main: true,
    path: [court, [25, 22, 9], [42, 27, -3], [48, 32, -16], [40, 39, -32], [38, 44, -47]],
  },
  westBranch: { width: 9, span: 21, path: [crossing, [-66, 15, 56], [-80, 19, 43], sites.first.at] },
  channel: { width: 9, span: 25, path: [sites.first.at, [-70, 26, 1], [-64, 32, -18], sites.second.at] },
  pen: { width: 7, span: 16, path: [sites.first.at, [-95, 26, 38], sites.skeleton.at] },
  ridge: { width: 9, span: 23, path: [sites.second.at, [-82, 44, -65], [-101, 55, -80], sites.folio.at] },
  ridgeTwo: { width: 9, span: 23, path: [sites.folio.at, [-79, 73, -132], sites.zenith.at] },
  ridgeThree: { width: 9, span: 26, path: [sites.zenith.at, [-27, 88, -166], sites.terrace.at] },
  balcony: { width: 11, span: 18, path: [court, [0, 20, -1], westArc, [4, 20, -36]] },
  outlet: { width: 9, span: 19, path: [[73, 20, -36], eastArc, [95, 19, 1], sites.melon.at] },
  orchard: { width: 11, span: 21, path: [sites.melon.at, [142, 23, 5], sites.lily.at] },
  botanic: { width: 9, span: 20, path: [sites.lily.at, [160, 33, -58], sites.east.at] },
  sunset: { width: 9, span: 25, path: [sites.east.at, [142, 47, -116], sites.eastHigh.at] },
  inlet: { width: 6.3, span: 12, path: [court, [21, 17, 25], [23, 12, 40], [16, 6, 50], sites.ferry.at] },
  tideline: { width: 5, span: 11, path: [sites.ferry.at, [24, 5, 69], [33, 4, 81], sites.lagoon.at] },
  pools: { width: 5, span: 11, path: [sites.lagoon.at, [69, 4, 74], [74, 5, 52], sites.cove.at] },
  vines: { width: 5, span: 12, path: [sites.cove.at, [78, 6, 21], [86, 10, 35], [96, 15, 43], sites.melon.at] },
}
