import { defineBuilding, rasterize, type BuildContext, type Node, type Sample } from "astra-canvas"
import bridge from "@/shared/parts/chinese/jade-bridge"
import promenade from "@/shared/parts/stone-arch/arc-promenade"
import grille from "@/shared/parts/stone-arch/arc-grille"
import quayHouse from "@/shared/architecture/folk/quay-house"
import pergola from "@/shared/parts/special/quay-pergola"
import sampan from "@/shared/props/decor/sampan"
import {
  across,
  bed,
  crossing,
  deckZ,
  east,
  flowers,
  lock,
  northward,
  quay,
  shade,
  west,
  wharf,
  wharfX,
  wharfZ,
} from "./plan.ts"

export function waterway({ params: { tone, lift }, place, measure, seedFor }: BuildContext) {
  const parts: Node[] = [
    place("crossing", bridge, { params: { bays: crossing.frame.bays }, transform: across(0, quay) }),
    place("flower-bridge", promenade, { params: { ...flowers, tone }, transform: across(east, quay) }),
    place("sluice", grille, { params: { ...lock, lift, tone: 1 - tone }, transform: across(west, bed + 1) }),
    place("wharf", quayHouse, {
      params: { ...wharf, tone: 1 - tone },
      transform: { translate: [wharfX, bed + 1, wharfZ] },
    }),
    place("pergola", pergola, {
      params: { ...shade, tone: 1 - tone },
      transform: { translate: [wharfX, bed + 1, deckZ] },
    }),
  ]
  const waterline = measure(sampan).min[1] + 1
  for (const [x, z, canopy] of [
    [-62, 3, 1],
    [31, 6, 2],
    [88, 6, 1],
  ]) {
    const id = "boat-" + x
    parts.push(
      place(id, sampan, {
        seed: seedFor(id),
        params: { canopy },
        transform: canopy === 2 ? northward(x, -waterline, z) : { translate: [x, -waterline, z] },
      }),
    )
  }
  return parts
}

// 只采样一次涉水的部件，按实际船底、桩脚与闸槽排水，避免把桥券的空洞也挖走。
// 以填充参数为键，水道尺寸、种子或闸高改变后重新取样。
const profiles = new WeakMap<Sample["params"], Set<string>>()
export function occupied(p: Sample["params"], x: number, y: number, z: number) {
  if (y > quay || Math.abs(z) > crossing.landing) return false
  let mask = profiles.get(p)
  if (!mask) {
    const { cells } = rasterize(
      defineBuilding({
        name: "听云渡 · 水线剖面",
        seed: p.layoutSeed,
        params: { tone: p.tone, lift: p.lift },
        build: waterway,
      }),
    )
    mask = new Set<string>()
    for (let i = 0; i < cells.length; i += 5) {
      if (cells[i + 1] <= quay) mask.add(cells[i] + "," + cells[i + 1] + "," + cells[i + 2])
    }
    profiles.set(p, mask)
  }
  return mask.has(x + "," + y + "," + z)
}
