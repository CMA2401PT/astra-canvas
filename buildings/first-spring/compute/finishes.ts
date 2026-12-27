import type { Palette, Fills } from "astra-canvas"

export const shell: Palette = {
  milk: { name: "瓷白外壳", color: "#fff7e3", texture: 0.065 },
  silk: { name: "珠银折面", color: "#d7dee6", pattern: "metal", texture: 0.083 },
  brass: { name: "钛金封边", color: "#edb45f", pattern: "metal", texture: 0.12 },
  gilt: { name: "亮金指示线", color: "#ffcd70", glow: 0.53 },
  lamp: { name: "暖光带", color: "#fff1bf", glow: 0.77 },
  russet: { name: "紫铜母线", color: "#b35d37", pattern: "metal", texture: 0.17 },
  copper: { name: "热管", color: "#f78436", texture: 0.19, pattern: "metal" },
  hot: { name: "橙光标", color: "#ff8d30", glow: 0.71 },
  column: { name: "铁铝合金", color: "#8ba3b0", pattern: "metal", texture: 0.13 },
  lead: { name: "深灰散热片", color: "#435362", pattern: "metal", texture: 0.17 },
  ink: { name: "主龙骨", color: "#182334", pattern: "metal", texture: 0.12 },
  coal: { name: "蜂窝吸音板", color: "#0a1727", texture: 0.1 },
  ocean: { name: "深蓝机柜", color: "#0f3859", texture: 0.13 },
  azure: { name: "靛青刀片", color: "#17558c", texture: 0.087, pattern: "metal" },
  aegean: { name: "冷却管", color: "#258bb4", texture: 0.12 },
  mist: { name: "蓝钢夹层玻璃", color: "#2a7092", opacity: 0.37, texture: 0.11, pattern: "glass" },
  clear: { name: "无色玻璃", color: "#a5e7f3", opacity: 0.27, texture: 0.13, pattern: "glass" },
  teal: { name: "数据流", color: "#48cff4", glow: 0.47 },
  pulse: { name: "运行指示灯", color: "#8ff8ff", glow: 0.74 },
  rail: { name: "拉丝钢索", color: "#acc2c9", shape: "fence", pattern: "metal" },
}

export const mod = (n: number, r: number) => ((n % r) + r) % r

export const sharedFills: Fills = {
  rack: {
    name: "液冷服务器",
    preview: "ocean",
    apply({ local: [x, y, z], params: { orientation = 0 }, random }) {
      const u = Math.floor(orientation ? z : x)
      const v = Math.floor(y)
      const j = mod(u, 6),
        row = mod(v, 8)
      if (j === 0 || row === 0) return "ink"
      if (j === 1) return row === 1 || row === 6 ? "aegean" : "ocean"
      if (row === 7) return "lead"
      if (row === 3 || row === 5) {
        if (j === 5) return random(2) < 0.13 ? "gilt" : "teal"
        const enabled = random(3)
        if (j !== 2 && enabled > 0.47) return enabled > 0.82 ? "pulse" : "teal"
        return enabled < 0.2 ? "ocean" : "aegean"
      }
      return row === 4 ? "azure" : random() > 0.28 ? "ocean" : "coal"
    },
  },
  runner: {
    name: "通道导向线",
    preview: "lead",
    apply({ local: [x, , z] }) {
      const u = mod(Math.floor(x), 12),
        v = mod(Math.floor(z), 10)
      if (v === 1 || v === 8) return u < 3 ? "pulse" : "ink"
      return u === 0 ? "lead" : "column"
    },
  },
  seam: {
    name: "分段光带",
    preview: "gilt",
    apply({ along }) {
      const t = mod(Math.floor(along), 15)
      return t === 2 ? "russet" : t === 1 ? "brass" : t > 6 && t < 11 ? "lamp" : "gilt"
    },
  },
}
