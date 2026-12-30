import { defineBuilding } from "astra-canvas"
import { Joinery } from "../craft.ts"
import { palette } from "./palette.ts"
import window from "../window/scene.ts"

// Same cutting list for both houses. At the summit the builder has put down the tools
// for the evening. The gable is still open and an empty seat faces the water.
export default defineBuilding({
  name: "后来我们住进了画里",
  namespace: "still-home",
  palette,
  params: { unfinished: 0, lit: 1 },
  build({ place, params }) {
    const p = new Joinery(),
      timber = params.unfinished > 0
    const b = p.beam.bind(p)
    b("foot", "rock", [-10, -4, -7], [10, -2, 7])
    b("floor", "floor", [-10, -1, -7], [10, -1, 9])
    for (const x of [-10, 0, 10])
      for (const z of [-7, 7]) {
        b("frame" + x + "." + z, "oak", [x, 0, z], [x, 9, z])
        b("shoe" + x + "." + z, "iron", [x, 0, z], [x, 1, z])
        b("bracket" + x + "." + z, "dark", [x, 8, z - 1], [x, 8, z + 1])
      }
    for (const x of [-10, 10]) {
      b("side" + x, "oak", [x, 9, -9], [x, 9, 10])
      b("mid" + x, "oak", [x, 0, 0], [x, 9, 0])
      if (!timber) {
        b("fill" + x, "lime", [x, 0, -6], [x, 8, 6])
        b("trim" + x, "plank", [x, 0, -6], [x, 1, 6])
        for (const z of [-3, 3]) {
          b("glass" + x + "." + z, "glass", [x, 3, z - 1], [x, 6, z + 1])
          b("cross" + x + "." + z, "honey", [x, 5, z - 1], [x, 5, z + 1])
          b("box" + x + "." + z, "plank", [x + Math.sign(x), 2, z - 1], [x + Math.sign(x), 2, z + 1])
        }
      }
    }
    for (const z of [-7, 7]) {
      b("tie" + z, "dark", [-11, 9, z], [11, 9, z])
      if (!timber || z < 0) {
        for (const s of [-1, 1]) {
          const a = 5 * s
          b("wall" + a + "." + z, "lime", [a - 4, 0, z], [a + 4, 8, z])
          b("kick" + a + "." + z, "plank", [a - 4, 0, z], [a + 4, 1, z])
          if (z < 0) b("frost" + a, "glass", [a - 2, 3, z], [a + 2, 6, z])
        }
      }
      for (let i = -10; i <= 10; i++) {
        const top = 18 - Math.abs(i)
        if (!timber && top > 10) b("gable" + z + "-" + i, i % 4 ? "cedar" : "plank", [i, 10, z], [i, top - 1, z])
        b("arch" + z + "-" + i, "oak", [i, top - 1, z], [i, top, z])
      }
      b("pendant" + z, "oak", [0, 10, z], [0, 18, z])
      if (!timber) {
        b("loft" + z, "glow", [-2, 11, z], [2, 13, z])
        b("mullion" + z, "oak", [0, 11, z], [0, 14, z])
        b("hood" + z, "oak", [-3, 10, z + Math.sign(z)], [3, 10, z + Math.sign(z)])
      }
    }
    if (!timber) {
      // Open door to the right. The first window is the one on the left.
      b("threshold", "air", [3, 0, 7], [6, 5, 7])
      for (const x of [2, 7]) b("door" + x, "dark", [x, 0, 7], [x, 6, 7])
      b("head", "dark", [2, 6, 7], [7, 6, 7])
      b("porch", "cedar", [1, 7, 8], [8, 7, 10])
      b("lip", "dark", [1, 6, 10], [8, 6, 10])
      b("desk", "plank", [-8, 0, -6], [-3, 1, -5])
      for (const side of [-1, 1]) {
        for (let i = 0; i < 7; i++) {
          const z = 2 + i,
            y = 7 - Math.round(1.7 * Math.sin(i * 0.6 + 0.5 * side))
          b("ivy" + side + "-" + i, i % 3 ? "ivy" : "fern", [11 * side, y - 2, z], [11 * side, y, z])
          if (i % 2 === 0) b("clusters" + side + "-" + i, "pink", [12 * side, y - 1, z])
          if (i === 3 || i === 5)
            b("cascade" + side + "-" + i, "ivy", [12 * side, y - 4, z], [12 * side, y - 2, z])
        }
      }
      b("shelf", "books", [6, 0, -6], [9, 4, -6])
      b("books", "books", [1, 0, -6], [4, 4, -6])
      b("carpet", "cloth", [-4, 0, -2], [4, 0, 2])
      b("carpetInset", "stripe", [-3, 0, -1], [3, 0, 1])
      b("table", "oak", [-1, 1, 0], [1, 1, 0])
      b("lamp", "glow", [0, 2, 0])
      b("beam", "oak", [0, 9, -7], [0, 9, 7])
      b("cord", "iron", [0, 7, 0], [0, 8, 0])
      b("lantern", "glow", [0, 6, 0])
      b("chimney", "rock", [6, 10, -4], [8, 19, -2])
      b("rim", "brick", [5, 20, -5], [9, 20, -1])
      b("hole", "dark", [7, 20, -3])
    } else {
      for (let i = 0; i < 5; i++)
        b(
          "timber" + i,
          i % 2 ? "cedar" : "oak",
          [4, i % 3, -4 + Math.floor(i / 3)],
          [9, i % 3, -4 + Math.floor(i / 3)],
        )
      b("rule", "plank", [-9, 0, -4], [-8, 1, 3])
      b("measure", "gold", [-8, 2, -2], [-8, 2, 2])
    }
    for (const s of [-1, 1])
      for (let i = 1; i <= 12; i++) {
        const x = i * s,
          y = 19 - i
        if (!timber || (s === 1 && i > 8)) {
          b("tile" + x, i % 3 ? "tile" : "tile2", [x, y, -9], [x, y + 1, 9])
          b("edge" + x, "dark", [x, y, 10], [x, y + 1, 10])
          b("inlay" + x, "cedar", [x, y + 1, 10])
        } else for (const z of [-9, 0, 9]) b("spar" + x + "." + z, "cedar", [x, y - 1, z], [x, y, z])
      }
    b("ridge", "dark", [0, 18, -10], [0, 19, 11])
    b("cap", "gold", [0, 19, 11])
    for (const s of [-1, 1]) {
      const x = s * 9
      b("light" + s, "glow", [x, 5, 8])
      b("hinge" + s, "iron", [x, 6, 8])
    }
    b("steps", "stone", [-10, -2, 10], [10, -2, 10])
    b("step", "rock", [-10, -3, 11], [10, -3, 11])
    if (!timber)
      p.parts.push(place("first", window, { transform: { translate: [-5, 1, 7] }, params: { lit: params.lit } }))
    else {
      // A golden frame left open, so the next visit can finish it.
      b("ledge", "cedar", [-9, 1, 7], [-1, 1, 7])
      b("frameLeft", "oak", [-8, 2, 7], [-8, 6, 7])
      b("frameRight", "oak", [-2, 2, 7], [-2, 6, 7])
      b("frameTop", "cedar", [-8, 7, 7], [-3, 7, 7])
    }
    return p.parts
  },
  cameras: [{ id: "porch", name: "门开着", eye: [22, 12, 37], target: [0, 7, 0], rect: [0, 0, 1, 1], fov: 42 }],
})
