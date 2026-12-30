import { defineBuilding, patch, type Point } from "astra-canvas"
import { cell, Workshop } from "../../joinery.ts"
import { limit, signs } from "../../gate/mason.ts"
import { bronze, wood } from "../../gate/paint.ts"
import { floorPoint } from "../stage.ts"

export default defineBuilding({
  name: "双槌与红绡",
  namespace: "drum-mallets",
  environment: "ink",
  params: { lift: 32 },
  normalize: ({ lift }) => ({ lift: limit(lift, 28, 35) }),
  palette: { ...wood, ...bronze },
  build({ params: { lift } }) {
    const stage = new Workshop()
    for (const s of signs) {
      const id = s < 0 ? "left" : "right"
      const to = (x: number, y: number, z: number) => floorPoint(s * x, y, z)
      const hub = (h: number) => to(6 + 15.5 * h, 6 + (lift - 6) * h, 14.5 - 0.4 * h)
      const ring = (label: string, fill: string, t: number, dt: number, r: number) =>
        stage.wire(id + "-" + label, fill, [hub(t), hub(t + dt)], r)
      ring("staff", "warm", 0, 1, 1.36)
      ring("heel", "umber", 0, 0.19, 1.47)
      ring("heel-lace", "vermilion", 0.053, 0.051, 1.52)
      ring("heel-stud", "gilt", 0.108, 0.016, 1.56)
      ring("handle", "navy", 0.21, 0.18, 1.54)
      ring("stud", "gilt", 0.18, 0.025, 1.68)
      ring("collar", "gilt", 0.385, 0.026, 1.69)
      ring("cuff", "umber", 0.76, 0.15, 1.67)
      ring("pommel", "gilt", 0.82, 0.036, 1.85)
      ring("silk-tie", "scarlet", 0.88, 0.04, 1.82)
      ring("inlay", "gilt", 0.62, 0.008, 1.63)
      stage.bulb(id + "-head", "silk", hub(1), [3.5, 3.8, 3.5])
      stage.bulb(id + "-cover", "scarlet", hub(1.035), [3, 3.15, 3])
      stage.bulb(id + "-boss", "sun", to(21.5, lift, 17.4), [1.2, 1.3, 1.2])

      // 两条错长的红绸从槌头向外翻。面带金缘，转到背面时仍能见到皱折。
      const ribbon = (name: string, fill: string, knots: readonly Point[], widths: readonly number[]) => {
        const rows = knots.map(([x, y, z], i) => signs.map(sign => {
          const angle = i / (knots.length - 1) * Math.PI
          const w = widths[i] * sign
          return cell(to(x + w * Math.sin(angle), y + w * Math.cos(angle), z + 0.38 * w))
        }))
        const cloth = patch(rows, { steps: [3, 28] })
        stage.parts.push({ id: id + "-" + name, ...cloth, fill })
        const trim = cloth.points.slice(0, 29)
        stage.parts.push({ id: id + "-" + name + "-hem", kind: "line", points: trim, fill: "gilt", radius: 0.46, sampling: "touch" })
      }
      ribbon("wake", "silk", [
        [19.6, lift - 3, 14.5], [29, lift, 11], [23, lift - 16, 9],
        [37, lift - 8, 9], [29, lift - 17, 7], [33, lift - 21, 9],
      ], [0.8, 2.2, 1.9, 2.5, 1.8, 0.05])
      ribbon("lapel", "scarlet", [
        [19.5, lift - 3, 14.5], [24, lift - 3, 13], [25, lift - 13, 12], [21, lift - 12, 11],
      ], [0.7, 1.6, 1.5, 0.05])
    }
    return stage.parts
  },
})
