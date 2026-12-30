import { defineBuilding } from "astra-canvas"
import { Joinery } from "../craft.ts"
import { palette } from "./palette.ts"

// The order is also the rhythm of the first shot. The first stone goes under the left jamb.
export default defineBuilding({
  name: "第一扇窗",
  namespace: "one-window",
  palette,
  params: { lit: 1, planter: 1 },
  build({ params }) {
    const w = new Joinery()
    for (let x = -3; x <= 3; x++) w.beam("sill" + (x + 3), x === -3 ? "first" : "stone", [x, 0, 0])
    for (let y = 1; y <= 5; y++) for (const x of [-3, 3]) w.beam("post" + y + "-" + x, "oak", [x, y, 0])
    for (let x = -3; x <= 3; x++) w.beam("lintel" + x, "cap", [x, 6, 0])
    for (let y = 1; y <= 5; y++)
      for (let x = -2; x <= 2; x++) {
        const bar = x === 0 || y === 3
        w.beam("pane" + y + "-" + x, bar ? "honey" : params.lit > 0 ? (y > 3 ? "light" : "amber") : "glass", [
          x,
          y,
          0,
        ])
      }
    if (params.planter > 0) {
      w.beam("trough", "plank", [-3, 0, 1], [3, 0, 1])
      for (const s of [-1, 1]) w.beam("band" + s, "nail", [3 * s, 0, 1])
      for (let x = -3; x <= 3; x++) {
        w.beam("herb" + x, x % 2 ? "leaf" : "fern", [x, 1, 1])
        if (x !== 0) w.beam("flower" + x, x % 2 ? "coral" : "milk", [x, 2, 1])
      }
    }
    return w.parts
  },
  cameras: [
    { id: "pane", name: "落下的第一格", rect: [0, 0, 1, 1], eye: [8, 7, 12], target: [0.5, 3, 0.5], fov: 38 },
  ],
})
