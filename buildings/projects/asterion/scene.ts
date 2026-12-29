import { defineBuilding, type Node } from "astra-canvas"
import rotunda from "@/shared/architecture/classical/forum-rotunda"
import portico from "@/shared/parts/stone-arch/forum-portico"
import orbit from "@/shared/props/decor/meridian-orbit"
import scope from "@/shared/props/decor/meridian-scope"
import beacon from "@/shared/props/lighting/haru-beacon"

// 手定一座观星馆。黄道仪沿门轴正对来客，两座镜台从圆厅侧面伸出去。
export default defineBuilding({
  name: "昼星馆",
  environment: "ink",
  params: { tone: 1, tilt: 34, angle: 46 },
  cameras: [
    {
      id: "main",
      name: "双镜台",
      rect: [0, 0, 0.68, 1],
      eye: [61, 70, 138],
      target: [0, 13, 8],
      ortho: 74,
      fitAspect: 1.35,
      fov: 40,
    },
    {
      id: "inside",
      name: "黄道与天窗",
      rect: [0.68, 0, 0.32, 1],
      eye: [-4, 11, 18],
      target: [0, 17, -2],
      fov: 84,
    },
  ],
  palette: {
    white: { name: "象牙石", color: "#efeae4", java: "minecraft:smooth_quartz" },
    step: {
      name: "踏面",
      color: "#e9e7e4",
      shape: "slab",
      java: "minecraft:smooth_quartz_slab[type=bottom]",
    },
    blue: { name: "靛青石", color: "#383c55", java: "minecraft:blue_terracotta" },
    teal: { name: "绿铜", color: "#4d9489", java: "minecraft:waxed_oxidized_cut_copper" },
    gold: { name: "星芒", color: "#d7a941", java: "minecraft:cut_sandstone" },
    light: { name: "地灯", color: "#fff3d0", glow: 0.55, java: "minecraft:ochre_froglight" },
    band: { name: "束腰", color: "#aa9f92", java: "minecraft:chiseled_quartz_block" },
  },
  fills: {
    dais: {
      name: "观测台与前阶",
      preview: "white",
      apply({ local }) {
        const [u, y, z] = local.map(Math.floor),
          x = Math.abs(u)
        if (z > 39) {
          if (x > 11) return
          const step = 47 - z
          if (y > step / 2) return
          if (2 * y === step) return "step"
          return x >= 10 ? "teal" : x === 9 ? "gold" : "white"
        }
        const dome = Math.round(Math.hypot(x, z)),
          wing = Math.round(Math.hypot(x - 34, z - 6))
        const porch = Math.max(x - 22, z - 39, -z + 12, x + z - 56)
        const rim = Math.min(dome - 25, wing - 12, porch, Math.max(x - 34, Math.abs(z - 6) - 11))
        if (rim > 0) return
        if (y < 3) return !y ? "blue" : y === 2 ? "band" : (x + z) % 7 ? "teal" : "gold"
        if (!rim) return x < 10 && z === 39 ? "white" : "teal"
        if (rim === -1) return (x + z) % 6 ? "gold" : "light"
        if (wing === 9 || wing === 8) return wing === 9 ? "blue" : "gold"
        if (wing < 8 && (!((x - 34) % 5) || z === 6)) return "teal"
        if (x === 3 && z > 21) return "gold"
        return x < 3 && z > 21 ? "blue" : "white"
      },
    },
  },
  build({ place, params }) {
    const tone = +!!params.tone
    const nodes: Node[] = [
      { id: "base", kind: "box", fill: "dais", size: [93, 4, 73], center: [0.5, 2, 11.5] },
      place("hall", rotunda, {
        params: { radius: 22, height: 23, tone, glass: 1 },
        transform: { translate: [0, 3, 0] },
      }),
      place("porch", portico, {
        params: { bays: 4, rows: 2, cell: 0, height: 10, tone },
        transform: { translate: [0, 3, 29] },
      }),
      place("orrery", orbit, {
        params: { radius: 10, tilt: params.tilt, stars: 5, tone: 1 - tone },
        transform: { translate: [0, 4, -2] },
      }),
    ]
    for (const side of [-1, 1]) {
      const id = side < 0 ? "west" : "east"
      // 绕格点旋转 ±90° 后，补一格让两个台座落在 (±34, 6) 的格心。
      nodes.push(
        place(id + "-telescope", scope, {
          params: { length: 25, radius: 5, angle: params.angle, tone: 1 - tone },
          transform: { translate: [side * 34 + (side < 0 ? 1 : 0), 4, side > 0 ? 7 : 6], rotate: side * 90 },
        }),
        place(id + "-lamp", beacon, {
          params: { width: 9, height: 6, tone },
          transform: { translate: [side * 17, 4, 32] },
        }),
      )
    }
    return nodes
  },
})
