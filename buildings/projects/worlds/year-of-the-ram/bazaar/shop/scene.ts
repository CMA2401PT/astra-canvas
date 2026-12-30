import { defineBuilding, type Node, type Sample } from "astra-canvas"
import { box, clamp, sit } from "../joinery.ts"
import roof from "../roof/scene.ts"
import lamp from "../lantern/scene.ts"
import { festival, timber, grove, stone, lotus, wares, vocation } from "../materials.ts"
import { ink } from "../script.ts"
import { interior, trades } from "./room.ts"

function plaque({ local, params: { trade } }: Sample) {
  const x = Math.floor(local[0]), y = Math.floor(local[1])
  if (Math.abs(x) === 4 || !y || y === 8) return (x + y) % 4 ? "foil" : "gold"
  return ink(trades[trade], x + 3, 7 - y) ? "light" : "ink"
}

export default defineBuilding({
  name: "跨街看花 · 南市铺面", namespace: "ram-fair-shop",
  params: { a: 9, b: 8, floors: 2, trade: 0, tone: 0, wing: 3 },
  normalize(p) {
    return {
      a: clamp(p.a, 8, 16), b: clamp(p.b, 6, 12), floors: clamp(p.floors, 1, 3),
      trade: clamp(p.trade, 0, trades.length - 1), tone: clamp(p.tone, 0, 2), wing: clamp(p.wing, 2, 4),
    }
  },
  palette: { ...timber, ...festival, ...stone, ...lotus, ...grove, ...wares, ...vocation },
  fills: {
    shops: { name: "五开间与转角梯", preview: "plum", apply: interior },
    letters: { name: "描金招牌", preview: "ink", apply: plaque },
  },
  environment: "ink",
  build({ params }) {
    const { a, b, trade, floors, tone, wing } = params
    const parts: Node[] = []
    for (let i = 0; i < floors; i++) {
      const y = i * 9, top = +(i === floors - 1)
      const hall = box("shop-" + i, "shops", [-a - 2, 0, -b - 2], [a + 2, 8, b + 2], { a, b, trade, floor: i, top })
      hall.transform = { translate: [0, y, 0] }
      parts.push(hall)
      if (top) parts.push(box("ceiling", "wood", [-a + 1, y + 9, -b + 1], [a - 1, y + 9, b - 1]))
      parts.push(sit("roof-" + i, roof, 0, y + 8, 0, 0,
        { a: a + 3, b: b + 3, rise: top ? Math.round((b + 3) * 0.57) : 5, wing, skirt: 1 - top, tone },
      ))
      for (const q of [-1, 1]) {
        const id = i + "-" + q
        const x = Math.min(a - 2, 7) * q
        parts.push(
          box("post-" + id, "jamb", [a * q, y + 1, b + 2], [a * q, y + 7, b + 2]),
          box("base-" + id, "ring", [a * q, y + 1, b + 2]),
          box("cap-" + id, "gold", [a * q, y + 6, b + 2]),
          box("tie-" + id, "beam", [x, y + 8, b + 1], [x, y + 8, b + 3]),
          sit("lamp-" + id, lamp, x, y + 7, b + 3, 0, { kind: 0 }),
          sit("side-" + id, lamp, (a + 3) * q, y + 7, 0, 0, { kind: 1, tone: +(trade === 4) }),
          sit("back-" + id, lamp, x, y + 7, -b - 2, 0, { kind: 0 }),
        )
        if (top && floors > 1) {
          parts.push(sit("crackers-" + q, lamp, a * q, 18, b + 4, 0, { kind: 3 }))
          parts.push(box("shelf-" + q, "gold", [a * q, 19, b + 2], [a * q, 19, b + 4]))
        }
      }
    }
    const sign = box("sign", "letters", [-4, 0, 0], [4, 8, 0], { trade })
    sign.transform = { translate: [0, 6, b + 4] }
    parts.push(sign)
    for (const q of [-1, 1]) {
      parts.push(
        box("sign-bracket-" + q, "beam", [q * 3, 8, b + 1], [q * 3, 8, b + 3]),
        box("sign-wing-" + q, "gold", [q * 4, 13, b + 4], [q * 5, 13, b + 4]),
        box("sign-pin-" + q, "gold", [q * 4, 6, b + 4], [q * 4, 6, b + 5]),
      )
    }
    return parts
  },
  cameras: [
    { id: "facade", name: "开市", eye: [18, 14, 46], target: [0.5, 13, 0.5], fov: 39, rect: [0, 0, 1, 1] },
    { id: "table", name: "茶案", eye: [0.5, 2.65, 11.5], target: [0, 3, 0], fov: 62, rect: [0, 0, 1, 1] },
  ],
})
