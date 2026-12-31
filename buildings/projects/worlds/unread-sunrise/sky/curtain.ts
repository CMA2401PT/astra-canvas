import type { Node, Palette, Sample } from "astra-canvas"
import { box, clamp, mix, noise, paint } from "../atelier.ts"
import { sunX, sunY } from "../dawn/scene.ts"

// One block deep, just behind the stars. The offline camera replaces it with a wraparound sky.
const bands = [
  [0, 255, 147, 88],
  [50, 215, 92, 94],
  [112, 112, 69, 111],
  [180, 45, 54, 101],
  [276, 21, 46, 87],
  [392, 12, 27, 61],
  [540, 8, 15, 40],
]
const levels = 36
const warmth = 9
const tone = (row: number, light: number) => "haze-" + row + "-" + light

function swatches() {
  const palette: Palette = {}
  for (let row = 0; row <= levels; row++) {
    const y = (row / levels) ** 1.5 * 540
    const i = bands.findLastIndex(([alt]) => alt <= y)
    const lo = bands[i], hi = bands[Math.min(i + 1, bands.length - 1)]
    const t = i === bands.length - 1 ? 0 : (y - lo[0]) / (hi[0] - lo[0])
    for (let light = 0; light <= warmth; light++) {
      const a = light / warmth
      const rgb = [255, 135, 62].map((sun, channel) => {
        const base = mix(lo[channel + 1], hi[channel + 1], t)
        const halo = a ** 3 * [167, 98, 40][channel]
        const value = mix(base, sun, a * 0.78) + halo
        return Math.round(clamp(value * 1.08, 0, 255)).toString(16).padStart(2, "0")
      })
      palette[tone(row, light)] = paint("拂晓 " + row + " · " + light, rgb.join(""), 0, 0.03)
    }
  }
  return palette
}

export const curtainPalette = swatches()

export function twilight({ local: [x, y], params: { hour }, random }: Sample) {
  const vapor = (noise(x / 102, y / 68) - 0.5) * 20 + (noise(x / 42, y / 8) - 0.5) * 9
  const distance = Math.max(0, Math.hypot(x - sunX, y - sunY(hour)) - 145)
  const light = 0.55 * Math.exp(-distance / 236) + 0.53 * Math.exp(-distance / 48)
  const band = levels * clamp((y + vapor) / 540) ** (2 / 3)
  if (y > 190 && distance > 90 && random(1) > 0.9987) return random(2) > 0.86 ? "ice" : "weak"
  return tone(Math.floor(band + random(3)), Math.floor(warmth * clamp(light) + random(4)))
}

export function curtain(hour: number): Node[] {
  const parts: Node[] = []
  for (let i = 0; i < 16; i++) {
    parts.push(box("curtain-" + i, [128 * i - 960, 320, -480.5], [128, 640, 1], "twilight", { hour }))
  }
  return parts
}
