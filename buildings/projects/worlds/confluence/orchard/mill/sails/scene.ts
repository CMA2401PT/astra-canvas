import { defineBuilding, type Node, type Sample } from "astra-canvas"

// 以转轴中心为 (0,0,0)，风从正 Z 方向吹来。每扇帆共用一套桁架截面，
// 先在帆的坐标系里算布面鼓起的深度，再把它绕轴转到指定角度。
function vane({ local: [x, r, z], params: { span, cloth } }: Sample) {
  if (r < 0 || r > span + 0.4) return
  const t = r / span
  const cap = t > 0.96 || (t > 0.14 && t < 0.19)
  const arm = 1.78 - 0.85 * t
  if (Math.abs(x) <= arm && Math.abs(z) <= 1.64 - t * 0.63) {
    if (cap) return "gold"
    return z > 0.45 ? (Math.abs(x) > 0.53 ? "canvas" : "cedar") : "ebony"
  }
  if (t < 0.17 || t > 0.986) return
  const width = span * (0.173 + 0.048 * Math.sin(3.28 * t - 0.9))
  const u = -x / width
  if (u < 0 || u > 1.035) return
  const rib = 1 - Math.abs(((r - 0.17 * span + 2) % 4) - 2)
  const border = u > 1 - 1.34 / width
  const tip = t < 0.198 || t > 0.954
  const strut = border || rib > 0.11 || tip || Math.abs(u - 0.5) * width < 0.83
  if (Math.abs(z + 0.44 + u) < 0.95 && strut)
    return border || tip ? (z >= -1 ? "canvas" : "weft") : z > -1.2 ? "weft" : "sandal"

  const start = 0.88 - 0.57 * cloth
  if (u < 0.03 || u > 1 - 0.9 / width || t < start || t > 0.878) return
  const billow = 0.81 * Math.sin(Math.PI * u) + 0.36 * Math.sin(t * 16)
  if (Math.abs(z - 0.62 - billow + 0.91 * u) > 0.9) return
  if (t < start + 0.035 || (t > 0.75 && t < 0.81)) return "dye"
  if (t < start + 0.065 || (t > 0.705 && t < 0.73)) return "gilt"
  return rib > 0.46 ? "weft" : "canvas"
}

export default defineBuilding({
  name: "四扇迎海的风",
  namespace: "confluence-sails",
  params: { span: 38, angle: -32, cloth: 0 },
  normalize({ span, cloth }) {
    return { span: Math.min(48, Math.max(24, Math.round(span))), cloth: Math.min(1, Math.max(0, cloth)) }
  },
  palette: {
    sandal: { name: "榫卯", color: "#ac6835", pattern: "plank" },
    cedar: { name: "主桅", color: "#713c2b", pattern: "plank" },
    ebony: { name: "风架", color: "#46242a", pattern: "plank" },
    canvas: { name: "纺布", color: "#fff4db", texture: 0.21 },
    weft: { name: "布边", color: "#f4dfba", texture: 0.26 },
    dye: { name: "赤纹", color: "#bf352b", texture: 0.14 },
    gilt: { name: "金线", color: "#f3be4f", texture: 0.2 },
    button: { name: "轴帽", color: "#284354", pattern: "metal" },
  },
  fills: {
    wing: { name: "结帆", preview: "canvas", apply: vane },
    hub: {
      name: "梅瓣风轮",
      preview: "gold",
      apply({ local: [x, y, z] }) {
        const r = Math.hypot(x, y)
        if (z < -1.5 && r <= 4.5) return r >= 3.8 ? "gold" : "button"
        if (z < 1.5 && r <= 5.6) return r > 4.7 ? "cedar" : "ebony"
        if (z < 2.5 && r <= 5.2) return r > 4.05 ? "gold" : "dye"
        if (z < 3.5 && r <= 4.2) return r > 2.9 ? (Math.abs(x * y) < 0.5 ? "gilt" : "dye") : "button"
        if (z < 4.5 && r <= 2.7) return r > 1.5 ? "button" : "gold"
        if (r <= 1.4) return "light"
      },
    },
  },
  build({ params: { span, angle, cloth } }) {
    const parts: Node[] = []
    const width = Math.ceil(span * 0.27)
    for (let i = 0; i < 4; i++)
      parts.push({
        id: "blade-" + i,
        kind: "box",
        size: [width + 5, span + 1, 6],
        center: [(3 - width) / 2, (span + 1) / 2, -0.5],
        transform: { rotate: [0, 0, angle + 90 * i] },
        fill: "wing",
        params: { span, cloth },
      })
    parts.push({ id: "boss", kind: "box", center: [0, 0, 0], size: [13, 13, 11], fill: "hub" })
    return parts
  },
  cameras: [{ id: "wheel", name: "结帆", eye: [18, 10, 156], target: [0, 0, 0], fov: 36, rect: [0, 0, 1, 1] }],
})
