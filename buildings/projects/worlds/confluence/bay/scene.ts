import { defineBuilding, type Node } from "astra-canvas"
import { sampleGeologicalStrata, type GeologicalCutPalette } from "@/shared/lib/relief.ts"
import { Joinery, grain, ripple, clamp } from "../craft.ts"
import { SX, SZ, Z1, BASE_Y, peak, foot, idx, hue, distanceToShore } from "./relief.ts"
import { palette } from "./palette.ts"

const tones = ["mint", "shore", "green", "pool", "teal", "azure", "blue", "ocean"]
const bands = ["ink", "crag", "clay", "ash", "trail", "spire"]
const bottom = ["marl", "marl", "reef", "reef", "floor", "floor", "deep", "deep"]
const cutPalette: GeologicalCutPalette = {
  plinth: "plinth",
  trim: "trim",
  bedrock: ["ink", "crag", "clay", "ash", "bluff"],
  subsoil: ["floor", "reef", "marl"],
}

const chart = new Uint8Array(SX * 2 * SZ * 2)
for (let z = -SZ; z < SZ; z++)
  for (let x = -SX; x < SX; x++) {
    const d = distanceToShore(x, z)
    const t = ripple(x, z, 30, 3) * 0.54 + ripple(x, z, 11) * 0.3 + ripple(x, z, 5) * 0.16
    const a = Math.min(7, d ** 0.71 / 4.33)
    chart[idx(x, z)] = Math.floor(7.99 * clamp((a + 0.36 + 2.6 * (t - 0.48) + 0.45 * (grain(x, z) - 0.5)) / 8))
  }

function isBorder(x: number, z: number) {
  return x < -SX + 2 || x >= SX - 2 || z < -SZ + 2 || z >= SZ - 2
}

// 近岸半透明浅滩真实开挖 2~4 格深水床；深海不透明区仅保留顶面及外框完整剖面
function bayBedY(a: number): number {
  if (a >= 6) return -2
  return -2 - Math.min(3, Math.floor((a + 1) / 2))
}

export default defineBuilding({
  name: "洄游湾",
  namespace: "isobaths",
  seed: 631,
  palette,
  params: { pines: 1 },
  normalize: ({ pines }) => ({ pines: clamp(pines) }),
  fills: {
    tide: {
      name: "风把湖水送到两岸",
      preview: "teal",
      apply({ local: [u, y, w], random }) {
        const x = Math.floor(u),
          z = Math.floor(w)
        if (x < -SX || x >= SX || z < -SZ || z >= SZ || y > -1) return
        const a = chart[idx(x, z)]
        const border = isBorder(x, z)
        if (border) {
          if (y < BASE_Y) return
          const cutBed = -6
          if (y > cutBed) return x === -SX || x === SX - 1 || z === -SZ || z === SZ - 1 ? "seam" : tones[Math.min(7, a + (-1 - y))]
          return sampleGeologicalStrata(x, y, z, cutBed, BASE_Y, cutPalette, 631)
        }
        const bedY = bayBedY(a)
        if (y < bedY) return
        if (y === bedY) return bottom[a]
        if (!a && y === -1 && random() < 0.02) return "foam"
        return tones[Math.min(7, a + Math.max(0, -1 - y))]
      },
    },
    scree: {
      name: "层峦与留白",
      preview: "pine",
      apply({ local: [u, y, w], random }) {
        const x = Math.floor(u),
          z = Math.floor(w)
        if (x < -SX || x >= SX || z < -SZ || z >= Z1) return
        const i = idx(x, z),
          h = peak[i]
        if (!h || y > h || y < foot[i]) return
        if (isBorder(x, z) && y <= BASE_Y + 2) {
          return sampleGeologicalStrata(x, y, z, h, BASE_Y, cutPalette, 631)
        }
        const field = hue[i] / 255
        const slope = h - foot[i],
          top = y > h - 1.5
        if (top && slope <= 5 && y > 3 && y < 146) {
          const r = 0.5 * random() + 0.5 * field
          return r < 0.31 ? "pine" : r < 0.53 ? "cedar" : r < 0.69 ? "lawn" : r < 0.84 ? "jade" : "ochre"
        }
        const layer = Math.sin(y * 0.19 + x * 0.044 + z * 0.016)
        const value =
          0.55 * field + 0.18 * random(9) + 0.14 * layer + 0.24 * (h / 180) + 0.13 * (y > h - 2 ? 1 : 0)
        return bands[Math.floor(5.99 * clamp(value))]
      },
    },
    canopy: {
      name: "树冠",
      preview: "cedar",
      apply({ random, uvw: [, v] }) {
        return random(3) > 0.908
          ? undefined
          : random() * 0.56 + 0.45 * v < 0.44
            ? "pine"
            : random(51) > 0.35
              ? "cedar"
              : "lawn"
      },
    },
  },
  build({ params }) {
    const p = new Joinery()
    for (let x = -SX; x < SX; x += 80)
      for (let z = -SZ; z < SZ; z += 72) {
        const x1 = Math.min(SX - 1, x + 79),
          z1 = Math.min(SZ - 1, z + 71)
        const edge = x <= -SX || x1 >= SX - 2 || z <= -SZ || z1 >= SZ - 2
        p.beam("sea" + x + "." + z, "tide", [x, edge ? BASE_Y : -5, z], [x1, -1, z1])
      }
    function tile(x: number, z: number, n: number, d: number) {
      let lo = 999,
        hi = 0
      for (let i = x; i < x + n; i++)
        for (let k = z; k < z + d; k++) {
          const s = idx(i, k)
          if (peak[s] > 0) {
            lo = Math.min(lo, foot[s])
            hi = Math.max(hi, peak[s])
          }
        }
      if (hi === 0) return
      if (n > 8 && (hi - lo > 21 || n > 22)) {
        const a = n >> 1,
          b = d >> 1
        tile(x, z, a, b)
        tile(x + a, z, n - a, b)
        tile(x, z + b, a, d - b)
        tile(x + a, z + b, n - a, d - b)
      } else p.beam("range" + x + "." + z, "scree", [x, lo, z], [x + n - 1, hi - 1, z + d - 1])
    }
    tile(-SX, -SZ, 2 * SX, Z1 + SZ)
    for (let z = -SZ + 10; z < Z1 - 10; z += 6)
      for (let x = -SX + 12; x < SX - 12; x += 6) {
        const X = x + Math.round(grain(x, z, 83) * 5),
          Z = z + Math.round(grain(x, z, 43) * 5)
        const i = idx(X, Z),
          y = peak[i]
        if (y < 5 || y > 158 || grain(x, z, 4) > params.pines * (0.95 - hue[i] / 471) || y - foot[i] > 10) continue
        const id = "fir" + X + "." + Z,
          h = 5 + Math.round(11 * grain(X, Z, 71))
        p.beam(id, "fir", [X, y - 1, Z], [X, y + h - 2, Z])
        const canopy: Node = {
          id: id + "." + "needles",
          kind: "cylinder",
          center: [X + 0.5, y + Math.floor(h / 2) + 1, Z + 0.5],
          radius: h * 0.27,
          height: h - 1,
          topRadius: 0.67,
          fill: "canopy",
        }
        p.parts.push(canopy)
      }
    return p.parts
  },
  environment: "coast",
  cameras: [
    { id: "valley", name: "远岫", eye: [65, 186, 443], target: [0, 33, -273], fov: 34, rect: [0, 0, 1, 1] },
  ],
})
