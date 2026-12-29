import { defineBuilding, type Node, type Point } from "astra-canvas"

// 水面 Y=0，船头朝 +X。逐段抬高两端甲板，艉平艏尖，最外侧各留一格给木桨。
const strakes = [
  [-11, -11, 1, 2],
  [-10, -9, 2, 1],
  [-8, -8, 3, 1],
  [-7, 5, 3, 0],
  [6, 6, 3, 1],
  [7, 8, 2, 1],
  [9, 9, 2, 2],
  [10, 11, 1, 2],
  [12, 12, 0, 3],
]

export default defineBuilding({
  name: "渔火乌篷 · 港湾木船",
  seed: 1,
  // 0 随种子，1 青篷，2 绛红篷。
  params: { canopy: 0 },
  normalize: ({ canopy }) => ({ canopy: canopy ? (canopy === 2 ? 2 : 1) : 0 }),
  environment: "coast",
  cameras: [
    {
      id: "bow",
      name: "船首望篷",
      eye: [28, 21, 38],
      target: [0, 3.5, 0],
      fov: 28,
      ortho: 17,
      rect: [0, 0, 1, 0.65],
    },
    {
      id: "side",
      name: "临水侧影",
      eye: [0, 8, 48],
      target: [0, 3.5, 0],
      fov: 28,
      ortho: 15,
      rect: [0, 0.65, 1, 0.35],
    },
  ],
  palette: {
    teal: { name: "黛青篷布", color: "#20736f", pattern: "grain" },
    jadeHem: { name: "孔雀绿篷边", color: "#509988", shape: "slab" },
    red: { name: "绛红篷布", color: "#953c35", pattern: "grain" },
    redHem: { name: "茜色篷边", color: "#b6513f", shape: "slab" },
    cane: { name: "竹篾", color: "#d2a360", shape: "slab", pattern: "plank" },
    rim: { name: "桐油舷边", color: "#a9713c", shape: "slab", pattern: "plank" },
    blade: { name: "桨叶", color: "#d4a769", pattern: "plank" },
    spar: { name: "乌木横桁", color: "#503527", shape: "slab" },
    cask: { name: "货桶", color: "#855e3e", pattern: "plank" },
    tea: { name: "茶篓", color: "#c88848", pattern: "grain" },
    lamp: { name: "吊灯", color: "#ffbd52", glow: 0.8 },
    finial: { name: "鎏金桅尖", color: "#ffbc50", shape: "fence" },
  },
  fills: {
    hull: {
      name: "乌木龙骨与上翘舷板",
      preview: "wood",
      apply({ local: [x, y, z], params: { beam, lift } }) {
        const end = x < -10 || x >= 11
        const edge = Math.abs(Math.floor(z)) === beam || end
        const h = Math.floor(y) - lift
        if (h < 0) return "ebony"
        if (!h) return edge ? "wood" : "oak"
        if (edge) return end ? "cedar" : (Math.floor(x) + 6) % 4 === 0 ? "spar" : "rim"
      },
    },
    cover: {
      name: "竹箍弧顶",
      preview: "teal",
      apply({ local: [x, y, z], params: { red } }) {
        const rib = (Math.floor(x) + 6) % 4 === 0
        const top = Math.min(6, 7 - Math.abs(Math.floor(z)))
        if (Math.floor(y) === top) return rib ? "cane" : red ? "redHem" : "jadeHem"
        return rib ? "oak" : red ? "red" : "teal"
      },
    },
  },
  build({ params, random }) {
    const red = params.canopy ? params.canopy === 2 : random("awning") > 0.5
    const parts: Node[] = []
    function timber(id: string, fill: string, [x, y, z]: Point, [w, h, d]: Point = [1, 1, 1]) {
      parts.push({ id, kind: "box", fill, center: [x + w / 2, y + h / 2, z + d / 2], size: [w, h, d] })
    }
    for (const [start, end, beam, lift] of strakes)
      parts.push({
        id: "plank-" + start,
        kind: "box",
        fill: "hull",
        center: [(start + end + 1) / 2, lift + 0.5, 0.5],
        size: [end - start + 1, 3, 2 * beam + 1],
        params: { beam, lift },
      })
    for (const s of [-1, 1]) {
      for (const x of [-6, -2, 2]) timber("post-" + x + "-" + s, "baluster", [x, 1, 2 * s], [1, 3, 1])
      timber("seat-" + s, "deck", [-5, 1, s], [7, 1, 1])
      timber("lamp-" + s, "lamp", [-4, 3, 3 * s])
      timber("hook-" + s, "wood", [-7, 1, 3 * s])
      timber("oar-" + s, "rim", [-10, 1, 4 * s], [4, 1, 1])
      timber("paddle-" + s, "blade", [-12, 0, 4 * s], [3, 1, 1])
      timber("grip-" + s, "cane", [-7, 2, Math.min(2 * s, 3 * s)], [1, 1, 2])
      timber("basket-" + s, "cask", [-9, 2, s])
      timber("mastlight-" + s, "lamp", [5, 6, 2 * s])
    }
    // 篷面从中间向两舷逐格垂下，竹箍延伸到滴水边。
    for (const z of [-3, -2, 0, 2, 3]) {
      const y = z === 0 ? 5 : 4
      const h = Math.abs(z) === 3 ? 1 : 2
      parts.push({
        id: "arch-" + z,
        kind: "box",
        fill: "cover",
        center: [-1.5, y + h / 2, z + 0.5],
        size: [9, h, z === 0 ? 3 : 1],
        params: { red: +red },
      })
    }
    timber("cargo", random("cargo") < 0.5 ? "tea" : "cask", [-8, 2, 0])
    timber("chest", "cask", [7, 2, -1])
    timber("tie", "baluster", [10, 3, 0])
    timber("foot", "wood", [5, 1, 0], [1, 2, 1])
    timber("mast", "baluster", [5, 3, 0], [1, 6, 1])
    timber("yard", "spar", [5, 7, -2], [1, 1, 5])
    timber("joint", "lantern", [5, 7, 0])
    timber("paint", "cedar", [11, 2, -1], [1, 1, 3])
    timber("eye", "ebony", [11, 3, -1], [1, 1, 3])
    timber("nose", "cane", [12, 4, 0])
    timber("tip", "finial", [5, 9, 0])
    timber("pennant", red ? "teal" : "red", [3, 9, 0], [2, 1, 1])
    timber("tail", red ? "jadeHem" : "redHem", [2, 9, 0])
    return parts
  },
})
