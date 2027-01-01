import { defineBuilding, type Node } from "astra-canvas"
import {
  dioramaColumnSpans,
  isDioramaFloor,
  sampleGeologicalStrata,
  type GeologicalCutPalette,
} from "@/shared/lib/relief.ts"
import { Joinery, grain, ripple, clamp } from "../craft.ts"
import {
  SX,
  SZ,
  Z1,
  BASE_Y,
  PLINTH_H,
  TILE_STRIDE,
  isBayBulkhead,
  peak,
  foot,
  idx,
  hue,
  distanceToShore,
} from "./relief.ts"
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

function bayBedY(a: number): number {
  return -2 - Math.min(4, 1 + Math.floor((a + 1) / 2))
}

function seaBottomY(x: number, z: number, a: number): number {
  if (isBayBulkhead(x, z)) return BASE_Y
  return Math.max(BASE_Y, bayBedY(a) - 3)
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
      columnSpans(x, z) {
        if (x < -SX || x >= SX || z < -SZ || z >= SZ) return
        const a = chart[idx(x, z)]
        return dioramaColumnSpans(seaBottomY(x, z, a), -1, BASE_Y, PLINTH_H)
      },
      apply({ local: [u, y, w], random }) {
        const x = Math.floor(u),
          z = Math.floor(w),
          iy = Math.floor(y)
        if (x < -SX || x >= SX || z < -SZ || z >= SZ || iy > -1 || iy < BASE_Y) return
        if (isDioramaFloor(iy, BASE_Y, PLINTH_H)) return iy <= BASE_Y + 1 ? "plinth" : "trim"
        const a = chart[idx(x, z)]
        const bot = seaBottomY(x, z, a)
        if (iy < bot) return
        const bedY = bayBedY(a)
        if (iy > bedY) {
          if (x === -SX || x === SX - 1 || z === -SZ || z === SZ - 1) return "seam"
          if (!a && iy === -1 && random() < 0.02) return "foam"
          return tones[Math.min(7, a + Math.max(0, -1 - iy))]
        }
        if (iy === bedY) return bottom[a]
        return sampleGeologicalStrata(x, iy, z, bedY, BASE_Y, cutPalette, 631)
      },
    },
    scree: {
      name: "层峦与留白",
      preview: "pine",
      columnSpans(x, z) {
        if (x < -SX || x >= SX || z < -SZ || z >= Z1) return
        const i = idx(x, z),
          h = peak[i]
        if (!h) return
        return dioramaColumnSpans(foot[i], h, BASE_Y, PLINTH_H)
      },
      apply({ local: [u, y, w], random }) {
        const x = Math.floor(u),
          z = Math.floor(w),
          iy = Math.floor(y)
        if (x < -SX || x >= SX || z < -SZ || z >= Z1 || iy < BASE_Y) return
        const i = idx(x, z),
          h = peak[i]
        if (!h || iy > h) return
        if (isDioramaFloor(iy, BASE_Y, PLINTH_H)) return iy <= BASE_Y + 1 ? "plinth" : "trim"
        if (iy < foot[i]) return
        const field = hue[i] / 255
        const slope =
          x > -SX && x < SX - 1 && z > -SZ && z < Z1 - 1
            ? Math.max(
                Math.abs(h - peak[idx(x - 1, z)]),
                Math.abs(h - peak[idx(x + 1, z)]),
                Math.abs(h - peak[idx(x, z - 1)]),
                Math.abs(h - peak[idx(x, z + 1)]),
              )
            : 0
        const top = iy === h
        if (top && slope <= 3 && iy > 3 && iy < 146) {
          const r = 0.5 * random() + 0.5 * field
          return r < 0.31 ? "pine" : r < 0.53 ? "cedar" : r < 0.69 ? "lawn" : r < 0.84 ? "jade" : "ochre"
        }
        const layer = Math.sin(iy * 0.19 + x * 0.044 + z * 0.016)
        const value =
          0.55 * field + 0.18 * random(9) + 0.14 * layer + 0.24 * (h / 180) + 0.13 * (iy > h - 2 ? 1 : 0)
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
    for (let x = -SX; x < SX; x += TILE_STRIDE)
      for (let z = -SZ; z < SZ; z += TILE_STRIDE) {
        const x1 = Math.min(SX - 1, x + TILE_STRIDE - 1),
          z1 = Math.min(SZ - 1, z + TILE_STRIDE - 1)
        p.beam("sea" + x + "." + z, "tide", [x, BASE_Y, z], [x1, -1, z1])
      }
    for (let x = -SX; x < SX; x += TILE_STRIDE)
      for (let z = -SZ; z < Z1; z += TILE_STRIDE) {
        const w = Math.min(TILE_STRIDE, SX - x),
          d = Math.min(TILE_STRIDE, Z1 - z)
        let hi = 0
        for (let i = x; i < x + w; i++)
          for (let k = z; k < z + d; k++) {
            const h = peak[idx(i, k)]
            if (h > hi) hi = h
          }
        if (hi > 0) p.beam("range" + x + "." + z, "scree", [x, BASE_Y, z], [x + w - 1, hi, z + d - 1])
      }
    for (let z = -SZ + 10; z < Z1 - 10; z += 6)
      for (let x = -SX + 12; x < SX - 12; x += 6) {
        const X = x + Math.round(grain(x, z, 83) * 5),
          Z = z + Math.round(grain(x, z, 43) * 5)
        const i = idx(X, Z),
          y = peak[i]
        const localSlope =
          X > -SX && X < SX - 1 && Z > -SZ && Z < Z1 - 1
            ? Math.max(Math.abs(y - peak[idx(X + 1, Z)]), Math.abs(y - peak[idx(X, Z + 1)]))
            : 99
        if (y < 5 || y > 158 || grain(x, z, 4) > params.pines * (0.95 - hue[i] / 471) || localSlope > 6) continue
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
