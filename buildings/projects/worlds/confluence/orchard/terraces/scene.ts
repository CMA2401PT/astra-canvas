import { defineBuilding, type Node, type Sample } from "astra-canvas"
import { dioramaColumnSpans, isDioramaFloor } from "@/shared/lib/relief.ts"
import { box } from "../carpentry.ts"
import { BASE_Y, PLINTH_H, TILE_STRIDE, survey, west, north, width, depth, index } from "./relief.ts"
import { grain, noise } from "./noise.ts"

function columnSpans(x: number, z: number) {
  if (x < west || x >= west + width || z < north || z >= north + depth) return
  const i = index(x, z)
  const { level, bottom, use } = survey()
  if (!use[i]) return
  return dioramaColumnSpans(bottom[i], level[i], BASE_Y, PLINTH_H)
}

function paint({ local: [u, v, w] }: Sample) {
  const x = Math.floor(u),
    z = Math.floor(w),
    y = Math.floor(v)
  if (x < west || x >= west + width || z < north || z >= north + depth || y < BASE_Y) return
  const i = index(x, z)
  const { level, bottom, slope, use, coast, verge, row, site } = survey()
  const h = level[i],
    role = use[i],
    d = h - y - 1
  if (!role || d < -1) return
  if (isDioramaFloor(y, BASE_Y, PLINTH_H)) return y <= BASE_Y + 1 ? "shadow" : "ochre"
  if (y < bottom[i]) return
  const n = grain(x, z, 35)
  if (role === 2) {
    if (d < 0) return
    const bedDepth = coast[i] < -5 ? 2 : 1
    const surf = slope[i] >= 2 || level[i - width] > h || level[i + width] < h
    if (surf && d <= bedDepth + 1) {
      const string = 0.51 * grain(x, 1, 102) + 0.25 * grain(x, y, 803) + 0.24 * n
      return string > 0.62 ? "foam" : string > 0.4 ? "mist" : "pour"
    }
    if (d > bedDepth) return d === bedDepth + 1 ? "streambed" : "cliff"
    if (slope[i] && d === 0 && n < 0.42) return "mist"
    if (coast[i] > -3) return n < 0.23 ? "mint" : "shore"
    return coast[i] + 5 * noise(x, z, 10, 82) < -8 || d > 0 ? "cove" : "pool"
  }
  if (d === -1) {
    if (role === 4) {
      const q = n * 0.38 + 0.36 * Math.cos((row[i] % 1) * 4 + 2.5) + 0.5 * noise(x, z, 8, 31)
      return q < 0.08 ? "wheatGold" : q < 0.42 ? "wheatStraw" : "wheatHoney"
    }
    if (role === 1 && h > 2 && h < 68 && slope[i] <= 1 && n < 0.13 && verge[i] > 3.4 && site[i] > 2.5) {
      const cluster = noise(x, z, 7, 824)
      if (cluster > 0.12) return n < 0.036 ? "poppy" : n < 0.08 ? "lily" : "daisy"
      if (cluster > -0.21 && n < 0.085) return "clover"
    }
    return
  }
  if (!d) {
    if (role === 4) return "farmland"
    if (role === 8) return "fodder"
    if (role === 7) return "trough"
    if (role === 3) return n < 0.42 ? "edge" : "stubble"
    if (role === 5) {
      if (verge[i] > 1.55) return n < 0.2 ? "ochre" : "ash"
      return n < 0.21 ? "slate" : n < 0.72 ? "limestone" : "stone"
    }
    if (role === 6) return x % 9 === 0 || z % 9 === 0 ? "ash" : "stone"
    if (h <= 2) return n < 0.24 ? "ash" : n > 0.68 ? "pebble" : "sand"
    if (slope[i] < 4) {
      const k = noise(x, z, 13, 144) + 0.55 * noise(x, z, 6, 177) + 0.31 * n - 0.004 * h
      return k < -0.28 ? "pine" : k < -0.06 ? "fern" : k < 0.2 ? "orchard" : k < 0.52 ? "grass" : "edge"
    }
  }
  if (d === 1 && role === 4) return n < 0.32 ? "stubble" : "ochre"
  if (d === 1 && slope[i] <= 2 && h > 3 && role === 1) return "earth"
  // 梯田田埂及台基立面砌筑干垒石挡墙
  if ((role === 3 || role === 6) && d >= 1 && d <= 4 && y > 0) {
    return (x + y + z) % 4 === 0 ? "slate" : n < 0.35 ? "ash" : "stone"
  }
  const layers = 0.13 * Math.sin(0.36 * y + 0.087 * x + 0.17 * z)
  const value = layers + noise(x, z, 8, 902) * 0.56 + noise(x, z, 3.5, 622) * 0.48 + grain(x, y, 30) * 0.26
  if (value < -0.18) return "shadow"
  if (value < 0.01) return "cliff"
  if (value < 0.21) return "face"
  if (value < 0.38) return "ash"
  return "pebble"
}

