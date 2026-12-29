import { defineBuilding, type Fills, type Node, type Building } from "astra-canvas"
import curtain from "../office/scene.ts"
import cascade from "../apartments/scene.ts"
import helix from "../helix-tower/scene.ts"
import tree from "../../../nature/trees/street-tree/scene.ts"
import { colors, box, limit } from "../../../lib/harbor-style.ts"

const fills: Fills = {
  avenues: {
    name: "街道与退界",
    preview: "bayWalk",
    apply({ part, params: p, local: [x, , z] }) {
      if (part.kind !== "box") return
      const tx = (x + part.size[0] / 2) % p.lotX,
        tz = (z + part.size[2] / 2) % p.lotZ
      const dx = Math.min(tx, p.lotX - tx),
        dz = Math.min(tz, p.lotZ - tz)
      const inset = Math.min(dx, dz)
      if (inset < 3) {
        if (Math.max(dx, dz) < 3) return "bayRoad"
        if (Math.floor(Math.max(dx, dz)) === 4) return "porcelain"
        if (inset < 0.5 && Math.max(dx, dz) % 6 < 3) return "gold"
        return "bayRoad"
      }
      if (inset < 4) return "silver"
      return inset < 6 ? "bayWalk" : "bayLawns"
    },
  },
}

const types = [curtain, cascade, helix]
export default defineBuilding({
  name: "街区",
  parcel: { min: 32, max: 252 },
  seed: 19,
  palette: colors("bayWalk", "bayRoad", "bayLawns"),
  fills,
  params: { width: 108, depth: 72, spacing: 36, floors: 17, density: 1, landmark: 0, landmarkColumn: -1 },
  build({ params: p, random, seedFor, place, measure }) {
    // 每个门牌号有自己的种子。关闭某块地上的楼不会扰动别处的选型。
    const w = limit(p.width, 32, 252),
      d = limit(p.depth, 32, 252),
      spacing = limit(p.spacing, 32, 64)
    const cols = Math.max(1, Math.floor(w / spacing)),
      rows = Math.max(1, Math.floor(d / spacing))
    const landmarkColumn = p.landmarkColumn < 0 ? Math.floor(cols / 2) : limit(p.landmarkColumn, 0, cols - 1)
    const lotX = w / cols,
      lotZ = d / rows
    const parts: Node[] = [box("streets", [0, 0.5, 0], [w, 1, d], "avenues", { lotX, lotZ })]
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const id = "lot-" + i + "-" + j,
          seed = seedFor(id)
        const midX = (i + 0.5) * lotX - w / 2,
          midZ = (j + 0.5) * lotZ - d / 2

        const x = Math.round(midX),
          z = Math.round(midZ)
        const landmark = p.landmark !== 0 && j === rows - 1 && i === landmarkColumn
        const setback = landmark ? 8 : 12
        const maxW = lotX - setback,
          maxD = lotZ - setback
        const floors = landmark
          ? p.landmark > 0
            ? 15
            : 20
          : limit(p.floors * (0.42 + random(id + "-floors") * 0.83), 4, 29)
        const width = 2 * Math.floor((maxW * (0.82 + 0.18 * random(id + "-w"))) / 2)
        const depth = 2 * Math.floor((maxD * (0.84 + 0.16 * random(id + "-d"))) / 2)
        const r = random(id + "-type")
        const primary = landmark ? (p.landmark > 0 ? 2 : 0) : r < 0.52 ? 0 : r < 0.965 ? 1 : 2
        if (landmark || random(id + "-built") < p.density) {
          // 先试偏好的形体。用完整子树的实际占地检查挑檐、露台等超出主体的部分。
          for (let attempt = 0; attempt < types.length; attempt++) {
            const model: Building = types[(primary + attempt) % types.length]
            const params: Record<string, number> =
              model === helix ? { floors, radius: Math.floor(Math.min(maxW, maxD) / 2) } : { width, depth, floors }
            if (model === curtain) {
              params.setbacks = landmark ? 0 : Math.floor(random(id + "-steps") * 3)
              if (landmark) Object.assign(params, { tone: 3, style: 1, pitch: 5 })
            }
            const { size, center, min } = measure(model, { params, seed })
            if (size[0] > maxW || size[2] > maxD) continue
            parts.push(
              place(id, model, {
                params,
                seed,
                name: model.name + " " + (i + 1) + " · " + (j + 1),
                transform: { translate: [x - center[0], 1 - min[1], z - center[2]] },
              }),
            )
            break
          }
        }
        for (const side of [-1, 1]) {
          const key = id + "-tree-" + side
          parts.push(
            place(key, tree, {
              seed: seedFor(key),
              params: {
                height: 7 + Math.floor(random(key) * 5),
                width: 7,
                blossom: random(key + "-pink") < 0.33 ? 1 : 0,
              },
              transform: {
                translate: [Math.floor(midX + side * (lotX / 2 - 5)), 1, Math.floor(midZ + lotZ / 2 - 5)],
              },
            }),
          )
        }
      }
    return parts
  },
})
