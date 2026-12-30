import { defineBuilding, type Node, type Sample } from "astra-canvas"
import { box, beam } from "../../carpentry.ts"
import { timber } from "../body.ts"

function frame({ local }: Sample) {
  const [x, y, z] = local.map(Math.floor)
  const u = Math.abs(x),
    v = Math.abs(z)
  if (!y) return u === 12 || v === 14 ? "pale" : z % 6 === 0 ? "weather" : "maple"
  const ridge = 25 - Math.round(1.05 * u ** 0.97)
  if (y > ridge) return
  const front = v === 14
  if (!front && u < 12) {
    if (y === 11 && z < -1 && !(x > 6 && z < -10)) return "shingle"
    if (y === 11 && (x % 5 === 0 || v === 10 || z === -1)) return "sill"
    return
  }
  // 南面拉起布幔卖面包。前厅和风磨之间留一扇运面的小门。
  if (z === 14 && x >= -6 && x <= 9 && y < 9) return x === 4 ? "sill" : undefined
  if (x === -12 && z >= -12 && z <= -9 && y <= 6) return
  if (x === 12 && z >= -1 && z <= 2 && y <= 6) return
  if (z === -14 && u <= 2 && y <= 6) return
  if (y === 1 || y === 2) return y === 1 ? "wall" : "basalt"
  if ((u === 12 && v === 14) || y === 10 || y === 11 || y === ridge - 1) return "sill"
  if (front && y >= 12) {
    if (u <= 3 && y <= 19) {
      if (u === 3 || y === 12 || y === 19) return "sill"
      if (x === 0 || y === 16) return "weather"
      return "casement"
    }
    if (!u || y + u === 22 || u === 7) return "sill"
  }
  const windows = front ? u === 9 || u === 10 || (z < 0 && (u === 4 || u === 5)) : Math.abs(v - 7) < 3
  if (windows && y > 3 && y < 9) {
    if (y === 6 || (!front && v === 7)) return "weather"
    return y === 4 && x > 0 ? "lit" : "casement"
  }
  if (front ? u === 8 || (u === 3 && y <= 9) : v === 3 || v === 10) return "sill"
  if (y === 3) return "shingle"
  return "lime"
}

function shingles({ local, random }: Sample) {
  const [x, y, z] = local.map(Math.floor)
  const u = Math.abs(x),
    v = Math.abs(z)
  const top = 27 - Math.round(1.05 * u ** 0.97)
  const t = top - y
  if (t < 0 || t > 2) return
  if (v === 17 || v === 16) {
    if (u === 15 || Math.abs(x) < 2) return "maple"
    return v === 17 && t <= 1 ? "shingle" : "sill"
  }
  if (u === 0) return "ridge"
  if (u === 15 || t === 2) return "sill"
  if (t === 1) return "pecan"
  return random(3) > 0.74 ? "shingle" : u % 3 === 0 ? "ridge" : "tile"
}

function oven() {
  const parts: Node[] = [
    box("bricks", "brick", [-10, 1, -8], [-3, 8, -3]),
    box("hood", "basalt", [-10, 8, -8], [-3, 8, -2]),
    box("firebox", "iron", [-9, 3, -3], [-4, 6, -3]),
    box("hot-coals", "lit", [-8, 3, -3], [-5, 4, -3]),
    box("mantle", "wall", [-10, 2, -2], [-3, 2, -2]),
    box("flue", "brick", [-8, 9, -7], [-5, 31, -4]),
    box("drip-cap", "pale", [-9, 29, -8], [-4, 29, -3]),
    box("stack", "basalt", [-9, 32, -8], [-4, 32, -3]),
    box("soot", "iron", [-8, 32, -7], [-5, 32, -4]),
    box("ladder-post", "sill", [7, 1, -12], [7, 13, -12]),
    box("ladder", "rung", [8, 1, -12], [8, 12, -12]),
    box("knead", "shingle", [-10, 2, 2], [-4, 2, 5]),
    box("flour-veil", "linen", [-8, 3, 3], [-5, 3, 4]),
    box("buns", "crust", [-9, 3, 3], [-9, 3, 4]),
    box("floor-mat", "runner", [-3, 1, -8], [3, 1, 5]),
    beam("oven-peel", "weather", [
      [-8, 3, -2],
      [-9, 2, 1],
    ]),
    box("pantry", "books", [4, 1, -11], [5, 6, -7]),
    box("pantry-trim", "sill", [4, 7, -11], [5, 7, -7]),
    box("loft-rack", "books", [-3, 12, -12], [5, 14, -12]),
    box("cot", "maple", [3, 12, -9], [6, 12, -7]),
    box("duvet", "red", [3, 13, -9], [5, 13, -7]),
    box("pillows", "linen", [6, 13, -9], [6, 13, -7]),
  ]
  for (let i = 0; i < 4; i++) {
    const x = i % 2 ? -4 : -10,
      z = i < 2 ? 2 : 5
    parts.push(box("bench-" + i, "sill", [x, 1, z]))
  }
  for (const [x, z] of [
    [-5, 8],
    [5, 8],
    [0, -7],
    [8, -6],
  ]) {
    const key = x + "-" + z
    parts.push(
      box("chain-" + key, "iron", [x, 9, z], [x, 11, z]),
      box("wick-" + key, "lit", [x, 7, z], [x, 8, z]),
      box("cup-" + key, "brass", [x, 6, z]),
    )
  }
  for (const side of [-1, 1]) {
    const x = side * 10
    parts.push(box("stock-" + side, "cask", [x, 1, 7], [x, 2, 10]))
    parts.push(box("kneeler-" + side, "sill", [x, 1, 12], [x, 11, 12]))
    parts.push(
      beam(
        "joint-" + side,
        "sill",
        [
          [x, 7, 12],
          [side * 6, 11, 12],
        ],
        0.88,
      ),
    )
  }
  for (const y of [1, 4, 7]) {
    parts.push(box("rack-" + y, "sill", [-6, y, 9], [3, y, 10]))
    for (let i = 0; i < 5; i++) {
      const x = -6 + 2 * i
      parts.push(box("loaf-" + y + "-" + i, i === 1 ? "crust" : "pastry", [x, y + 1, 9], [x, y + 1, 10]))
    }
  }
  return parts
}

