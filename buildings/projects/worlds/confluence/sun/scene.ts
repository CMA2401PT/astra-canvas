import { defineBuilding, type Point } from "astra-canvas"
import { Joinery, clamp, roundTrip } from "../craft.ts"
import { palette } from "./palette.ts"

// Each lit pixel has a depth. The Sun is still round when seen from the far side of the map.
export default defineBuilding({
  name: "第 25 个小时",
  namespace: "sun-of-tomorrow",
  palette,
  seed: 713,
  params: { birds: 19 },
  normalize: ({ birds }) => ({ birds: Math.max(0, Math.min(29, Math.round(birds))) }),
  build({ random, params }) {
    const p = new Joinery()
    const shades = ["ember", "orange", "tangerine", "sunset", "corona", "haze"]
    for (let y = -7; y <= 7; y++)
      for (let x = -7; x <= 7; x++)
        for (let z = -7; z <= 7; z++) {
          const d = Math.hypot(x, y, z)
          if (d > 7.4 || d < 5.92) continue
          const index = Math.floor(
            5.99 * clamp(0.47 + y * 0.066 + 0.21 * (random("tile" + x + "." + z + "." + y) - 0.5)),
          )
          const r = random("escape" + x + "/" + y + "/" + z)
          const q = y < -3 && r < 0.29 ? 1 : 2
          p.beam(
            "solar" + x + "." + y + "." + z,
            shades[index],
            [x * 5 - q, y * 5 - q, z * 5 - q],
            [x * 5 + q, y * 5 + q, z * 5 + q],
          )
        }
    // Orbits run through the ecliptic in different planes, with larger ticks marking the hours.
    for (let ring = 0; ring < 3; ring++) {
      const [width, height, tilt] = [
        [54, 49, 0.34],
        [70, 17, -0.22],
        [60, 57, -0.33],
      ][ring]
      function point(t: number, m = 1): Point {
        const x = width * Math.cos(t) * m,
          y = height * Math.sin(t) * m
        return [
          0.5 + Math.cos(tilt) * x + Math.sin(tilt) * y,
          0.5 - Math.sin(tilt) * x + Math.cos(tilt) * y,
          0.5 + Math.sin(t) * (ring === 1 ? 53 : ring === 0 ? 21 : -28),
        ]
      }
      for (const [i, t] of roundTrip(120).slice(0, -1).entries()) {
        const key = "r" + ring + "e" + i
        if (i % 5 === 0 && ring === 0) p.rod(key + "tick", "corona", [point(t, 1.02), point(t, 1.11)], 0.88)
        if ((i + ring * 8) % 23 < 2 || (ring === 2 && i % 15 < 7)) continue
        p.rod(
          key,
          i % 8 < 2 ? "haze" : ring === 2 ? "sky" : "rail",
          [point(t), point(t + 0.054)],
          ring === 0 ? 0.91 : 0.79,
        )
        if ((i + 9 * ring) % 39 === 0)
          p.stone(key + "moon", ring === 0 ? "fleet" : "tangerine", point(t), [2, 2, 2])
      }
    }
    for (let i = 0; i < 101; i++) {
      const t = i * 2.396,
        r = 41 + random(i + "radius") * 54
      const x = Math.round(Math.cos(t) * r),
        y = Math.round(Math.sin(t) * r * 0.54)
      const z = Math.round((random("orbit" + i) - 0.5) * 67)
      if (Math.hypot(x, y, z) < 42) continue
      p.beam("chip" + i, i % 5 ? "rail" : "haze", [x, y, z], [x + Number(i % 7 === 0), y, z])
    }
    for (let i = 0; i < params.birds; i++) {
      const t = (i + 1) / 21
      const x = Math.round(48 + 213 * t),
        y = Math.round(-18 + 36 * Math.sin(t * 2.7) - 28 * t + 22 * (random("rise" + i) - 0.5))
      const z = Math.round(39 + 156 * t + 51 * (random("drift" + i) - 0.5))
      const n = 2 + Math.floor(3 * t + random("scale" + i) * 3)
      const id = "lightbird" + i,
        wing = new Joinery()
      wing.beam("head", "fleet", [1, 0, 0], [3, 0, 0])
      wing.beam("chest", "corona", [-1, 0, 0], [0, 0, 0])
      wing.beam("tail", "fleet", [-3, 1, 0], [-2, 1, 0])
      const lift = random("motion" + i) * 1.6 - 0.36
      for (const s of [-1, 1]) {
        const path: Point[] = []
        for (let j = 0; j <= n; j++) {
          const k = j / n
          path.push([
            0.5 - j * 0.52,
            0.5 + n * (k * lift + Math.sin(Math.PI * k) * 0.25 + s * 0.2 * k),
            0.5 + s * j,
          ])
        }
        wing.rod("plume" + s, "fleet", path, 0.83)
        wing.rod(
          "quill" + s,
          "wing",
          path.slice(0, Math.max(n - 1, 2)).map(([u, v, w]) => [u - 1, v, w]),
          0.67,
        )
      }
      p.parts.push({
        id,
        kind: "group",
        name: "衔光",
        children: wing.parts.map((item) => ({ ...item, id: id + "-" + item.id })),
        transform: { translate: [x, y, z], rotate: -36 + random("bank" + i) * 27 },
      })
    }
    return p.parts
  },
  environment: "ink",
  cameras: [{ id: "clock", name: "光阴", eye: [75, 18, 242], target: [22, -3, 0], fov: 35, rect: [0, 0, 1, 1] }],
})