export default defineBuilding({
  name: "山涧、麦田和石径",
  namespace: "confluence-terraces",
  environment: "coast",
  palette: {
    shadow: { name: "石缝", color: "#3e4858" },
    cliff: { name: "青崖", color: "#6e7181" },
    face: { name: "峰壁", color: "#8a8382", texture: 0.41 },
    ash: { name: "落灰", color: "#a69b91" },
    pebble: { name: "溪石", color: "#bdb3a1" },
    limestone: { name: "白砖", color: "#ede1cc", texture: 0.23 },
    stone: { name: "石径", color: "#d0bfa9", pattern: "brick" },
    slate: { name: "汀步", color: "#b8b4a8", pattern: "tile" },
    ochre: { name: "斜阳", color: "#ba8858" },
    sand: { name: "浅滩", color: "#e8c89f", texture: 0.42 },
    earth: { name: "种土", color: "#8b6043" },
    pine: { name: "岩蕨", color: "#375e44" },
    fern: { name: "碧草", color: "#537c40" },
    orchard: { name: "林间", color: "#6d943c" },
    grass: { name: "田园", color: "#8fa83e" },
    edge: { name: "秧青", color: "#abbb46" },
    stubble: { name: "麦茬", color: "#cd9a3e" },
    farmland: { name: "垄上", color: "#edaf34" },
    fodder: { name: "干草", color: "#e2a936", texture: 0.26 },
    // 本地预览表省去 waterlogged，以带状态的原始色样保留确切导出值。
    trough: {
      name: "垄间石槽",
      color: "#c7a46d",
      java: "minecraft:smooth_sandstone_slab[type=top,waterlogged=true]",
    },
    wheatGold: { name: "赤金麦穗", color: "#f3aa26", shape: "flower" },
    wheatStraw: { name: "金黄麦穗", color: "#ffcf46", shape: "flower" },
    wheatHoney: { name: "浅金麦穗", color: "#ffe480", shape: "flower" },
    poppy: { name: "虞美人", color: "#f4583c", shape: "flower" },
    daisy: { name: "小雏菊", color: "#fffed8", shape: "flower" },
    lily: { name: "小黄花", color: "#ffb325", shape: "flower" },
    clover: { name: "野草", color: "#8da34c", shape: "flower" },
    streambed: { name: "绿岩", color: "#23869b" },
    cove: { name: "水碧", color: "#238ba3", pattern: "water", opacity: 0.88 },
    pool: { name: "清潭", color: "#24a5b0", pattern: "water", opacity: 0.84 },
    shore: { name: "汀兰", color: "#62d9d0", pattern: "water", opacity: 0.8 },
    mint: { name: "浮绿", color: "#8be4cd", pattern: "water", opacity: 0.78 },
    mist: { name: "水雾", color: "#a8edee", pattern: "water", opacity: 0.84 },
    pour: { name: "山瀑", color: "#65c7db", pattern: "water", opacity: 0.86 },
    foam: { name: "水花", color: "#e0f8fe", pattern: "water", opacity: 0.92 },
  },
  fills: {
    land: { name: "从山崖到田畦", preview: "grass", columnSpans, apply: paint },
    waterway: { name: "从高处落下的溪流", preview: "pool", columnSpans, apply: paint },
    paddies: { name: "第一场收获", preview: "farmland", columnSpans, apply: paint },
  },
  build() {
    const { level, use } = survey()
    const parts: Node[] = []
    for (let z = north; z < north + depth; z += TILE_STRIDE) {
      const d = Math.min(TILE_STRIDE, north + depth - z)
      for (let x = west; x < west + width; x += TILE_STRIDE) {
        const w = Math.min(TILE_STRIDE, west + width - x)
        let high = -999,
          stream = 0,
          wheat = 0,
          occupied = 0
        for (let u = x; u < x + w; u++)
          for (let v = z; v < z + d; v++) {
            const i = index(u, v)
            if (!use[i]) continue
            occupied++
            high = Math.max(high, level[i])
            if (use[i] === 2) stream++
            if (use[i] === 4) wheat++
          }
        if (!occupied) continue
        const fill = stream > occupied * 0.35 ? "waterway" : wheat > occupied * 0.29 ? "paddies" : "land"
        parts.push(box("bank-" + x + "-" + z, fill, [x, BASE_Y, z], [x + w - 1, high, z + d - 1]))
      }
    }
    return parts
  },
  cameras: [
    { id: "quay", name: "西岸", eye: [124, 140, 374], target: [-36, 37, -15], fov: 46, rect: [0, 0, 0.6, 1] },
    {
      id: "table",
      name: "堪舆",
      eye: [-33, 720, -14.99],
      target: [-33, 0, -15],
      ortho: 486,
      fitAspect: 0.66,
      fov: 45,
      rect: [0.6, 0, 0.4, 1],
    },
  ],
})
