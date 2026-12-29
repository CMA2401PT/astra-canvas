import type { BuildContext, Node, Sample } from "astra-canvas"
import clouds from "@/shared/nature/trees/cloud-tree"
import cherry from "@/shared/nature/trees/cherry-tree"
import { summit, grove } from "./banks.ts"
import { quay } from "./plan.ts"

export function bedFill({ local, random }: Sample) {
  const [x, y, z] = local.map(Math.floor)
  const a = Math.abs(x),
    b = Math.abs(z)
  if (a + b > 6) return
  if (Math.max(a, b) === 4 || a + b === 6) return !y ? "kerb" : undefined
  if (!y) return random() > 0.33 ? "moss" : "turf"
  if (a + b >= 3 && random() > 0.68) return random(1) > 0.74 ? "silk" : "turf"
}

export function gardens({ measure, params: { blossom }, seedFor, place }: BuildContext, north: number) {
  const parts: Node[] = []
  function plant(x: number, z: number, height: number, species: number, bed: boolean) {
    const id = "tree-" + x + "-" + z
    const tree = species === 2 ? cherry : clouds
    const width = 2 * Math.round(height * (species === 2 ? 0.34 : 0.43))
    const params: Record<string, number> =
      species === 2
        ? { width, height, blossom: 0.8 * blossom, crown: 0.67 }
        : { width, height, blossom: species * blossom }
    const seed = seedFor(id)
    const root = measure(tree, { seed, params }).min[1]
    if (bed)
      parts.push({
        id: "curb-" + x + "-" + z,
        kind: "box",
        fill: "bedFill",
        size: [9, 2, 9],
        center: [0.5, 1, 0.5],
        transform: { translate: [x, quay + 1, z] },
      })
    const y = bed ? quay + 2 : summit(x, z, north) + 1
    parts.push(place(id, tree, { params, seed, transform: { translate: [x, y - root, z] } }))
  }
  for (const [x, z, height, species] of [
    [-98, 28, 17, 0],
    [-61, 54, 16, 2],
    [-70, 63, 14, 1],
    [-23, 49, 12, 2],
    [24, 61, 13, 1],
    [75, 62, 14, 2],
    [99, 24, 13, 2],
    [79, 31, 15, 1],
    [-31, 34, 15, 1],
    [-96, -36, 20, 0],
    [-89, -47, 16, 2],
    [-44, -40, 15, 1],
    [-34, -48, 21, 0],
    [-22, -39, 16, 2],
    [26, -44, 20, 1],
    [43, -50, 16, 2],
    [50, -32, 17, 0],
    [96, -45, 17, 2],
    [86, -31, 15, 1],
    [98, -59, 20, 0],
  ])
    plant(x, z, height, species, true)
  for (const [x, z, height, species] of grove) plant(x, z, height, species, false)
  return parts
}
