import { defineBuilding, type Node } from "astra-canvas"
import { at, box, paint, signs, terraceEdge, type Paint } from "../mason.ts"
import { bronze, garden, stone, wood } from "../paint.ts"
import lamp from "../ornaments/scene.ts"

// 局部 y=0 为内廷地砖。两条长坡进院，后翅短台接登楼梯。
function radius(z: number) {
  if (z < -195) return 51 - Math.max(0, -z - 195)
  if (z <= -155) return 51
  if (z <= -145) return 51 + z + 155
  if (z <= -129) return 61
  return 51
}

const platform: Paint = (u, y, z, {}, random) => {
  const x = Math.abs(u)
  const width = radius(z), side = width - x
  const edge = Math.min(side, -95 - z, z + 201)
  if (edge < 0) return
  const lane = Math.abs(z + 162)
  if (y > 0) {
    if (edge !== 0 || x >= 49 && (lane < 6 || z >= -130 && z <= -109)) return
    if (z === -95 && (x <= 15 || Math.abs(x - 36) <= 9)) return
    return terraceEdge(side ? x : z + 162, y)
  }
  if (y < 0) {
    if (y === -1) return edge ? "jasper" : "carved"
    if (edge >= 2) {
      // 高台在南北翼宽度变化处挡住斜向缝隙。
      if ((z === -129 && x >= 49) || (z === -109 && x >= 49)) return "jasper"
      return
    }
    if (y === -2) return "grey"
    if (y === -3) return "gilt"
    const step = (side ? x : z + 204) % 8
    if (step === 0 || y === -12) return "seal"
    if (step === 4 && y === -6) return "ember"
    return random() < 0.27 ? "quartz" : "jasper"
  }
  if (edge <= 1) return edge ? "ash" : "marble"
  if (z < -134) {
    // 中庭金轮，四向如意头分别引去三门与城楼。
    const r = Math.round(Math.hypot(x, lane))
    if (r < 15) {
      const petal = Math.round(8 + 2 * Math.cos(8 * Math.atan2(x, lane)))
      if (r === 14 || r === 11) return "navy"
      if (r === 13) return x % 6 ? "gilt" : "ember"
      if (r > petal) return "pearl"
      if (r === petal) return "gilt"
      if (r === 0 || r === 4 && x * lane === 0) return "sun"
      if (r < 3) return "silk"
      if (r <= 4) return "gilt"
      return x === lane || x * lane === 0 ? "turquoise" : "navy"
    }
    if (x > 10 && lane <= 4) {
      if (lane === 4) return "grey"
      if (lane === 3) return x % 5 ? "gilt" : "ember"
      if (!lane && x % 5 === 0) return "sun"
      return "pearl"
    }
    const align = Math.abs(x - (z > -142 ? 36 : 32))
    if (align === 5 || x === 5) return "grey"
    if (align === 4 || x === 4) return z % 5 ? "gilt" : "ember"
    if (align <= 3 || x <= 3) return "pearl"
    if (x === 18 && z > -183 && z % 7 === 0) return "ember"
  } else if (z > -107) {
    const align = Math.min(Math.abs(x - 36), x)
    if (align === 4) return z % 6 ? "gilt" : "sun"
    if (align === 5) return "grey"
    if (z === -99 || z === -97) return x % 5 ? "pearl" : "sun"
    if (z === -98) return "turquoise"
  }
  if (z % 6 === 0 || x % 6 === 0) return "marble"
  return random() < 0.18 ? "quartz" : "ash"
}

const sideSteps: Paint = (u, y, v) => {
  const x = Math.abs(u), z = Math.abs(v)
  const p = Math.max(0, 80 - x)
  const h = Math.ceil(p / 2), d = y + 14 - h
  if (d > 0) {
    if (v === -5 && x >= 80 && x <= 85) return
    if (z === 5) {
      if (d === 1) return p % 5 ? "rail" : "carved"
      if (d === 2) return p % 2 ? "marbleStep" : "marble"
      if (d === 3 && p && p % 5 === 0) return "sun"
    }
    return
  }
  if (d < -1 && z < 4) return
  if (d < 0) return d === -2 ? "seal" : d === -3 ? "gilt" : "jasper"
  if (z === 5) return "carved"
  if (z === 4) return p % 2 ? "darkStep" : "grey"
  if (z === 3) return p % 2 ? "giltStep" : x % 6 ? "gilt" : "ember"
  return p % 2 ? "pearlStep" : "pearl"
}

export default defineBuilding({
  name: "金轮内廷",
  namespace: "kaitai-court",
  environment: "ink",
  palette: { ...stone, ...wood, ...bronze, ...garden },
  fills: {
    deck: paint("三向高台", "marble", platform),
    sideSteps: paint("两翼长阶", "pearl", sideSteps),
  },
  build() {
    const nodes: Node[] = []
    for (let z = -201; z <= -95; z += 24) {
      nodes.push(box("foundation-" + z, "deck", [-61, -14, z], [61, 4, Math.min(-95, z + 23)]))
    }
    for (const s of signs) {
      const id = s < 0 ? "west" : "east"
      nodes.push(box(id + "-step", "sideSteps", [52 * s, -14, -5], [88 * s, 4, 5], {}, [0, 0, -162]))
      for (const [x, z] of [[12, -142], [27, -144], [43, -145], [45, -169], [46, -156], [53, -147], [7, -171]]) {
        nodes.push(at(id + "-lamp-" + x, lamp, [s * x, 0, z], { kind: 5 }))
      }
      for (const z of [-167, -157]) {
        for (const x of [53, 65, 79]) {
          nodes.push(at(id + "-side-" + x + "-" + z, lamp, [s * x, Math.ceil((80 - x) / 2) - 14, z], { kind: 5 }))
        }
      }
    }
    return nodes
  },
})
