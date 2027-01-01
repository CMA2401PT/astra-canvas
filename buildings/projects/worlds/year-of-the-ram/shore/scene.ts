import { defineBuilding, type Sample } from "astra-canvas"
import { dioramaColumnSpans, isDioramaFloor } from "@/shared/lib/relief.ts"
import { camera, clamp, Workshop } from "../joinery.ts"
import { enamels } from "../lacquer.ts"
import {
  R,
  FLOOR,
  PLINTH_H,
  TILE_STRIDE,
  base,
  idx,
  inMap,
  kind,
  height,
  prepare,
  rockField,
  terrain,
  wet,
} from "./relief.ts"

const shallows = ["river1", "river2", "river3", "river4", "river5", "river6"]
const bed = ["reef", "reef", "deep", "deep", "indigo", "night"]
const vein = ["coal", "crag", "basalt", "dusk", "rock", "ash", "flint", "mist"]

function rockStratum(x: number, y: number, z: number, h: number, rock: number, r4: number) {
  const arg = Math.sin(y * 0.19 + z * 0.05 + x * 0.12 + rock * 3)
  const m = clamp(0.54 * rock + 0.24 * r4 + 0.052 * arg + 0.18 * (h - y < 2 ? 1 : 0) + 0.21 * (y - 84) / 100)
  return vein[Math.floor(m * 7.999)]
}

function columnSpans(x: number, z: number) {
  prepare()
  if (!inMap(x, z)) return
  const i = idx(x, z)
  return dioramaColumnSpans(base[i], height[i], FLOOR, PLINTH_H)
}

function stratum({ local: [X, Y, Z], random }: Sample) {
  const x = Math.floor(X),
    y = Math.floor(Y),
    z = Math.floor(Z)
  if (!inMap(x, z) || y < FLOOR) return
  const i = idx(x, z)
  const h = height[i],
    c = terrain[i],
    rock = rockField[i] / 255
  if (y > h) return

  if (isDioramaFloor(y, FLOOR, PLINTH_H)) {
    return y <= FLOOR + 1 ? "coal" : "light"
  }
  if (y < base[i]) return

  if (y <= 60) {
    if (h > 60) {
      if (y === 60) return c === kind.flat ? "mortar" : "rock"
      return rockStratum(x, y, z, h, rock, random(4))
    }
    const depth = Math.min(5, Math.floor(wet[i] * 0.0234))
    const bedY = 56 - Math.floor(depth * 0.6)
    if (y < bedY) {
      return rockStratum(x, y, z, bedY, rock, random(4))
    }
    if (y === bedY) return bed[depth]
    if (Math.abs(x) === R || Math.abs(z) === R) return "rim"
    if (y === bedY + 1 && depth < 2 && random() < 0.105) return random(5) < 0.05 ? "light" : "mint"
    return shallows[Math.min(5, depth + Math.max(0, 60 - y - 1))]
  }

  if (c === kind.flat) return y >= 64 ? "ash" : "mortar"
  if (c === kind.quay || c === kind.route) {
    if (y < 64) return y === 63 ? "tile" : y === 62 ? "flint" : "dusk"
    if (c === kind.route) return random() > 0.82 ? "flint" : "silver"
    if (Math.abs(x) % 6 === 0 && Math.abs(z) % 6 === 0) return "pearl"
    return random() > 0.5 ? "ash" : "silver"
  }
  if (y === h && h > 61 && h - base[i] < 16) {
    const localSlope =
      Math.abs(x) < R && Math.abs(z) < R
        ? Math.max(
            Math.abs(h - height[idx(x - 1, z)]),
            Math.abs(h - height[idx(x + 1, z)]),
            Math.abs(h - height[idx(x, z - 1)]),
            Math.abs(h - height[idx(x, z + 1)]),
          )
        : 0
    if (localSlope <= 4) {
      const t = rock * 0.66 + random() * 0.34
      return t < 0.36 ? "fern" : t < 0.53 ? "grass" : t < 0.8 ? "meadow" : "grass"
    }
  }
  return rockStratum(x, y, z, h, rock, random(4))
}

export default defineBuilding({
  name: "霁川 · 石笋峰林和青碧水道",
  namespace: "jin-river",
  environment: "ink",
  seed: 3885,
  palette: {
    ...enamels("mortar mint indigo night ash grass fern meadow silver flint tile pearl coal dusk light"),
    river1: { name: "砂洲", color: "#269d9e", pattern: "water", opacity: 0.82 },
    river2: { name: "水榭", color: "#1a838e", pattern: "water", opacity: 0.86 },
    river3: { name: "桂舟", color: "#17647e", pattern: "water", opacity: 0.89 },
    river4: { name: "摇金", color: "#134d6b", pattern: "water", opacity: 0.92 },
    river5: { name: "月波", color: "#133f5c", pattern: "water", opacity: 0.94 },
    river6: { name: "深蓝", color: "#173354", pattern: "water", opacity: 0.95 },
    deep: { name: "石青", color: "#183858", pattern: "tile" },
    reef: { name: "礁岩", color: "#2f6978", pattern: "brick" },
    rim: { name: "池沿", color: "#1b506d", pattern: "glass", opacity: 0.85 },
    rock: { name: "灰岩", color: "#626679", pattern: "grain" },
    crag: { name: "峰岩", color: "#3b4256", pattern: "grain" },
    basalt: { name: "石髓", color: "#404753", pattern: "grain" },
    mist: { name: "白霜", color: "#acb7b3", pattern: "grain" },
  },
  fills: { shore: { name: "山水叠色", preview: "river4", columnSpans, apply: stratum } },
  build() {
    prepare()
    const s = new Workshop()
    for (let x = -R; x <= R; x += TILE_STRIDE)
      for (let z = -R; z <= R; z += TILE_STRIDE) {
        const a = Math.min(R, x + TILE_STRIDE - 1),
          b = Math.min(R, z + TILE_STRIDE - 1)
        let y = 60
        for (let u = x; u <= a; u++) for (let v = z; v <= b; v++) y = Math.max(y, height[idx(u, v)])
        s.box("bank-" + x + "." + z, "shore", [x, FLOOR, z], [a, y, b])
      }
    return s.parts
  },
  cameras: [
    camera("north", "总平", [0.5, 600, 0.51], [0.5, 60, 0.5], 45, 529),
    camera("ridge", "山外", [255, 285, 493], [0, 67, -5], 49),
  ],
})
