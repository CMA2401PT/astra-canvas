import { defineBuilding, type Node } from "astra-canvas"
import veranda from "@/shared/architecture/chinese/jin-veranda"
import wall, { walkPlan } from "@/shared/parts/chinese/jin-walk"
import { eaves, roofField } from "@/shared/parts/chinese/joined-roof"
import stair from "@/shared/parts/chinese/kasumi-stair"
import cherry from "@/shared/nature/trees/cherry-tree"
import { arcade, flight } from "../plan.ts"

// 以台前正中为原点，正殿、两翼和月洞墙共用一张合坡檐口图。
const bays = eaves(arcade)
const roof = roofField(bays)
const wingEnd = roof.north + roof.depth - 1
const front = wingEnd + 5
const inner = bays[2][0] - 1
const gate = walkPlan({ kind: 0, gate: 1, length: inner * 2 + 1 })
const gateZ = wingEnd - Math.floor(gate.depth / 2)
const rose = Math.round((bays[0][3] + gateZ - 2) / 2)
const a = 4 - roof.west
export const courtDepth = front - roof.north + 5

export default defineBuilding({
  name: "听云渡 · 海棠台",
  environment: "ink",
  params: { rise: 16, tone: 0, blossom: 1 },
  palette: {
    granite: { name: "青石", color: "#70747d", pattern: "brick" },
    graniteCut: { name: "磨石", color: "#909398", pattern: "tile" },
    ink: { name: "黛石", color: "#353e4c" },
    pearl: { name: "白石", color: "#e5ded2", pattern: "tile" },
    cloud: { name: "铜绿", color: "#75aaa1", pattern: "metal" },
    gilt: { name: "贴金", color: "#ffc264", pattern: "metal" },
    seal: { name: "朱印", color: "#a63224" },
    lamp: { name: "含光", color: "#ffcd77", glow: 0.55 },
  },
  fills: {
    podium: {
      name: "抱角石、海棠束腰与云纹团花",
      preview: "granite",
      apply({ local, params: { h, rail } }) {
        const [u, y, z] = local.map(Math.floor)
        const x = Math.abs(u),
          v = -z,
          back = courtDepth - 1
        const d = Math.min(a - x, v, back - v)
        const side = d === a - x,
          span = side ? back : a
        const t = Math.round(((side ? v : x) * Math.round(span / 12) * 12) / span)
        if (y > h) {
          if (d || (!v && x <= rail)) return
          if (!(t % 6)) return y === h + 3 ? "gilt" : "pearl"
          if (y === h + 1) return "pearl"
          return
        }
        if (y === h) {
          const dz = z + front - rose,
            r = Math.round(Math.hypot(x, dz))
          if (r <= 8) {
            if (r === 8 || r < 2) return "gilt"
            return r <= 5 + 1.6 * Math.cos(8 * Math.atan2(x, dz)) ? "cloud" : "pearl"
          }
          if (!d || d === 3 || x === 4) return "ink"
          if (d < 4 || x % 8 === 4 || v % 8 === 0) return "pearl"
          return "graniteCut"
        }
        if (y === h - 1 || y === 2) return "pearl"
        if (y === h - 2 || y === 1 || y === h - 4) return "ink"
        if (y === h - 3) return t % 4 ? "granite" : "gilt"
        // 实心台腹，海棠纹仅在正面凿去一格。第二层以黛石衬底。
        if (!d) {
          if (a - x <= 1 && Math.min(v, back - v) <= 1) return "pearl"
          const k = Math.abs((t % 12) - 6) + Math.abs(y - Math.floor((h - 2) / 2))
          if (k <= 3) return k === 3 ? "ink" : k === 2 ? "pearl" : k ? "seal" : "lamp"
          if (t % 12 > 1 && y > 3 && y < h - 5) return
          if (!(t % 12)) return "pearl"
        }
        return d === 1 ? "ink" : "granite"
      },
    },
    undercroft: {
      name: "阶下实砌",
      preview: "granite",
      apply({ local, params: { rail, spacing } }) {
        const [x, y, z] = local.map(Math.floor),
          d = -z
        // 霞阶梯腹自每段首级下五格起砌，中央仅有踏面和背板。
        const foot = Math.max(0, Math.floor((d - (d % spacing)) / 2) - 5)
        const first = Math.abs(x) >= rail - 1 ? foot : Math.max(foot, Math.ceil(d / 2) - 1)
        if (y < first) return y === 1 ? "ink" : "granite"
      },
    },
  },
  build({ params: p, place, seedFor, measure }) {
    const steps = flight(p.rise, p.tone)
    const { rise: h, run, rail, width, spacing, tone } = steps
    const parts: Node[] = [
      {
        id: "terrace",
        kind: "box",
        fill: "podium",
        params: { h, rail },
        size: [2 * a + 1, h + 3, courtDepth],
        center: [0.5, 1 + (h + 3) / 2, 1 - courtDepth / 2],
      },
      place("veranda", veranda, {
        params: { ...arcade, tone },
        transform: { translate: [0, h + 1, -front] },
      }),
      place("moon-gate", wall, {
        params: { length: gate.length, kind: gate.kind, gate: gate.gate },
        transform: { translate: [0, h + 1, gateZ - front] },
      }),
      {
        id: "under-stairs",
        kind: "box",
        fill: "undercroft",
        params: { rail, spacing },
        size: [2 * rail + 1, h, run + 1],
        center: [0.5, h / 2, (1 - run) / 2],
        transform: { translate: [0, 0, run + 1] },
      },
      place("banner-stair", stair, {
        params: { rise: h, width, spacing, tone },
        seed: seedFor("banner-stair"),
        transform: { translate: [0, 0, run + 1] },
      }),
    ]
    const params = { width: 12, height: 15, blossom: p.blossom * 0.8, crown: 0.63 }
    const base = measure(cherry, { params }).min[1]
    for (const side of [-1, 1]) {
      const id = side < 0 ? "west-cherry" : "east-cherry"
      parts.push(
        place(id, cherry, {
          params,
          seed: seedFor(id),
          transform: { translate: [side * 16, h + 1 - base, rose - front] },
        }),
      )
    }
    return parts
  },
})
