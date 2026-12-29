import { floorPlate, type Fills, type Node } from "astra-canvas"
import { ground, type Field } from "./valley.ts"
import { bankPier, box, piles } from "./site.ts"

export const waterfront: Fills = {
  quayWall: {
    name: "护岸与系船柱", preview: "coping",
    apply({ local: [x, y, z] }) {
      const post = (Math.floor(x) + 3 * Math.floor(z)) % 9 === 0
      if (y < 1) return post ? "ashlar" : "coping"
      if (post) return "patina"
    },
  },
  sail: {
    name: "绯帆与白色船舷", preview: "porcelain",
    apply({ local: [x, y, z] }) {
      const h = Math.floor(y)
      const a = Math.abs(x), b = Math.abs(z)
      if (h < 2) {
        if (a + 1.25 * b > 6 + h) return
        if (!h) return "bronze"
        return b === 2 || a > 4 ? "porcelain" : "oak"
      }
      if (z) return
      if (!x) return "wood"
      if (h > 12 && x < 0 && x > -4) return "maple"
      if (h < 3 || h > 12 || a * (x < 0 ? 2 : 1.6) > 13 - h) return
      return h === 5 || (h === 6 && x > 0) ? "maple" : "porcelain"
    },
  },
}

export function quay(field: Field): Node[] {
  const wet = (x: number, z: number) => field.column(x + 0.5, z + 0.5)?.water !== undefined
  // Trace only the developed shore. Break the coping at the jetty, the balloon anchor,
  // the two bridge abutments and the cliff trail on the far side of the lake.
  const bank = floorPlate([[7, -36], [84, -36], [84, 57], [7, 57]], (x, z) => {
    if (wet(x, z) || (z >= 18 && z <= 29)) return false
    if ((z < -12 && x > 38) || (z > 30 && x > 25)) return false
    if (x >= 44 && x <= 48 && z >= 6 && z <= 10) return false
    if (Math.abs(x + 0.5 - bankPier[0]) < 2 && Math.abs(z + 0.5 - bankPier[1]) < 2) return false
    return wet(x - 1, z) || wet(x + 1, z) || wet(x, z - 1) || wet(x, z + 1)
  })
  const nodes: Node[] = bank.rectangles.map(({ x, z, width, depth }) =>
    box(`quay-${x}-${z}`, [x + width / 2, 1, z + depth / 2], [width, 2, depth], "quayWall"))

  for (const [x, z] of piles) {
    const bottom = ground(field, x, z)!
    nodes.push(box(`pile-${x}-${z}`, [x + 0.5, bottom / 2, z + 0.5], [1, -bottom, 1], "wood"))
  }
  nodes.push(
    box("landing", [84, 0.5, -26.5], [18, 1, 5], "oak"),
    box("towline", [78.5, 0.5, -29.5], [1, 1, 1], "baluster"),
    { ...box("dinghy", [0, 7.5, 0], [15, 15, 5], "sail"), transform: { translate: [78.5, -1, -32.5] } },
  )
  for (const x of [76, 84, 91]) for (const z of [-29, -25]) {
    nodes.push(box(`bollard-${x}-${z}`, [x + 0.5, 1.5, z + 0.5], [1, 1, 1], "brass"))
  }
  return nodes
}
