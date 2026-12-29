import type { Fills } from "astra-canvas"

export const decor: Fills = {
  flags: {
    name: "隔水绛幡",
    preview: "clay",
    apply({ local: [u, v, w] }) {
      const x = Math.abs(Math.floor(u)),
        z = Math.floor(w),
        y = Math.floor(v)
      if (y === 13) return "brass"
      if (z !== 1) return
      if (y < 3 - x) return
      if (x === 3 || y === 12 || y === 3 - x) return "brass"
      const diamond = x + Math.abs(y - 8)
      if (diamond === 2 || !diamond) return "gold"
      return "clay"
    },
  },
  string: {
    name: "市口灯串",
    preview: "lantern",
    apply({ local, params: { w } }) {
      const x = Math.floor(local[0]),
        y = Math.floor(local[1]),
        z = Math.floor(local[2])
      const h = 8 + Math.floor(3 * (x / w) ** 2)
      if (Math.abs(x) === w && !z) return y === 11 ? "gold" : "ebony"
      if (!z && y === h) return "baluster"
      const a = Math.floor(x / 6 + 0.5) * 6
      if (Math.abs(a) >= w - 1 || Math.abs(a - x) > 1) return
      const down = 8 + Math.floor(3 * (a / w) ** 2) - y
      if (down === 1 && !z && x === a) return "brass"
      if (down >= 2 && down <= 4 && (!z || x === a)) return (!z && x === a) || down === 3 ? "lantern" : "clay"
      if (down === 5 && !z && x === a) return "brass"
    },
  },
  bank: {
    name: "水榭桩基",
    preview: "oak",
    apply({ local }) {
      const [u, y, v] = local.map(Math.floor)
      const x = Math.abs(u),
        z = Math.abs(v)
      if (y === 0) return x % 5 === 0 ? "wood" : "oak"
      if (y < 0 && (x === 10 || x === 0) && (z === 0 || z === 10)) return "wood"
      if (y < 0) return y === -1 && (x === 10 || z === 10) ? "ebony" : undefined
      if (((x === 12 && z > 3) || (z === 12 && x > 3)) && y === 1) return "baluster"
    },
  },
  foot: {
    name: "八角山台",
    preview: "slate",
    apply({ local }) {
      const [u, y, v] = local.map(Math.floor)
      const x = Math.abs(u),
        z = Math.abs(v)
      const d = Math.max(x, z, Math.floor((x + z) * 0.72))
      if (d > 21) return
      if (y >= 0) return !y ? "marble" : d === 21 && x > 4 ? "rail" : undefined
      if (y >= -4) return y === -3 ? "slate" : "limestone"
      const moss = Math.sin(u * 0.9 + v * 0.25) + Math.cos(v * 0.7)
      if (d >= 19 && moss > 0 && y < -6) return "moss"
      return moss > 0.9 ? "slate" : "rock"
    },
  },
  stairGarden: {
    name: "石池与睡莲",
    preview: "moss",
    apply({ local: [u, v, w], random }) {
      const d = Math.max(Math.abs(u), Math.abs(w), 0.71 * (Math.abs(u) + Math.abs(w)))
      if (d > 9) return
      if (v < 1) return d < 8 ? "water" : "limestone"
      if (v < 2 && d >= 8) return "step"
      if (d < 7 && v < 2 && random() < 0.23) return random(1) < 0.7 ? "moss" : "blossom"
    },
  },
}
