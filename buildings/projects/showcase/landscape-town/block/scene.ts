import { defineBuilding, lots, type Node, type Point } from "astra-canvas"
import house, { cityPlan, pitch } from "@/shared/architecture/modern/city-house"
import marquee from "@/shared/props/decor/marquee"
import cherry from "@/shared/nature/trees/cherry-tree"

const box = (id: string, center: Point, size: Point, fill: string): Node => ({ kind: "box", id, center, size, fill })

export default defineBuilding({
  name: "樱下花市与天台咖啡座",
  namespace: "landscape-town-shops",
  seed: 3,
  params: { blossom: 1 },
  palette: {
    chalk: { name: "米白石", color: "#eaddbf", texture: 0.16 },
    buff: { name: "浅杏石", color: "#dac7a7", texture: 0.2 },
    edge: { name: "灰褐边石", color: "#ac9181", texture: 0.18 },
    sea: { name: "海青釉", color: "#398783", pattern: "tile" },
    rust: { name: "红陶片", color: "#d5724a", pattern: "tile" },
    canvas: { name: "亚麻伞布", color: "#fff1c7" },
  },
  fills: {
    plaza: {
      name: "碎拼石与嵌花门径", preview: "chalk",
      apply({ local: [x, , z], random }) {
        const u = Math.floor(Math.abs(x))
        const v = Math.floor(z)
        if (u === 33 || v === -21 || v === 20) return "edge"
        if (v >= 8) {
          // 两扇门分别开在 X=-16 与 X=18，门径直通南侧。
          const offset = Math.floor(Math.abs(x - (x < 0 ? -16 : 18)))
          if (offset === 3) return v % 4 === 0 ? "brass" : x < 0 ? "sea" : "rust"
          if (offset < 3) return (offset + Math.abs(v - 15)) % 5 === 0 ? "sandstone" : "porcelain"
          if (v === 19) return u % 5 === 0 ? "gold" : "buff"
        }
        return random() < 0.24 ? "buff" : "chalk"
      },
    },
    planter: {
      name: "围坐花池", preview: "cedar",
      apply({ local: [x, y, z], random }) {
        const rim = Math.max(Math.abs(x), Math.abs(z)) === 2
        if (y < 2) return rim ? "cedar" : "moss"
        if (!rim && (x || z)) return random() < 0.55 ? "daisy" : "dandelion"
      },
    },
    flowers: {
      name: "阶式花架", preview: "cedar",
      apply({ local: [x, y, z] }) {
        const top = z < 10 ? 3 : 2
        if (y < top) return "cedar"
        if (y < top + 1) return ["tulip", "daisy", "poppy", "dandelion", "iris"][Math.floor(x) + 26]
      },
    },
    terrace: {
      name: "条纹阳伞与咖啡桌", preview: "rust",
      apply({ local: [x, y, z], params }) {
        const h = Math.floor(y), r = Math.hypot(x, z)
        if (!r) return !h ? "ebony" : h === 5 ? "brass" : "baluster"
        if (h === 1 && r < 1.5) return "oak"
        if (!h && Math.abs(x) <= 1 && Math.abs(z) === 3) return "cedar"
        if (h === 1 && Math.abs(x) <= 1 && Math.abs(z) === 3) return "deck"
        if (r > 4.4 || h < 3 || h > 5) return
        if ((h === 3 && r < 3.5) || (h === 4 && r > 4) || (h === 5 && r > 2)) return
        return Math.abs(x) > Math.abs(z) ? "canvas" : params.warm ? "rust" : "sea"
      },
    },
  },
  build(ctx) {
    // 含四格雨篷的底面为 28 × 32。整排北移四格后，篷口在 Z=12。
    const shops = lots(ctx, {
      designs: [house], width: 68, depth: 32, spacing: [34, 32], prefix: "shop", ground: 1,
      params(_house, lot) {
        const base = { width: 28, depth: 28, form: 1 }
        return lot.column === 0
          ? { ...base, kind: 2, floors: 3, style: 0, tone: 0, crown: 3, signSeed: 113, signs: 1 }
          : { ...base, kind: 1, floors: 2, style: 3, tone: 1, crown: 4, signSeed: 110, signs: 0 }
      },
    })
    const cafe = shops[1]
    const { plates, floors, depth, signSeed, kind } = cityPlan(cafe.seed!, cafe.params)
    const [cx, cy, cz] = cafe.transform!.translate!
    // 二层店的默认横牌下缘会压住篷布。将其上提一格，背板仍贴紧二楼窗框。
    const row: Node[] = [
      ...shops,
      ctx.place("cafe-sign", marquee, {
        seed: signSeed, params: { kind, compact: 1 },
        transform: { translate: [cx + 0.5, cy + pitch, cz + depth / 2] },
      }),
    ]
    const roof = plates[floors - 1]
    for (const side of [-1, 1]) {
      const x = side * 5, z = side * 3
      if (roof.inside(x, z, 7)) row.push({
        ...box("parasol-" + side, [0, 3, 0], [9, 6, 9], "terrace"),
        transform: { translate: [cx + x + 0.5, cy + floors * pitch + 1, cz + z + 0.5] },
        params: { warm: +(side < 0) },
      })
    }
    const nodes: Node[] = [
      box("paving", [0, 0.5, 0], [68, 1, 42], "plaza"),
      { id: "row", kind: "group", name: "沿街两铺", transform: { translate: [0, 0, -4] }, children: row },
      box("florist", [-23.5, 2.5, 10], [5, 3, 2], "flowers"),
      box("bistro-foot", [24.5, 1.5, 11.5], [1, 1, 1], "lattice"),
      box("bistro-top", [24.5, 2.5, 11.5], [3, 1, 3], "deck"),
      box("bistro-chair-n", [24.5, 1.5, 9.5], [3, 1, 1], "cedar"),
      box("bistro-chair-s", [24.5, 1.5, 13.5], [3, 1, 1], "cedar"),
    ]
    // 雨篷的内外两截错高一格，在折线下补一根横撑，使两截有共面支点。
    for (const shop of shops) {
      const [x] = shop.transform!.translate!
      nodes.push(box(shop.id + "-brace", [x, 5.5, 9.5], [16, 1, 1], "ebony"))
    }
    for (const side of [-1, 1]) {
      const id = side < 0 ? "west" : "east"
      const trees = lots(ctx, {
        designs: [cherry], width: 7, depth: 7, spacing: 7, ground: 2, prefix: id + "-tree",
        params: () => ({ width: 7, height: side < 0 ? 10 : 9, crown: 0.69, blossom: ctx.params.blossom }),
      })
      nodes.push(
        {
          id: id + "-garden", kind: "group", name: "樱花树池",
          transform: { translate: [side * 30.5, 0, 11.5] },
          children: [box(id + "-planter", [0, 2, 0], [5, 2, 5], "planter"), ...trees],
        },
        box(id + "-bed", [side * 6, 2, 10], [6, 2, 2], "flowerbed"),
        box(id + "-seat", [side * 6, 1.5, 11.5], [6, 1, 1], "cedar"),
        box(id + "-post", [side * 3.5, 3, 12.5], [1, 4, 1], "lattice"),
        box(id + "-globe", [side * 3.5, 5.5, 12.5], [1, 1, 1], "lantern"),
        box(id + "-cap", [side * 3.5, 6.5, 12.5], [1, 1, 1], "sea"),
      )
    }
    return nodes
  },
})
