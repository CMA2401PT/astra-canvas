import { clamp, defineBuilding, hash2 } from "astra-canvas"
import { beacon, Joinery, swatch } from "@/shared/lib/joinery.ts"

export function harborArcadePlan(raw: Record<string, number>) {
  const bays = clamp(Math.round(raw.bays ?? 4), 2, 8)
  const baySpan = clamp(Math.round(raw.baySpan ?? 6), 5, 8)
  const floors = clamp(Math.round(raw.floors ?? 2), 1, 4)
  const depth = clamp(Math.round(raw.depth ?? 14), 10, 20)
  const tone = clamp(Math.round(raw.tone ?? 0), 0, 2)
  const pierWidth = 2
  const width = bays * baySpan + pierWidth
  const arcadeHeight = 7
  const storeyHeight = 5
  const eaveY = arcadeHeight + (floors - 1) * storeyHeight
  const roofRise = Math.max(3, Math.round(depth * 0.3))
  return { bays, baySpan, floors, depth, tone, pierWidth, width, arcadeHeight, storeyHeight, eaveY, roofRise }
}

const defaults = { bays: 4, baySpan: 6, floors: 2, depth: 14, tone: 0 }

export default defineBuilding({
  name: "潮港 · 石券骑楼",
  namespace: "shared-harbor-arcade",
  seed: 314,
  params: defaults,
  normalize(p) {
    const { bays, baySpan, floors, depth, tone } = harborArcadePlan(p)
    return { bays, baySpan, floors, depth, tone }
  },
  palette: {
    ashlar: swatch("海港砌石", "#d8ccb6", 0.28, "brick", 0, { java: "minecraft:sandstone" }),
    quoins: swatch("隅石", "#bfb098", 0.32, "brick", 0, { java: "minecraft:smooth_sandstone" }),
    plaster0: swatch("海盐白墙", "#f3ece0", 0.14, "grain", 0, { java: "minecraft:calcite" }),
    plaster1: swatch("暖杏灰泥", "#ebd2b5", 0.18, "grain", 0, { java: "minecraft:white_terracotta" }),
    plaster2: swatch("晴湾青灰", "#cadad8", 0.18, "grain", 0, { java: "minecraft:light_gray_terracotta" }),
    timber: swatch("梁木", "#6d4531", 0.34, "plank", 0, { java: "minecraft:spruce_planks" }),
    shutter: swatch("海蓝窗板", "#345e77", 0.24, "plank", 0, { java: "minecraft:warped_planks" }),
    roof0: swatch("赤陶筒瓦", "#b9593e", 0.36, "tile", 0, { java: "minecraft:bricks" }),
    roof1: swatch("青石板瓦", "#4a5c6c", 0.32, "tile", 0, { java: "minecraft:deepslate_tiles" }),
    pane: swatch("暖灯窗", "#ffe6a8", 0.08, "glass", 0.58, { java: "minecraft:ochre_froglight" }),
    iron: swatch("铸铁栏杆", "#2c3848", 0.15, "metal", 0, { shape: "fence", java: "minecraft:iron_bars" }),
    gold: swatch("黄铜灯箍", "#e4a24d", 0.16, "metal", 0.08, { java: "minecraft:raw_gold_block" }),
    amber: swatch("港灯", "#ffae42", 0.06, undefined, 0.85, { java: "minecraft:shroomlight" }),
    paving: swatch("廊下石板", "#9c9a92", 0.24, "tile", 0, { java: "minecraft:polished_andesite" }),
  },
  build({ params, seed }) {
    const plan = harborArcadePlan(params)
    const { bays, baySpan, floors, depth, tone, pierWidth, width, arcadeHeight, storeyHeight, eaveY, roofRise } = plan
    const wallMat = tone === 1 ? "plaster1" : tone === 2 ? "plaster2" : "plaster0"
    const roofMat = tone === 2 ? "roof1" : "roof0"
    const walkDepth = 4
    const coreDepth = depth - walkDepth
    const frontZ = depth / 2
    const coreCenterZ = -walkDepth / 2

    const j = new Joinery()
    // 1. 首层廊下石板基座与退进店面核心
    j.box("podium", "paving", [0, 0.5, 0], [width + 2, 1, depth + 2])
    j.box("ground-core", "ashlar", [0, arcadeHeight / 2 + 0.5, coreCenterZ], [width, arcadeHeight - 1, coreDepth])

    // 首层连拱柱廊
    j.arcadeRow("front-arcade", {
      bays,
      baySpan,
      pierHeight: 4,
      depth: 2,
      pierWidth,
      stoneFill: "ashlar",
      trimFill: "quoins",
      at: [0, 1, frontZ - 1],
    })

    // 首层各间拱廊下的店铺橱窗与木框门
    for (let i = 0; i < bays; i++) {
      const cx = -width / 2 + pierWidth / 2 + (i + 0.5) * baySpan
      const shopZ = frontZ - walkDepth
      j.box("door-frame-" + i, "timber", [cx, 3, shopZ], [baySpan - 2, 4, 1.2])
      j.box("shop-glow-" + i, "pane", [cx, 3, shopZ + 0.2], [baySpan - 3, 3, 1.2])
      if (i % 2 === 0) {
        beacon(j, "lantern-" + i, [cx, 1, frontZ - 2.5], true)
      }
    }

    // 2. 楼上灰泥立面、隅石、外挑木阳台与高窗
    if (floors > 1) {
      const upperH = (floors - 1) * storeyHeight
      j.box("upper-mass", wallMat, [0, arcadeHeight + upperH / 2, 0], [width, upperH, depth])
      for (const sx of [-width / 2 + 0.5, width / 2 - 0.5]) {
        j.box("quoin-" + (sx < 0 ? "l" : "r"), "quoins", [sx, arcadeHeight + upperH / 2, 0], [1.4, upperH, depth + 0.4])
      }
      for (let f = 1; f < floors; f++) {
        const fy = arcadeHeight + (f - 1) * storeyHeight
        j.box("belt-" + f, "quoins", [0, fy + 0.5, 0], [width + 1, 1, depth + 0.8])
        for (let i = 0; i < bays; i++) {
          const cx = -width / 2 + pierWidth / 2 + (i + 0.5) * baySpan
          const lit = hash2(i, f, seed) > 0.25 ? "pane" : "shutter"
          for (const side of [1, -1]) {
            const wz = side * (depth / 2 - 0.5)
            j.box(`win-frame-${f}-${i}-${side}`, "timber", [cx, fy + 2.5, wz], [3, 3, 1.2])
            j.box(`win-glass-${f}-${i}-${side}`, lit, [cx, fy + 2.5, wz + side * 0.15], [2, 2.4, 1.2])
            j.box(`shutter-l-${f}-${i}-${side}`, "shutter", [cx - 1.5, fy + 2.5, wz + side * 0.3], [1, 3, 1])
            j.box(`shutter-r-${f}-${i}-${side}`, "shutter", [cx + 1.5, fy + 2.5, wz + side * 0.3], [1, 3, 1])
          }
          if (f === 1) {
            j.box(`balcony-${i}`, "timber", [cx, fy + 0.5, frontZ + 1], [baySpan - 1, 1, 2])
            j.box(`rail-f-${i}`, "iron", [cx, fy + 1.5, frontZ + 1.5], [baySpan - 1, 1, 1])
          }
        }
      }
    }

    // 3. 挑檐木椽、双坡瓦顶、山墙压顶与壁炉烟囱（逐层整数格高度确保 100% 命中无漏格）
    j.box("eave-beam", "timber", [0, eaveY + 0.5, 0], [width + 2, 1, depth + 2])
    for (let k = 0; k < roofRise; k++) {
      const t = k / roofRise
      const slabDepth = Math.max(2, Math.round((depth + 3) * (1 - t * 0.85)))
      const y = eaveY + 1 + k
      j.box("roof-" + k, roofMat, [0, y + 0.5, 0], [width + 3, 1, slabDepth])
      if (slabDepth > 4) {
        j.box("gable-" + k, wallMat, [0, y + 0.5, 0], [width, 1, slabDepth - 2])
      }
    }
    j.box("ridge-beam", "quoins", [0, eaveY + 1 + roofRise + 0.5, 0], [width + 3, 1, 2])
    const chimH = roofRise + 3
    j.box("chimney", "ashlar", [Math.round(width * 0.28), eaveY + chimH / 2, -Math.round(depth * 0.2)], [2, chimH, 2])
    j.box("chimney-cap", "quoins", [Math.round(width * 0.28), eaveY + chimH + 0.5, -Math.round(depth * 0.2)], [3, 1, 3])
    return j.parts
  },
  cameras: [
    {
      id: "main",
      name: "骑楼正视",
      eye: [28, 22, 36],
      target: [0, 8, 0],
      fov: 40,
      ortho: 32,
      rect: [0, 0, 1, 1],
    },
  ],
})
