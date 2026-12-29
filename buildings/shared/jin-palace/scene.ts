import { defineBuilding, seedFor, type Node } from "astra-canvas"
import { frame, portico } from "./timber.ts"
import { roof } from "./roof.ts"

const defaults = { bays: 5, floors: 2, tone: 0, style: -1, links: 0, cross: 0 }
const limit = (v: number, max: number) => Math.min(max, Math.max(0, Math.round(v)))

function palaceParams(p: Partial<typeof defaults>) {
  const v = { ...defaults, ...p }
  return {
    bays: 3 + 2 * limit((v.bays - 3) / 2, 2),
    floors: 1 + limit(v.floors - 1, 3),
    style: v.style < 0 ? -1 : limit(v.style, 2),
    tone: limit(v.tone, 2),
    links: +!!v.links,
    cross: +!!v.cross,
  }
}

// 柱心取明间十二格、次间八格。首层柱外挑檐八格，上层每次退入一圈。
// style 0 单脊歇山，1 重檐攒尖，2 十字歇山。tone 0 碧瓦，1 鎏金，2 黛蓝。
export function palacePlan(seed: number, p: Partial<typeof defaults> = {}) {
  const options = palaceParams(p)
  const { bays, tone, floors } = options
  const style = options.style < 0 ? seedFor(seed, "palace/style") % 3 : options.style
  const floorY = Array.from({ length: floors }, (_, i) => (i ? i * 20 + 4 : 0))
  const levels = floorY.map((y, i) => {
    const B = 22 - i * 3,
      A = Math.max(B, bays * 4 + 10 - i * (style === 1 ? 6 : 4))
    const a = A - (i ? 6 : 8),
      b = B - (i ? 6 : 8)
    return {
      A,
      B,
      a,
      b,
      y,
      top: i ? 11 : 15,
      upper: +!!i,
      gate: +(!i || (i === 1 && !!options.links)),
      cross: +(!i && !!options.cross),
      tone,
      motif: seedFor(seed, "tracery") % 3,
    }
  })
  const last = levels.at(-1)!
  const crown = style === 1 ? Math.round(last.B * 0.6) : 0
  const rise = crown || Math.round(last.B * 0.75)
  const height = last.y + last.top + rise + (crown ? 11 : style === 2 ? 2 : 0) + 7
  return { width: bays * 8 + 21, depth: 57, height, front: 10, floorY, levels, style, tone, rise, crown }
}

