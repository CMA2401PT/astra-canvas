import type { Fills } from "astra-canvas"

// 这些规则仅属于这座庭院。连续模型负责剪影，层次、分缝和细节由同一件部件的填充决定。
export const paints: Fills = {
  garden: {
    name: "花园基座",
    preview: "moss",
    params: { bloom: 0.36 },
    apply({ uvw: [u, v, w], random, params }) {
      const x = 104 * Math.abs(u - 0.5),
        z = 104 * Math.abs(w - 0.5)
      const y = Math.floor(v * 8),
        r = Math.hypot(x, z)
      const a = Math.max(x, z),
        b = Math.min(x, z)
      const rim = Math.max(a, (a + b) * 0.62)
      const outerLimit = 49.5 - 1.2 * Math.sin(a * 2 + b * 0.7)
      // 底部三层（y=0..2，对应世界 y=-3..-1）为八角沙盘石座与鎏金嵌线
      if (y < 3) {
        if (rim > outerLimit + (2 - y) * 0.6) return
        if (y === 0) return "graphite"
        if (y === 1) return rim > outerLimit - 1.2 ? "gold" : "basalt"
        return rim > outerLimit - 1.2 ? "slate" : "basalt"
      }
      if (rim > 48 - 1.5 * Math.sin(a * 2 + b * 0.7)) return
      const ly = y - 3
      if (ly < 3) {
        if (rim > 43) return ly === 0 ? "soil" : ly === 1 ? "moss" : random() < 0.7 ? "grass" : "leaf"
        if (ly === 2 && r > 25 && r < 38 && b > 9) {
          // 镜池双层水深：下层铺深色水底与金边池壁，上层铺水面
          return r < 26 || r > 37 ? "gold" : (Math.floor(x) + Math.floor(z)) % 7 === 0 ? "lagoon" : "ocean"
        }
        if (ly === 1) return b % 7 < 6 ? "basalt" : "gold"
        return ly === 0 ? "slate" : "silver"
      }
      if (ly === 3) {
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
        const angle = Math.atan2(z, x)
        if (Math.abs(Math.sin(angle * 16)) < 0.28) return "brass"
        return h > 17.5 ? "gold" : "glass"
      }
      return Math.floor(h) % 4 === 0 ? "silver" : "slate"
    },
  },
  stairs: {
    name: "仪典石阶",
    preview: "marble",
    apply({ uvw: [u, v, w] }) {
      const step = 1 - w
      if (v > step + 0.08) return
      const side = Math.abs(2 * u - 1)
      if (side > 0.78) return v > step - 0.1 ? "gold" : "slate"
      if (v > step - 0.09) return side < 0.28 ? "copper" : "marble"
      return "basalt"
    },
  },
  dial: {
    name: "时盘刻度",
    preview: "lapis",
    apply({ uvw: [u, , w] }) {
      const x = 2 * u - 1,
        z = 2 * w - 1
      const r = Math.hypot(x, z)
      if (r > 0.92) return "gold"
      if (r < 0.16) return "brass"
      const a = Math.atan2(z, x)
      if (r > 0.68 && Math.abs(Math.sin(a * 6)) < 0.14) return "light"
      return r > 0.82 ? "graphite" : "lapis"
    },
  },
  facet: {
    name: "玫瑰铜切面",
    preview: "copper",
    apply({ uvw: [u, v, w] }) {
      const a = Math.atan2(2 * w - 1, 2 * u - 1)
      const band = Math.sin(a * 4 + v * 5)
      if (v > 0.92) return "gold"
      if (band > 0.55) return "blush"
      if (band > 0) return "copper"
      return band > -0.55 ? "clay" : "bronze"
    },
  },
}
