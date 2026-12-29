import { defineBuilding, type Node } from "astra-canvas"
import { animals } from "./colonies.ts"
import { height } from "../basin/land.ts"
import wing from "./wing/scene.ts"
import animal from "./animal/scene.ts"

export default defineBuilding({
  name: "第一群归鸟",
  namespace: "spring-fauna",
  seed: 360,
  params: { flight: 1 },
  build({ params, place, random }) {
    const ground: Node[] = [],
      groups: Node[] = []
    for (const [x, z, species, yaw, pose] of animals) {
      ground.push(
        place("visitor-" + x + "_" + z, animal, {
          params: { species, pose, yaw: Math.round(yaw / 90) * 90 },
          transform: { translate: [x, height(x, z), z] },
        }),
      )
    }
    const formation = (
      id: string,
      x: number,
      y: number,
      z: number,
      theta: number,
      left: number,
      right: number,
      small: number,
    ) => {
      const children: Node[] = []
      const s = Math.sin((theta * Math.PI) / 180),
        c = Math.cos((theta * Math.PI) / 180)
      for (let k = -left; k <= right; k++) {
        const name = id + "-" + k
        if (Math.abs(k) > 1 && random(name + "density") > params.flight) continue
        const a = k * (small ? 13 : 19) + random(name + "skew") * 6 - 3,
          b = Math.abs(k) * (small ? 8 : 12) + random(name + "spread") * 6
        const h = y + Math.sin(k * 1.33) * 3 + random(name + "alt") * 4
        children.push(
          place(name, wing, {
            params: {
              span: 1 + 2 * Math.floor((small ? 3.5 : 6.5) + 3 * random(name + "size")),
              bank: random(name + "roll") - 0.5,
              stroke: 1.55 * random(name + "flap") - 0.5,
              small,
            },
            transform: {
              translate: [x + a * c + b * s, Math.floor(h), z - a * s + b * c],
              rotate: theta + (random(name + "turn") - 0.5) * 19,
            },
          }),
        )
      }
      groups.push({ id, kind: "group", children })
    }
    if (params.flight > 0) {
      formation("dawn", -17, 25, 242, -17, 4, 5, 0)
      formation("ice", -269, 52, 294, 19, 3, 4, 1)
      formation("spire", 85, 135, -94, 57, 4, 3, 1)
      formation("east", 324, 28, 174, 61, 3, 4, 1)
      formation("ridge", -285, 78, -276, -155, 3, 2, 0)
    }
    return [{ id: "grounds", kind: "group", children: ground }, ...groups]
  },
})
