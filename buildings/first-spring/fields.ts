import type { BuildContext, Node } from "astra-canvas"
import wind from "./wind/scene.ts"
import sun from "./sun/scene.ts"
import panel from "./sun/panel/scene.ts"
import { banks, turbines } from "./terrain-plan.ts"
import { height } from "./basin/land.ts"
import { solar } from "./survey.ts"

export function energy({ place, seedFor }: BuildContext) {
  const rotors: Node[] = [],
    arrays: Node[] = []
  for (const [x, z, hub, blade, phase, yaw] of turbines) {
    const id = "turbine-" + x + "_" + z
    rotors.push(
      place(id, wind, { params: { hub, blade, phase, yaw }, transform: { translate: [x, height(x, z), z] } }),
    )
  }
  for (const [cx, cz, n, w, angle] of banks) {
    const a = (angle * Math.PI) / 180,
      c = Math.cos(a),
      s = Math.sin(a)
    const row: Node[] = []
    const id = "slope-" + cx + "_" + cz
    for (let i = 0; i < n; i++) {
      const d = (i - (n - 1) / 2) * w,
        x = cx + d * c,
        z = cz - d * s
      let top = height(x, z),
        bottom = top
      const tilt = cz < -310 ? 38 : 31,
        rad = (tilt * Math.PI) / 180
      for (let u = -w / 2; u <= w / 2; u++)
        for (let v = -7; v <= 7; v++) {
          const ground = height(x + c * u + s * v, z - s * u + c * v)
          top = Math.max(top, ground + v * Math.tan(rad))
          if (Math.abs(u) + Math.abs(v) < 5) bottom = Math.min(ground, bottom)
        }
      const y = height(x, z),
        part = id + "-mirror" + i
      row.push(
        place(part, panel, {
          seed: seedFor(part),
          params: {
            width: w - 1,
            depth: 15,
            tilt,
            rise: Math.max(9, Math.ceil(top - y) + 4),
            foot: y - bottom + 2,
          },
          transform: { translate: [x, y, z], rotate: angle },
        }),
      )
    }
    arrays.push({ id, kind: "group", children: row })
  }
  return [
    { kind: "group" as const, id: "wind", name: "霜岭 · 风电场", children: rotors },
    { kind: "group" as const, id: "fields", name: "追光 · 高山光伏", children: arrays },
    place("sun", sun, { transform: { translate: solar } }),
  ]
}
