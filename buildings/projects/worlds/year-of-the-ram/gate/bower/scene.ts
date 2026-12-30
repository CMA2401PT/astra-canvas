import { defineBuilding, type Material, type Node } from "astra-canvas"
import { at, box, limit, paint, signs, type Paint } from "../mason.ts"
import { bronze, stone, wood } from "../paint.ts"
import hall from "../hall/scene.ts"
import lamp from "../ornaments/scene.ts"

// 宫、商、角、徵、羽、清宫。音符盒下分别垫金和紫晶，沿足板横走可听见两种音色。
const keyboard: Record<string, Material> = {
  plate: { name: "踏板", color: "#b4864f", shape: "slab" },
  amethyst: { name: "紫水晶", color: "#9769d9" },
  bell: { name: "迎岁钟", color: "#f7c149", shape: "fence" },
}
for (const voice of ["bell", "chime"]) for (const [i, pitch] of ["宫", "商", "角", "徵", "羽", "清宫"].entries()) {
  keyboard[voice + i] = { name: (voice === "bell" ? "金钟 · " : "玉磬 · ") + pitch, color: "#694027", pattern: "plank" }
}

const stand: Paint = (u, y, z, { high }) => {
  const x = Math.abs(u), edge = Math.max(x, Math.abs(z))
  if (edge > 9 || x + Math.abs(z) > 16) return
  if (y < -1) return edge >= 8 || x + Math.abs(z) >= 15 ? y === -2 ? "grey" : "jasper" : undefined
  if (y === -1) return edge === 9 ? "carved" : "jasper"
  if (y === 0) return edge >= 9 ? "pearl" : "ash"
  if (edge !== 9 || z > 0 && x <= 3) return
  if (y === 1) return (x + z) % 4 === 0 ? "carved" : "rail"
  if (y === 2) return (x + z) % 4 === 0 ? "sun" : high ? "marbleStep" : undefined
}

const stair: Paint = (u, y, v, { high }) => {
  const step = 10 - v, x = Math.abs(u)
  const level = y - Math.ceil(step / 2)
  if (level > 0) {
    if (x === 4 && level === 1) return step % 4 ? "rail" : "sun"
    if (x === 4 && level === 2) return !high || step % 2 ? "pearlStep" : "pearl"
    return "air"
  }
  if (level < 0) return x === 4 ? "seal" : "jasper"
  if (x === 4) return "carved"
  if (x === 3) return step % 2 ? "giltStep" : "gilt"
  return step % 2 ? "pearlStep" : "pearl"
}

const drums: Paint = (u, y, v) => {
  const x = Math.abs(u), z = Math.abs(v)
  if (y === 1 && (x === 2 || z === 1)) return "umber"
  if (x === 3 && y > 1 && y < 5 && !z) return "maple"
  const r = Math.hypot(x, y - 4)
  if (r > 2.6) return
  if (z <= 1) return !z ? "silk" : "gilt"
  if (z === 2) return r < 0.5 ? "ember" : r < 1.7 ? "white" : "vermilion"
}

export default defineBuilding({
  name: "金钟玉磬",
  namespace: "kaitai-bells",
  environment: "ink",
  params: { high: 0, east: 0 },
  normalize: ({ high, east }) => ({ high: limit(high, 0, 1), east: limit(east, 0, 1) }),
  palette: { ...stone, ...wood, ...bronze, ...keyboard },
  fills: {
    stand: paint("须弥石座", "marble", stand),
    stair: paint("入亭踏步", "pearl", stair),
    drum: paint("元日漆鼓", "carmine", drums),
  },
  build({ params: { high, east } }) {
    const rise = high ? 8 : 2
    const nodes: Node[] = [
      box("base", "stand", [-9, -rise, -9], [9, 2, 9], { high }),
      at("hall", hall, [0, 0, 0], { a: 10, b: 10, kind: 0, h: high ? 10 : 8, rise: high ? 7 : 5, upper: +(high && !east), chamber: 0 }),
      box("stairs", "stair", [-4, -rise, 10], [4, 2, 9 + rise * 2], { high }),
    ]
    for (const s of signs) {
      nodes.push(
        at("lamp-" + s, lamp, [4 * s, 0, 9], { kind: 5 }),
        box("bench-" + s, "shelf", [4 * s, 1, -4], [5 * s, 1, -4]),
      )
    }
    if (high) {
      if (east) {
        nodes.push(box("drum", "drum", [-3, 1, -2], [3, 7, 2]))
      } else {
        nodes.push(
          box("altar", "vermilion", [-2, 1, -2], [2, 1, 0]),
          box("moulding", "gilt", [-2, 2, -2], [2, 2, 0]),
          box("bell", "bell", [0, 3, 0]),
          at("lantern", lamp, [0, 9, -1], { kind: 1 }),
        )
      }
      return nodes
    }
    for (let i = 0; i < 6; i++) {
      const x = i * 2 - 5
      nodes.push(
        box("resonator-" + i, east ? "amethyst" : "gilt", [x, 0, -1]),
        box("note-" + i, (east ? "chime" : "bell") + i, [x, 1, -1]),
        box("line-" + i, i % 2 ? "ember" : "sun", [x, 0, 0]),
        box("key-" + i, "plate", [x, 1, 0]),
      )
    }
    return nodes
  },
})
