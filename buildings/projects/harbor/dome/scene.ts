import { defineBuilding, loft, regular, type Fills, type Node, type Palette } from "astra-canvas"
import { colors, disc, arc, box, TAU, polar, limit } from "@/shared/lib/harbor-style.ts"

// 穹顶由近处可透视的玻璃、穿插其间的肋梁和内层灯带构成。
const palette: Palette = {
  ...colors(
    "bayIvory",
    "bayFrost",
    "bayLight",
    "bayLead",
    "bayAmber",
    "bayBlue",
    "bayMist",
    "bayMarine",
    "baySky",
    "bayJade",
    "bayMint",
    "bayWalk",
    "bayOak",
    "bayTea",
    "bayLinen",
  ),
  bayDome: { name: "穹顶玻璃", color: "#4879a0", opacity: 0.56, pattern: "glass" },
}
const gap = (v: number) => Math.abs(v - Math.round(v))
const fills: Fills = {
  plinth: {
    name: "波纹台基",
    preview: "bayIvory",
    apply({ local: [x, y, z], params: p }) {
      const inset = p.radius - Math.hypot(x, z)
      if (y < 3 && inset > 4) return
      if (inset < 1.15) return y > 3 ? "porcelain" : y > 1 ? "bayMint" : "bayLead"
      if (inset < 3 && y >= 3) return "bayLinen"
      return Math.floor(inset) % 5 === 0 ? "bayWalk" : "bayIvory"
    },
  },
  gallery: {
    name: "柱廊与海景窗",
    preview: "bayIvory",
    apply({ local: [x, y, z], params: p }) {
      const inset = p.radius - Math.hypot(x, z)
      const k = (p.divisions * Math.atan2(x, z)) / TAU
      if (inset < 2.2 && (gap(k) < 0.102 || y < 6 || y > 14)) return y > 13 ? "bayLinen" : "porcelain"
      if (inset < 6) return
      if (inset < 7.9) {
        if (y < 7 || y >= 13) return y < 7 ? "bayJade" : "bayTea"
        if (gap(k * 2) < 0.118) return "bayOak"
        return gap(k) < 0.23 ? "bayMarine" : "bayBlue"
      }
      if (inset < 8.6 && y > 10) return "bayAmber"
    },
  },
  panes: {
    name: "蓝调拼花穹顶",
    preview: "bayDome",
    apply({ local: [x, y, z], params: p, random }) {
      const angle = Math.atan2(x, z) / TAU
      const rib = gap(angle * p.divisions)
      const t = (y - p.base) / p.rise
      if (rib < 0.048) return "bayFrost"
      if (rib < 0.095) return "bayLead"
      const mullion = gap(angle * p.divisions * 2)
      if (mullion < 0.067) return "bayLead"
      if (t < 0.085) return "bayMarine"
      if (t > 0.84) return rib < 0.2 ? "baySky" : "bayDome"
      const tint = Math.sin(angle * TAU * 6 + t * 3)
      if (tint < -0.7) return "bayBlue"
      if (tint > 0.91 && random() > 0.05) return "bayMist"
      return "bayDome"
    },
  },
  promenade: {
    name: "灯柱与花池",
    preview: "bayMint",
    apply({ local: [x, y, z], params: p }) {
      const d = Math.hypot(x, z),
        a = Math.atan2(x, z)
      if (Math.abs(d - p.radius) > 1.1) return
      const t = gap((a * p.divisions) / TAU)
      if (t < 0.085) return y >= 6 ? (y >= 7 ? "bayLight" : "bayLead") : "bayLinen"
      if (gap((a * 4) / TAU) < 0.068 || y >= 6 || t < 0.2) return
      return t > 0.28 ? "moss" : "bayOak"
    },
  },
  roof: {
    name: "白瓷檐带",
    preview: "porcelain",
    apply({ local: [x, y, z], params: p }) {
      const d = p.radius - Math.hypot(x, z)
      if (d > 10) return
      if (d < 1.12) return "porcelain"
      if (d > 7) return "bayJade"
      if (y < 17) return "bayLinen"
      return "bayIvory"
    },
  },
  oculus: {
    name: "天窗",
    preview: "bayMist",
    apply({ local: [x, , z] }) {
      return gap((Math.atan2(x, z) / TAU) * 12) < 0.092 ? "porcelain" : "bayBlue"
    },
  },
}

// 轮廓按角度给出，由 loft 将开口截面逐节放样，檐口、腰线与顶部共享弧度。
export default defineBuilding({
  name: "镜潮海洋馆",
  seed: 24,
  palette,
  fills,
  params: { radius: 54, rise: 27, bays: 24 },
  build({ params: p }) {
    const r = limit(p.radius, 40, 90),
      h = limit(p.rise, 14, 60),
      n = limit(p.bays, 14, 38)
    const base = 18,
      dome = r - 17
    const radius = (t: number) => dome * Math.sqrt(1 - t * t)
    const shell = [0, 0.17, 0.34, 0.52, 0.66, 0.76, 0.84, 0.91, 0.956].map((t) => ({
      y: base + t * h,
      profile: regular(n * 2, radius(t)),
    }))
    const crown = base + 0.956 * h
    const parts: Node[] = [
      disc("plinth", 0, r, 4, "plinth", { radius: r }),
      disc("step", 4, r - 3, 1, "bayIvory"),
      disc("gallery", 5, r - 8, 11, "gallery", { radius: r - 8, divisions: n }),
      disc("lanterns", 4, r, 4, "promenade", { radius: r - 3.6, divisions: 2 * n }),
      disc("roof", 16, r - 6, 2, "roof", { radius: r - 6 }),
      {
        id: "glasshouse",
        name: "海蓝穹顶",
        fill: "panes",
        params: { divisions: n, rise: h, base },
        ...loft(shell, { solid: false }),
      },
      arc("eaves", 15.8, r - 6, 0.82, "bayIvory"),
      arc("ring", 18.5, dome, 1.1, "bayJade"),
      arc("cornice", crown, radius(0.956), 1.18, "bayLead"),
      arc("crown", crown + 1, radius(0.956) - 0.5, 0.86, "bayIvory"),
      {
        kind: "cylinder",
        id: "lantern",
        center: [0, crown + 3, 0],
        height: 5,
        radius: radius(0.956) - 1,
        topRadius: radius(0.956) * 0.34,
        fill: "oculus",
      },
      disc("apex", crown + 5, radius(0.956) * 0.42, 1.5, "bayMint"),
      disc("compass", crown + 6.5, 0.83, 3, "gold"),
    ]
    for (const [i, t] of [0.21, 0.49, 0.72, 0.88].entries()) {
      const y = base + t * h,
        d = radius(t)
      parts.push(
        arc("belt-" + i, y, d, 0.96, i % 2 ? "bayJade" : "bayLead"),
        arc("lounge-" + i, y - 0.75, d - 4, 1, "bayLead"),
        arc("light-" + i, y + 0.4, d - 4, 0.78, "bayAmber"),
      )
    }
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n
      const cap = polar(a, r - 1, 1.5)
      parts.push({ kind: "cylinder", id: "pier-" + i, center: cap, radius: 2.35, height: 3, fill: "bayLinen" })
      if (i % 2 === 0)
        parts.push(
          box("lamp-" + i, polar(a, r - 1, 4.5), [1.15, 3, 1.15], "bayLead"),
          box("lamp-head-" + i, polar(a, r - 1, 6.5), [1.4, 1, 1.4], "bayLight"),
        )
    }
    return parts
  },
})
