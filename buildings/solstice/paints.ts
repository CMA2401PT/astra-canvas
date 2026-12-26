import type { Fills } from "astra-canvas"

// 这些规则仅属于这座庭院。连续模型负责剪影，层次、分缝和细节由同一件部件的填充决定。
export const paints: Fills = {
  garden: {
    name: "花园基座",
    preview: "moss",
    params: { bloom: 0.36 },
    apply({ uvw: [u, v, w], random, params }) {
      const x = 100 * Math.abs(u - 0.5),
        z = 100 * Math.abs(w - 0.5)
      const y = Math.floor(v * 5),
        r = Math.hypot(x, z)
      const a = Math.max(x, z),
        b = Math.min(x, z)
      const rim = Math.max(a, (a + b) * 0.62)
      if (rim > 48 - 1.5 * Math.sin(a * 2 + b * 0.7)) return
      if (y < 3) {
        if (rim > 43) return y === 0 ? "soil" : y === 1 ? "moss" : random() < 0.7 ? "grass" : "leaf"
        if (y === 1) return b % 7 < 6 ? "basalt" : "gold"
        return y === 0 ? "slate" : "silver"
      }
      if (y === 3) {
        if (rim > 43) {
          if (Math.sin(a * 1.4 + b) > 0.5) return random(2) < 0.6 ? "moss" : "leaf"
          if (random(1) < params.bloom) return random(3) < 0.7 ? "daisy" : "bluebell"
          return
        }
        if (rim > 41) return "marble"
        if (b < 5) return b < 4 ? (a % 6 < 1 ? "silver" : "marble") : "brass"
        if (r > 25 && r < 38 && b > 9) return r < 26 || r > 37 ? "gold" : "water"
        return random() < 0.6 ? "grass" : "moss"
      }
      if (rim > 43) {
        if (Math.sin(a * 1.4 + b) > 0.5 && random(1) < params.bloom) return "daisy"
        return
      }
      if (b < 5) return
      if (rim > 41) return b % 8 < 2 ? "light" : "step"
      if (r > 25 && r < 38 && b > 9) return
      if (random() < 0.2) return random(1) < 0.6 ? "leaf" : "moss"
      if (random(2) < params.bloom) return random(3) < 0.4 ? "poppy" : "daisy"
    },
  },
  vault: {
    name: "拱门与窗格",
    preview: "slate",
    apply({ uvw: [u, v, w] }) {
      const x = Math.abs(2 * u - 1),
        z = Math.abs(2 * w - 1)
      const a = Math.min(x, z),
        r = Math.hypot(x, z),
        h = 24 * v
      const arch = Math.hypot(a * 20, Math.max(0, h - 5))
      if (arch < 4.5 || (r < 0.75 && h > 1 && h < 22)) return
      if (arch < 5.8) return "porcelain"
      if (arch < 7) return "basalt"
      if (h < 2 || h > 21) return "graphite"
      if (h < 3 || h > 20) return "brass"
      if (h > 11 && h < 19 && r > 0.85) {
        const col = Math.abs(Math.sin(16 * Math.atan2(x, z)))
        return col < 0.45 ? "slate" : col > 0.92 ? "light" : "patina"
      }
      return Math.cos(32 * Math.atan2(x, z)) > 0.35 ? "silver" : "slate"
    },
  },
  stairs: {
    name: "斜坡阶梯",
    preview: "marble",
    apply({ uvw: [u, v, w] }) {
      const y = Math.floor(v * 12),
        top = 11 - Math.floor(w * 12),
        edge = Math.abs(u - 0.5) > 0.36
      if (y > top) return
      if (y === top) return edge ? "gold" : top % 2 ? "silver" : "marble"
      if (y === 0 || y >= top - 2) return edge ? "porcelain" : "graphite"
      if (top % 4 === 1) return edge ? "slate" : "basalt"
    },
  },
  dial: {
    name: "珐琅时盘",
    preview: "basalt",
    apply({ uvw: [u, , w] }) {
      const x = 2 * u - 1,
        z = 2 * w - 1,
        r = Math.hypot(x, z)
      const theta = Math.atan2(x, z)
      if (r > 0.87) return "basalt"
      const big = Math.abs(Math.sin(theta * 2)) < 0.15
      if (r > (big ? 0.63 : 0.67) && Math.abs(Math.sin(theta * 6)) < 0.43) return "light"
      if (r < 0.22) return "brass"
      return r < 0.5 ? "graphite" : "basalt"
    },
  },
  facet: {
    name: "旋纹玫瑰铜",
    preview: "copper",
    params: { twist: 0.83 },
    apply({ uvw: [u, v, w], params, random }) {
      const angle = Math.atan2(u - 0.5, w - 0.5) + params.twist * v
      const k = Math.cos(7 * angle) + 0.26 * Math.sin(19 * angle + v * 9)
      if (k > 0.7) return "blush"
      if (k < -0.87) return "bronze"
      if (k < -0.31 + 0.17 * random()) return "clay"
      return "copper"
    },
  },
}
