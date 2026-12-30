import { defineBuilding, type Point } from "astra-canvas"
import { Joinery } from "../craft.ts"
import { palette } from "./palette.ts"

export default defineBuilding({
  name: "回信 · 双桅晚渡",
  namespace: "confluence-ferry",
  palette,
  params: { sails: 2 },
  build({ params }) {
    const p = new Joinery(),
      b = p.beam.bind(p)
    for (let x = -15; x <= 15; x++) {
      const w = Math.max(0, Math.round(4.5 - 4.5 * (Math.abs(x) / 15) ** 2))
      const y = Math.floor((x / 15) ** 4 * 3.4)
      b("hull" + x, "keel", [x, -1, -w], [x, y, w])
      b("deck" + x, "trim", [x, y, -w], [x, y, w])
      for (const side of [-1, 1]) {
        const z = side * w
        b("edge" + x + "." + side, "trim", [x, y, z], [x, y + 1, z])
        b("band" + x + "." + side, "rail", [x, y + 2, z])
      }
    }
    for (let i = -1; i <= 1; i++) b("bench" + i, "warm", [i * 5, 1, -3], [i * 5, 1, 3])
    b("mast", "keel", [-3, 0, 0], [-3, 23, 0])
    b("flag", "arrow", [-3, 22, 0], [0, 23, 0])
    b("flutter", "arrow", [1, 21, 0], [4, 22, 0])
    b("lantern", "light", [-3, 24, 0])
    for (let i = 0; i < 2; i++)
      p.rod(
        "stay" + i,
        "rope",
        [
          [-3, 22, 0.5],
          [i ? 14 : -14, 4, 0.5],
        ],
        0.85,
      )
    for (let side = 0; side < params.sails; side++) {
      const h = side ? 13 : 17
      for (let j = 0; j < h; j++) {
        const x = side ? -4 : -2,
          y = 4 + j
        const t = j / h,
          w = (side ? -1 : 1) * Math.round((side ? 9 : 13) * (1 - t * 0.79))
        const cloth: Point[] = []
        for (let k = 0; k <= Math.abs(w); k++) {
          const u = k / Math.abs(w)
          const z = Math.round(2.1 * Math.sin(u * 3.04) * (0.48 + Math.sin(3 * t) * 0.5) + u)
          cloth.push([x + Math.sign(w) * k + 0.5, y + 0.5, z + 0.5])
        }
        p.rod("canvas" + side + "." + j, j % 4 === 0 ? "warm" : j === 1 ? "arrow" : "cloth", cloth, 0.83)
      }
    }
    return p.parts.map((part) => ({ ...part, sampling: "touch" as const }))
  },
  cameras: [{ id: "sails", name: "晚渡", rect: [0, 0, 1, 1], eye: [25, 17, 35], target: [0, 10, 0], fov: 41 }],
})
