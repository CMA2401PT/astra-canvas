import { defineBuilding, type Fill, type Leaf } from "astra-canvas"
import { signs } from "./letters.ts"

// 底漆、字、镶边、灯泡。旅店偏暖，食肆偏朱，写字楼偏冷，tone 可指定整条街的配色。
const tones = [
  ["lacquer", "cream", "saffron", "cream"],
  ["harbor", "ice", "brass", "ice"],
  ["indigo", "pearl", "rose", "pearl"],
  ["ink", "saffron", "lacquer", "cream"],
  ["paper", "lacquer", "ink", "cream"],
  ["pine", "cream", "brass", "cream"],
]
const preferences = [[0, 2, 3, 4], [0, 0, 4, 5], [0, 1, 2, 3], [1, 2, 3, 5], [1, 4, 5, 5]]

function enamel([face, letter, trim, light]: string[]): Fill {
  return {
    name: "搪瓷灯牌",
    preview: face,
    apply({ params: p, uvw: [u, v] }) {
      const text = signs[p.kind][p.index][p.vertical]
      const x = Math.floor(u * p.width)
      const y = p.height - 1 - Math.floor(v * p.height + 1e-9)
      const dx = Math.min(x, p.width - x - 1)
      const dy = Math.min(y, p.height - y - 1)
      const edge = !dx || !dy
      const corner = dx + dy
      const insetX = (p.width - text.width) / 2
      const insetY = (p.height - text.height) / 2
      const room = (!dx && insetX > 1) || (!dy && insetY > 1)

      if (!corner && p.frame < 2) return
      if (p.layer === 0) return edge ? trim : "ink"
      // 紧凑版在字旁留一格完整底色，灯移到角上，防止灯点连成笔画。
      const bulb = p.frame === 0 && room && (dx + dy) % 3 === 1
      const cap = edge && (corner <= 1 || (room && corner <= 2))
      const rail = room && (p.frame === 2 || (p.frame === 1 && (p.vertical ? !dx : !dy)))
      if (p.layer === 2) {
        if (bulb || (room && cap && corner === 1)) return light
        if (cap || rail) return trim
        return
      }
      if (edge) {
        if (p.frame >= 2 && !corner) return light
        if (cap || rail) return trim
        if (p.frame === 0 && room) return "ink"
      }
      return text.rows[y - insetY]?.[x - insetX] === "#" ? letter : face
    },
  }
}

export default defineBuilding({
  name: "港街灯牌",
  params: { kind: 0, vertical: 0, tone: -1, compact: 0, index: -1 },
  palette: {
    lacquer: { name: "朱漆", color: "#a12828" },
    harbor: { name: "港青", color: "#166c7c" },
    indigo: { name: "蓝紫", color: "#453752" },
    ink: { name: "墨灰", color: "#262833" },
    paper: { name: "象牙", color: "#f0e6d3" },
    pine: { name: "松绿", color: "#255244" },
    rose: { name: "桃红", color: "#e5689b" },
    brass: { name: "铜边", color: "#ba6b35", pattern: "metal" },
    saffron: { name: "姜黄", color: "#ffbd21" },
    cream: { name: "暖灯", color: "#ffefb4", glow: 0.52 },
    ice: { name: "冰灯", color: "#d6ffff", glow: 0.42 },
    pearl: { name: "珠光", color: "#ffe6fa", glow: 0.52 },
  },
  fills: Object.fromEntries(tones.map((colors, i) => ["enamel" + i, enamel(colors)])),
  build({ params, random }) {
    const kind = Math.max(0, Math.min(4, Math.round(params.kind)))
    const vertical = params.vertical ? 1 : 0
    const choices = signs[kind]
    const index = params.index < 0
      ? Math.floor(random("name") * choices.length)
      : Math.round(params.index) % choices.length
    const text = choices[index][vertical]
    const colors = preferences[kind]
    const tone = params.tone < 0
      ? colors[Math.floor(random("enamel") * colors.length)]
      : Math.round(params.tone) % tones.length
    const frame = Math.floor(random("frame") * 4)
    const padding = params.compact || frame === 3 ? 2 : 4
    const width = Math.max(vertical ? 7 : 13, Math.min(vertical ? 9 : 19, text.width + padding))
    const height = Math.min(vertical ? 25 : 9, text.height + padding)
    // 背板、字面、灯边单独取格，贴在半格墙面上再反向时也不会错层。
    function plate(id: string, name: string, layer: number): Leaf {
      return {
        id, name, kind: "box", fill: "enamel" + tone,
        // 奇数宽的牌子落在整数轴时，略偏离格心平局，转向四面仍取到相同的字列。
        center: [0.000001, height / 2, layer + 0.5], size: [width, height, 1],
        params: { kind, index, vertical, frame, width, height, layer },
      }
    }
    const parts = [plate("back", "背板", 0), plate("panel", text.name, 1)]
    if (!params.compact && frame < 2) parts.push(plate("lights", "凸灯", 2))
    return parts
  },
})
