import { defineBuilding } from "astra-canvas"
import { box, limit, paint } from "../mason.ts"
import { bronze, stone, wood } from "../paint.ts"

// 0 石灯、1 宫灯、2 大红灯、3 六瓣火盆、4 迎春鞭炮、5 阶灯。
// 挂件锚点为最上格，其余锚点为所立地面。
const envelopes = [[1, 0, 6], [1, -5, 0], [2, -8, 0], [2, 0, 8], [2, -11, 0], [1, 0, 4]]

export default defineBuilding({
  name: "丹阙灯彩",
  namespace: "kaitai-lamp",
  environment: "ink",
  params: { kind: 2 },
  normalize: ({ kind }) => ({ kind: limit(kind, 0, envelopes.length - 1) }),
  palette: { ...bronze, ...stone, ...wood },
  fills: {
    lamp: paint("迎年灯具", "scarlet", (u, y, v, { kind }, random) => {
      const x = Math.abs(u), z = Math.abs(v)
      const d = x + z, r = Math.max(x, z), h = -y
      if (kind === 0 || kind === 5) {
        const k = kind === 0
        if (!y) return d <= 1 ? "carved" : undefined
        if (y === 1) return !d ? "seal" : d === 1 ? "marbleStep" : undefined
        if (y === 2) return !d ? "gilt" : d === 1 && k ? "rail" : undefined
        if (k && y === 3) return !d ? "ember" : d === 1 ? "frame" : undefined
        if (y === (k ? 5 : 4)) return !d ? "umber" : d === 1 ? "shelf" : undefined
        if (k && y === 6) return !d ? "pin" : undefined
        return !d ? "sun" : d === 2 && k ? "lacquer" : d === 1 ? "glass" : undefined
      }
      if (kind === 1 || kind === 2) {
        const big = kind === 2
        if (!h) return !d ? "pin" : undefined
        if (h >= (big ? 7 : 5)) return !d ? h === 7 ? "pin" : "braid" : undefined
        if (h === 1 || h === (big ? 6 : 4)) {
          return !d ? "gilt" : big && d === 1 ? "ochre" : undefined
        }
        if (!d) return "sun"
        if (!big) {
          if (d === 1) return (x ? h === 2 : h === 3) ? "silkGlow" : "ember"
          return "silk"
        }
        if (h === 2 || h === 5) {
          if (r < 2) return d === 1 ? "ember" : "scarlet"
          if (d === 2) return "silk"
          return
        }
        if (r < 2) return "ember"
        if (d === 2) return "silkGlow"
        if (d === 3) return "scarlet"
        return
      }
      if (kind === 3) {
        if (d > 3) return
        if (!y) return "marble"
        if (y === 1) return r < 2 ? "carved" : "jasperStep"
        if (y === 2) return r < 2 ? d === 1 ? "ember" : "obsidian" : undefined
        if (y === 3) return d <= 2 ? "bronze" : "pin"
        if (y === 4) return r < 2 ? "ember" : "gilt"
        const tongue = Math.round(7.4 - d + 1.3 * random())
        if (y > tongue || d > 2) return
        if (!d || (y === 6 && d === 1)) return "sun"
        return y === tongue && d > 1 ? "silkGlow" : "ember"
      }
      if (v !== 0) return
      if (!h || h >= 10) return !x ? h === 10 ? "gilt" : "braid" : undefined
      if (h <= 3) {
        if (Math.abs(h - 2) + x === 1) return "gilt"
        if (h === 2 && !x) return "silk"
        return
      }
      if (!x) return "braid"
      const offset = x === 2 ? 1 : 0
      const end = h - offset
      if (end < 4 || end > 8) return
      if (!(end % 2)) return x === 1 ? "scarlet" : "gilt"
      return x === 1 ? "ingot" : "silk"
    }),
  },
  build({ params: p }) {
    const [r, low, high] = envelopes[p.kind]
    return [box("body", "lamp", [-r, low, -r], [r, high, r], p)]
  },
})