export default defineBuilding({
  name: "锦阙 · 重檐宫楼",
  params: defaults,
  normalize: palaceParams,
  seed: 3,
  cameras: [
    {
      id: "court",
      name: "南庭",
      eye: [83, 54, 120],
      target: [0, 29, 0],
      ortho: 85,
      fov: 36,
      rect: [0, 0, 0.65, 1],
    },
    {
      id: "gate",
      name: "朝门",
      eye: [0, 24, 140],
      target: [0, 25, 0],
      ortho: 81,
      fov: 35,
      rect: [0.65, 0, 0.35, 0.5],
    },
    {
      id: "gable",
      name: "山花",
      eye: [120, 96, -24],
      target: [0, 45, 0],
      ortho: 116,
      fov: 35,
      rect: [0.65, 0.5, 0.35, 0.5],
    },
  ],
  palette: {
    base: { name: "柱础", color: "#b6ac99", pattern: "brick" },
    vermilion: { name: "丹柱", color: "#a33225", texture: 0.12 },
    cinnabar: { name: "朱红椽", color: "#bd4931", pattern: "plank" },
    ink: { name: "乌木", color: "#302127", pattern: "plank" },
    screen: { name: "花窗棂", color: "#643924", shape: "fence" },
    lamp: { name: "绯灯", color: "#ff933c", glow: 0.68 },
    tassel: { name: "流苏", color: "#cc421d", shape: "fence" },
    coin: { name: "鎏金", color: "#ffc344", pattern: "metal", glow: 0.17 },
    pin: { name: "金簪", color: "#f8ce70", shape: "fence" },
    halfGold: { name: "金边", color: "#ead08a", shape: "slab" },
    darkTile: { name: "黛瓦", color: "#205248", pattern: "tile" },
    tileSlab: { name: "瓦垄", color: "#28594c", pattern: "tile", shape: "slab" },
    nightTile: { name: "靛瓦", color: "#193150", pattern: "tile" },
    nightSlab: { name: "蓝脊瓦", color: "#314c68", pattern: "tile", shape: "slab" },
    mint: { name: "青釉", color: "#64b8a5", pattern: "tile" },
    mist: { name: "鱼肚白", color: "#e5e8d7", pattern: "tile" },
    azure: { name: "点翠", color: "#22767d", pattern: "tile" },
    fin: { name: "滴水", color: "#63b4a2", shape: "slab" },
    rail: { name: "朱栏", color: "#ac4533", shape: "fence" },
    // 固定在南侧梯柱上，旋转整栋时朝向随之变换。
    ladder: {
      name: "登楼木梯",
      color: "#b78049",
      shape: "fence",
      java: "minecraft:ladder[facing=north,waterlogged=false]",
    },
  },
  fills: {
    hall: { name: "重楼回廊与斗栱", preview: "vermilion", apply: frame },
    porch: { name: "抱厦与门额", preview: "cinnabar", apply: portico },
    tiles: { name: "歇山与挑脊", preview: "darkTile", apply: roof },
    access: {
      name: "金箍梯柱与木梯",
      preview: "ink",
      apply({ local: [, Y, Z], params }) {
        if (Math.floor(Z) === 3) return "ladder"
        const y = Math.floor(Y)
        for (let i = 0; i < params.count; i++) {
          const above = y - params["floor" + i]
          if (above === 1) return "coin"
          if (above === 3) return "lamp"
        }
        return "ink"
      },
    },
  },
  build({ params, seed }) {
    const { levels, style, tone, rise, crown } = palacePlan(seed, params)
    const parts: Node[] = []
    function volume(
      id: string,
      fill: string,
      x: number,
      y: number,
      z: number,
      A: number,
      h: number,
      B: number,
      data: Record<string, number>,
    ) {
      parts.push({
        id,
        kind: "box",
        fill,
        params: data,
        size: [A * 2 + 1, h, B * 2 + 1],
        center: [0.5, h / 2, 0.5],
        transform: { translate: [x, y, z] },
      })
    }
    for (const [index, level] of levels.entries()) {
      const { A, B, y, top } = level
      const next = levels[index + 1]
      const base = y + top
      const id = "tier-" + index
      volume(id + "-hall", "hall", 0, y, 0, A, top, B, level)
      if (next || crown) {
        const cx = next ? next.a + 2 : crown - 4,
          cz = next ? next.b + 2 : crown - 4
        const pitch = next ? next.y - base : 6
        volume(id + "-skirt", "tiles", 0, base, 0, A, pitch + 3, B, {
          A,
          B,
          tone,
          mode: 0,
          cx,
          cz,
          rise: pitch,
        })
      }
      if (!next) {
        if (crown) {
          const r = crown - 4
          volume("lantern", "hall", 0, base + 6, 0, r + 2, 5, r + 2, {
            ...level,
            a: r - 1,
            b: r - 1,
            top: 5,
            upper: 1,
            gate: 0,
            cross: 0,
          })
        }
        const w = crown || A,
          d = crown || B
        volume("crown", "tiles", 0, base + (crown ? 11 : 0), 0, w, rise + (style === 2 ? 9 : 7), d, {
          A: w,
          B: d,
          tone,
          mode: crown ? 3 : style === 2 ? 2 : 1,
          rise,
        })
      }
    }
    for (const side of [-1, 1]) {
      const reach = style === 1 ? 10 : 12
      volume("portico-" + side, "porch", 0, 0, 20 * side, reach, 11, 8, { side, tone })
      volume("hood-" + side, "tiles", 0, 11, 20 * side, reach, 12, 8, {
        A: 8,
        B: reach,
        tone,
        mode: 4,
        rise: 8,
      })
    }
    // 梯井在两条五格宽的门道外侧。最后绘制，连楼板和腰檐一起贯穿。
    if (levels.length > 1) {
      const height = levels.at(-1)!.y + 1
      const floors = Object.fromEntries(levels.map(({ y }, i) => ["floor" + i, y]))
      parts.push({
        id: "access",
        kind: "box",
        fill: "access",
        size: [1, height, 2],
        center: [3.5, 1 + height / 2, 4],
        params: { count: levels.length, ...floors },
      })
    }
    return parts
  },
})
