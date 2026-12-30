import { defineBuilding } from "astra-canvas"
import { Joinery, ramp } from "../craft.ts"
import { palette } from "./palette.ts"

// A single dry line from the mill's pier to the library. Rectangular treads
// overlap at bends so diagonal movement never depends on jumping a corner.
export function walk(x: number) {
  if (x <= -145) {
    const u = ramp(-205, -146, x)
    return [Math.round(133 + 54 * u), 9 - Math.round(u * 2)]
  }
  if (x <= -103) return [Math.round(187 + (x + 145) * 0.55), 7]
  if (x <= -18) {
    const u = ramp(-104, -18, x)
    return [Math.round(210 + 36 * u), 7 - Math.round(u)]
  }
  if (x <= 22) return [246, 6]
  if (x <= 82) {
    const t = (x - 22) / 60
    return [Math.round(246 - 7 * t), Math.round(6 + t + 11 * Math.sin(Math.PI * t) ** 1.7)]
  }
  if (x <= 113) return [Math.round(238 - 0.082 * (x - 90)), 7]
  if (x <= 167) return [Math.round(236 - 0.91 * (x - 113)), 7]
  const u = ramp(167, 205, x)
  return [Math.round(187 - 54 * u), 7 + Math.round(2 * u)]
}
export default defineBuilding({
  name: "交接桥 · 从麦浪到书页",
  namespace: "passing-it-on",
  palette,
  build() {
    const p = new Joinery(),
      b = p.beam.bind(p)
    for (let x = -207; x <= 207; x++) {
      const [z, h] = walk(x)
      const stone = x >= 22 && x <= 82,
        library = x >= 148,
        wood = !stone && !library
      const sea = x < -165 || (x > -112 && x < -22) || stone || library
      const r = stone ? 5 : wood ? 3 : 4
      if (!sea) {
        b("way" + x, x % 5 ? "flag" : "nacre", [x, h - 3, z - r], [x, h - 1, z + r])
        b("core" + x, "air", [x, h, z - 2], [x, h + 2, z + 2])
        continue
      }
      const style = stone ? "ivory" : library ? "aqua" : "umber"
      const post = stone ? (x - 22) % 5 === 0 : Math.abs(x) % 9 === 0
      if (stone) {
        const t = Math.abs(x - 52) / 30
        const arch = Math.max(
          -2,
          Math.min(h - 4, Math.round(14 * Math.sqrt(Math.max(0, 1 - (t / 0.75) ** 2))) - 2),
        )
        b("barrel" + x, "nacre", [x, arch, z - r + 1], [x, h - 2, z + r - 1])
        b("course" + x, "soot", [x, arch, z - r], [x, arch + 1, z + r])
      } else if (post) {
        b("plate" + x, style, [x, h - 3, z - r - 1], [x, h - 3, z + r + 1])
        b("tie" + x, wood ? "band" : "nacre", [x, h - 2, z - r - 1], [x, h - 2, z + r + 1])
      }
      b("top" + x, wood ? (x % 4 ? "oak" : "warm") : "flag", [x, h - 1, z - r], [x, h - 1, z + r])
      b("clear" + x, "air", [x, h, z - r + 1], [x, h + 5, z + r - 1])
      for (const s of [-1, 1]) {
        const a = x + "-" + s,
          w = z + r * s
        b("lip" + a, wood ? "band" : "nacre", [x, h - 2, w], [x, h - 1, w])
        if (post) {
          if (!stone) {
            b("pile" + a, wood ? "umber" : "ivory", [x, -2, w], [x, h - 2, w])
            b("ankle" + a, wood ? "warm" : "aqua", [x - 1, -1, w - 1], [x + 1, 1, w + 1])
          }
          b("post" + a, style, [x, h - 1, w], [x, h + 1, w])
          b("stud" + a, wood ? "gold" : "flag", [x, h + 2, w])
          if ((!stone && x % 18 === 0) || (stone && (x - 22) % 15 === 0)) {
            b("stem" + a, style, [x, h + 2, w], [x, h + 3, w])
            b("bulb" + a, "light", [x, h + 4, w], [x, h + 5, w])
            b("hat" + a, "crown", [x, h + 6, w])
            b("pin" + a, "gold", [x, h + 7, w])
          }
        } else if (stone) {
          b("railwall" + a, "ivory", [x, h, w])
          b("rails" + a, "clay", [x, h + 1, w])
        } else {
          const before = walk(x - 1)[0]
          b("rail" + a, wood ? "rail" : "rope", [x, h, w], [x, h, before + s * r])
        }
      }
    }
    return p.parts
  },
  environment: "coast",
  cameras: [{ id: "moon", name: "拱月", rect: [0, 0, 1, 1], eye: [70, 16, 309], target: [52, 8, 243], fov: 37 }],
})