export default defineBuilding({
  name: "一炉新麦",
  namespace: "confluence-bakery",
  environment: "coast",
  seed: 1920,
  palette: {
    ...timber,
    lime: { name: "灰泥", color: "#ffedcf", texture: 0.23 },
    tile: { name: "麦色木瓦", color: "#995029", pattern: "plank" },
    ridge: { name: "杉木瓦脊", color: "#6a3528", pattern: "plank" },
    crust: { name: "麦包", color: "#ea982d", shape: "slab" },
    pastry: { name: "黄油卷", color: "#ffcb6a", shape: "slab" },
    runner: { name: "红毯", color: "#d15735", shape: "slab" },
    books: { name: "食谱", color: "#974c37", pattern: "plank" },
    linen: { name: "面粉布", color: "#fffce8", shape: "slab" },
    red: { name: "石榴幔", color: "#db402b", texture: 0.16 },
    white: { name: "象牙幔", color: "#fff0ca", texture: 0.16 },
    brick: { name: "炉砖", color: "#b65337", pattern: "brick" },
    moss: { name: "盆土", color: "#659036", pattern: "leaf" },
    peach: { name: "窗台花", color: "#ef795d", shape: "flower" },
    lily: { name: "石竹", color: "#ffcd80", shape: "flower" },
  },
  fills: {
    facade: { name: "桁架与橱窗", preview: "lime", apply: frame },
    tiles: { name: "人字山墙", preview: "tile", apply: shingles },
    awning: {
      name: "石榴布棚",
      preview: "red",
      apply({ local }) {
        const [x, y, z] = local.map(Math.floor)
        const t = Math.floor((x + 8) / 2)
        if (z === 21 ? y <= 6 - (t % 2) || y > 8 : y !== 10 - Math.floor((z - 15) / 2)) return
        return t % 2 ? "white" : "red"
      },
    },
  },
  build({ random }) {
    const nodes: Node[] = [
      box("room", "facade", [-12, 0, -14], [12, 25, 14]),
      box("tiles", "tiles", [-15, 9, -17], [15, 27, 17]),
      box("shop-sign", "sill", [-7, 9, 15], [10, 10, 15]),
      box("striped", "awning", [-8, 5, 15], [11, 10, 21]),
      box("stove", "sill", [-7, 1, 16], [3, 2, 18]),
      box("counter", "maple", [-7, 2, 16], [3, 2, 18]),
      box("front-board", "shingle", [-6, 1, 18], [2, 1, 18]),
      box("loft-window", "weather", [-5, 11, 15], [5, 11, 16]),
      box("window-box", "moss", [-4, 12, 15], [4, 12, 16]),
      box("flag-west", "sill", [-8, 1, 20], [-8, 8, 20]),
      box("flag-east", "sill", [11, 1, 20], [11, 8, 20]),
      ...oven(),
    ]
    for (let x = -4; x <= 4; x++) {
      nodes.push(box("pots-" + x, x % 3 ? "peach" : "lily", [x, 13, 16]))
      nodes.push(box("rose-" + x, x % 2 ? "rose" : "tips", [x, 12, 17]))
    }
    for (const x of [-6, -3, 0, 2]) {
      nodes.push(box("market-" + x, "crust", [x, 3, 16], [x + 1, 3, 17]))
      nodes.push(box("rolls-" + x, "pastry", [x, 3, 18]))
    }
    for (const x of [-7, 10]) {
      nodes.push(box("hearth-" + x, "lit", [x, 5, 19], [x, 6, 19]))
      nodes.push(box("hood-" + x, "iron", [x, 7, 19]))
    }
    for (const side of [-1, 1]) {
      for (const v of [-8, 7, 14]) {
        const x = side * 13
        const id = side + "-" + v
        nodes.push(box("basket-" + id, "sill", [x, 2, v - 2], [x, 2, v + 2]))
        for (let j = -2; j < 3; j++) {
          nodes.push(box("greens-" + id + "-" + j, "moss", [x, 3, v + j]))
          if (j !== 2) nodes.push(box("plant-" + id + "-" + j, j % 2 ? "lily" : "peach", [x, 4, v + j]))
        }
      }
      for (let i = 0; i < 12; i++) {
        const id = side + "-" + i
        const x = side * (12 + Math.round(Math.sin(i * 0.63)))
        const color = random("bud-" + id) > 0.68 ? "rose" : i % 3 ? "needles" : "tips"
        nodes.push(box("rose-vine-" + id, color, [x, 2 + i, 15], [x + side, 2 + i, 16]))
      }
    }
    return nodes
  },
  cameras: [
    { id: "door", name: "店前", eye: [24, 16, 60], target: [0, 11, 3], fov: 38, rect: [0, 0, 0.6, 1] },
    { id: "oven", name: "早餐", eye: [7, 5, 8], target: [-6, 5, -3], fov: 62, rect: [0.6, 0, 0.4, 1] },
  ],
})
