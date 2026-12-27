import { hash, noise, smooth } from "../survey.ts"
import { echo, sunset, swatch, glaze, skim, palette } from "./colors.ts"
import { islet, lake, type Grotto } from "./passage.ts"

const { round, sin } = Math

/** 把层冰里的倒影从观看位置压到薄冰下一格。近岸的冰泡会打散轮廓。 */
export function mirror(g: Grotto) {
  for (let x = -250; x <= -186; x++)
    for (let z = -522; z <= -472; z++) {
      const h = g.floor(x, z)
      const edge = Math.min(27 - lake(x, z), islet(x, z) - 12)
      if (edge < 0 || h !== 8 || !g.open(x, h, z) || g.crystal.get(x, h, z)) continue
      const choppy = noise(x, z, 3.4, 500)
      const n = hash(x, z, 208)
      const ripple = 0.26 * sin(x * 0.58 + z * 1.73) + 0.51 * (choppy - 0.5)
      const sx = (x + 230) / 15.9 + 0.09 * ripple
      const sz = (z + 464) / 15.9 + 0.059 * ripple
      let gleam = 0.07 + 0.16 * choppy,
        tint = echo
      for (let f = 0.5; f < 65; f += 0.39) {
        const u = round(x + f * sx),
          v = round(z + f * sz)
        const key = g.all(u, h + Math.floor(f), v)
        if (!key || key === "air" || key.startsWith("bud")) continue
        const color = palette[key].color
        const r = parseInt(color.slice(1, 3), 16) / 255
        const b = parseInt(color.slice(5, 7), 16) / 255
        const green = parseInt(color.slice(3, 5), 16) / 255
        if (r > b + 0.15 && r > 0.51) {
          gleam = 0.12 * r + 0.82 * green
          tint = sunset
        } else gleam = 0.29 * b + 0.49 * green
        break
      }
      const bank = smooth(3, 0, edge + ripple)
      gleam += 0.03 * n + 0.21 * ripple + 0.23 * bank
      if (tint === sunset && n < 0.089) {
        gleam = 0.28 + 0.36 * n
        tint = echo
      }
      g.ice.set(x, 6, z, swatch(tint, gleam))
      const line = sin(0.57 * z + 0.19 * x + 0.64 * choppy)
      if (line > 0.94 && edge < 7.5 && tint === echo) g.ice.set(x, 6, z, swatch(echo, 0.33 + 0.53 * n))
      const bright = edge < 1.4 && n > 0.54
      const ice = bright ? swatch(echo, 0.61 + 0.29 * choppy) : line < -0.58 ? glaze : skim
      g.ice.set(x, 7, z, ice)
    }
}
