import { defineBuilding } from "astra-canvas"
import steps, { stairPlan } from "@/shared/parts/chinese/kasumi-stair"
import house from "@/shared/architecture/chinese/jin-veranda"
import wall from "@/shared/parts/chinese/jin-walk"
import { eaves, roofField } from "@/shared/parts/chinese/joined-roof"

// 只画一座门庭。北楼围出三面，南面以月洞花墙收口，迎风阶接到台基的前缘。
export default defineBuilding({
  name: "听云阁",
  environment: "ink",
  params: { rise: 16, width: 79, tone: 0 },
  cameras: [
    {
      id: "front",
      name: "登阁",
      rect: [0, 0, 0.7, 1],
      eye: [85, 87, 174],
      target: [0, 25, 29],
      ortho: 115,
      fitAspect: 1.34,
      fov: 38,
    },
    {
      id: "roof",
      name: "檐上",
      rect: [0.7, 0, 0.3, 0.5],
      eye: [-38, 155, 95],
      target: [0, 28, 15],
      ortho: 99,
      fitAspect: 1.4,
      fov: 40,
    },
    { id: "gate", name: "过门", rect: [0.7, 0.5, 0.3, 0.5], eye: [3, 22, 70], target: [0, 25, 30], fov: 58 },
  ],
  palette: {
    granite: { name: "青石", color: "#6b6c73", java: "minecraft:stone_bricks" },
    ink: { name: "黛石", color: "#343943", java: "minecraft:polished_deepslate" },
    pearl: { name: "白石", color: "#dbd9d2", java: "minecraft:polished_diorite" },
    cloud: { name: "云纹", color: "#83a79e", java: "minecraft:oxidized_cut_copper" },
    gilt: { name: "贴金", color: "#ffc664", java: "minecraft:cut_sandstone" },
    seal: { name: "朱印", color: "#88322e", java: "minecraft:red_terracotta" },
  },
  fills: {
    terrace: {
      name: "石台、束腰与海棠纹",
      preview: "granite",
      apply({ local, params: { a, b, c, h, rail } }) {
        const [u, y, z] = local.map(Math.floor),
          x = Math.abs(u)
        // 由整道立面的长度平分开间，两端留出完整抱角。
        const d = Math.min(a - x, z + b, c - z)
        const side = a - x === d,
          span = side ? b + c : a
        const t = Math.round(((side ? z + b : x) * Math.round(span / 12) * 12) / span)
        if (y > h) {
          if (d > 0 || (z === c && x <= rail)) return
          if (!(t % 6) || (x === a && (z === c || z === -b))) return y === h + 3 ? "gilt" : "pearl"
          if (y === h + 1) return "pearl"
          return
        }
        if (y === h) {
          const r = Math.round(Math.hypot(x, z - 26))
          if (r < 11) {
            if (r === 10 || r < 2) return "gilt"
            return r <= 6.5 + 2 * Math.cos(8 * Math.atan2(x, z - 26)) ? "cloud" : "pearl"
          }
          return d === 0 || d === 3 || x === 4
            ? "ink"
            : d < 4 || x % 8 === 4 || z % 8 === 0
              ? "pearl"
              : "granite"
        }
        if (y === h - 1 || y === 2) return "pearl"
        if (y === h - 2 || y === 1 || y === h - 4) return "ink"
        if (y === h - 3) return t % 4 ? "granite" : "gilt"
        if (d > 2 && y > 0) return
        if (d === 0) {
          if (a - x <= 1 && Math.min(z + b, c - z) <= 1) return "pearl"
          const k = Math.abs((t % 12) - 6) + Math.abs(y - Math.floor((h - 2) / 2))
          if (k <= 3) return k === 3 ? "ink" : k === 2 ? "pearl" : k ? "seal" : "gilt"
          if (t % 12 > 1 && y > 3 && y < h - 5) return
          return t % 12 === 0 ? "pearl" : "granite"
        }
        return "granite"
      },
    },
  },
  build({ place, params: p, seedFor }) {
    const params = {
      form: 3,
      upper: 1,
      width: Math.max(67, Math.min(111, p.width)),
      depth: 25,
      wing: 21,
      reach: 32,
      rise: 11,
      tone: +!!p.tone,
    }
    const { west, north, depth } = roofField(eaves(params))
    const a = 4 - west,
      b = 4 - north,
      c = north + depth + 6
    const flight = {
      width: 25,
      rise: Math.max(12, Math.min(26, Math.round(p.rise))),
      spacing: 9,
      tone: params.tone,
    }
    const { rise: h, run, rail } = stairPlan(flight)
    return [
      {
        id: "stone",
        kind: "box",
        fill: "terrace",
        params: { a, b, c, h, rail },
        size: [2 * a + 1, h + 4, b + c + 1],
        center: [0.5, (h + 4) / 2, (c - b + 1) / 2],
      },
      place("house", house, { params, transform: { translate: [0, h, 0] } }),
      place("entry", wall, {
        params: { length: 2 * (-west - params.wing + 2) + 1, kind: 0, gate: 1 },
        transform: { translate: [0, h, c - 9] },
      }),
      place("stairs", steps, {
        params: flight,
        seed: seedFor("stairs"),
        transform: { translate: [0, 0, c + run] },
      }),
    ]
  },
})
