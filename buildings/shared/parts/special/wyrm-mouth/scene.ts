import { defineBuilding, type Node, type Sample } from "astra-canvas"
import { carving, scaleTone, horn, clamp, taper } from "./carving.ts"

// DragonHeadV03 的上颌比下颌多挑 11 格，眼眶埋在两道眉脊下方。
// 原点在后颈，鼻端朝 +Z。上下颌分开画，下颌和獠牙随开口移动。
const defaults = { radius: 12, gape: 7, tone: 0, whiskers: 1, pearl: 1 }
export function mouthPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const r = clamp(p.radius, 7, 21),
    g = clamp(p.gape, 2, r + 2)
  const nose = Math.round(r * 2.3),
    lip = Math.floor(r * 0.42)
  return {
    r,
    g,
    nose,
    lip,
    chin: -g - lip,
    tone: clamp(p.tone, 0, 2),
    pearl: +!!p.pearl,
    whiskers: +!!p.whiskers,
  }
}

function mask({ local, params: p, random }: Sample) {
  const [X, y, z] = local.map(Math.floor)
  const x = Math.abs(X),
    { r, g, nose, lip } = p
  const u = x / r,
    h = y / r,
    v = z / r
  const { skin, edge, shine, hair } = scaleTone[p.tone]
  // 喉部与下颌
  const cheek = Math.hypot(u, h * 0.9, (v - 0.4) * 1.15)
  const lower = Math.abs(y + g + lip * 0.4)
  if (z > r * 0.73 && z < nose - lip * 0.42 && u < 0.52 && lower <= lip * 0.53) {
    if (z > nose - lip * 0.85 && u > 0.4) return edge
    if (y === -g) return "mane"
    return y < -g - lip * 0.68 || u < 0.16 ? shine : skin
  }
  if (y >= -g - lip * 0.44 && y <= 0 && Math.hypot(x, z - r * 0.61) < r * 0.438) {
    return y < -g * 0.66 ? edge : skin
  }
  if (p.pearl && g >= 5) {
    const d = Math.hypot(x, y + g * 0.5, z - r * 1.5)
    if (d <= g * 0.52 + 0.6) return Math.abs(y + g * 0.5) > g * 0.42 ? "gold" : "pearl"
  }
  if (z >= r * 1.13 && z <= nose - 0.12 * r && Math.abs(x - r * 0.42) <= 1) {
    if ((nose - z) % Math.max(3, Math.ceil(r * 0.28)) <= 1) {
      if (y <= 0 && y >= -(nose - z < 0.55 * r ? 0.55 : 0.26) * g) return "ivory"
      if (y >= -g && y <= -g * 0.79) return "ivory"
    }
  }
  // 鼻梁、眼珠、向上挑起的眉毛
  const brow = h - (0.44 - Math.abs(v - 1.08) * 0.28 + 0.41 * (u - 0.43))
  if (v > 0.48 && v < 1.44 && u >= 0.31 && u <= 1.1 && Math.abs(brow) < 0.14)
    return brow > 0.045 ? hair : edge
  const eye = Math.hypot(u - 0.82, (h - 0.18 - 0.19 * (u - 0.82)) * 1.17, v - 1.18)
  if (eye < 0.325) {
    const rim = (u - 0.82) * 0.79 - (v - 1.18) * 0.61
    if (Math.hypot(rim, h - 0.18 - 0.15 * (u - 0.82)) > 0.212) return edge
    return Math.abs(rim) < 0.055 ? "black" : "sun"
  }
  const muzzle = Math.hypot((v - 1.64) * 0.92, (h - 0.22) * 1.25, u)
  if (v > 0.88 && z <= nose && y >= 0) {
    const nostril = Math.hypot(u - 0.32, h - 0.37, (v - 2.08) * 0.8)
    if (nostril < 0.23) return u > 0.25 && u < 0.39 && h > 0.39 ? "black" : nostril < 0.17 ? "amber" : skin
    if (u < 0.57 && h < 0.42 && z <= nose - x * 0.28) {
      if (!y) return "ivory"
      if (y < 2) return edge
      return u < 0.16 ? shine : skin
    }
  }
  if (h >= 0.2 && v > 0.65 && v < 1.85 && u + v * 0.18 + h * 0.46 < 0.68) return u < 0.12 ? "gold" : hair
  if (cheek > 1 && !(y > 0 && muzzle <= 0.59)) return
  if (h < -0.55 && z > 0.92 * r && y > -g) return
  if (h < -0.68) return edge
  if (h > 0.74 && u < 0.22) return hair
  return random(17) > 0.8 ? shine : skin
}
export default defineBuilding({
  name: "衔珠 · 脊兽龙首",
  namespace: "shared-wyrm-mouth",
  environment: "ink",
  params: defaults,
  palette: carving,
  fills: { head: { name: "龙睛与双颌", preview: "stone", apply: mask }, taper },
  build({ params }) {
    const p = mouthPlan(params),
      { r, g, tone, nose } = p
    const nodes: Node[] = [
      {
        id: "head",
        kind: "box",
        params: p,
        fill: "head",
        size: [r * 3 + 1, r * 4 + 1, nose + r + 1],
        center: [0.5, 0.5, (nose - r + 1) / 2],
      },
    ]
    for (const side of [-1, 1]) {
      const x = side * r
      const stem = side < 0 ? "left" : "right"
      nodes.push(
        horn(
          stem + "-horn",
          [
            [x * 0.57, 0.52 * r, 0.3 * r],
            [x * 0.85, 1.24 * r, 0],
            [x * 0.96, 1.71 * r, -r * 0.5],
            [x * 1.2, 1.96 * r, -r * 1.04],
          ],
          r * 0.32,
          tone,
        ),
      )
      nodes.push(
        horn(
          stem + "-fork",
          [
            [x * 0.92, 1.48 * r, -0.24 * r],
            [x * 1.3, 1.62 * r, -0.55 * r],
            [x * 1.47, 1.84 * r, -0.68 * r],
          ],
          r * 0.14,
          tone,
        ),
      )
      for (let i = 0; i < 5; i++) {
        const y = (0.55 - i * 0.27) * r
        nodes.push(
          horn(
            stem + "-mane-" + i,
            [
              [x * 0.66, y * 0.75, 0.83 * r],
              [x * 1.08, y, 0.5 * r],
              [x * (1.3 + 0.13 * Math.sin(i)), y * 1.9, -0.34 * r],
            ],
            r * 0.267,
            tone,
            1,
          ),
        )
      }
      if (p.whiskers)
        nodes.push(
          horn(
            stem + "-whisker",
            [
              [x * 0.42, 2, nose - r * 0.4],
              [x * 0.98, r * 0.28, nose],
              [x * 1.69, r * 0.18, nose - r * 0.23],
              [x * 2.1, r * 0.46, nose - r * 0.55],
              [x * 2.21, r * 0.77, nose - r * 0.77],
            ],
            r * 0.12,
            tone,
            2,
          ),
        )
      nodes.push(
        horn(
          stem + "-beard",
          [
            [x * 0.28, -g - r * 0.28, 1.45 * r],
            [x * 0.34, -g - 0.64 * r, 1.2 * r],
            [x * 0.25, -g - r, 0.63 * r],
          ],
          r * 0.24,
          tone,
          1,
        ),
      )
    }
    return nodes
  },
})
