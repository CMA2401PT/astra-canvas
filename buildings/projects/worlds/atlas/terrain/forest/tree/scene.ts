import { defineBuilding, type Palette } from "astra-canvas"

// 树冠从阴面到新梢。每个树种有一条独立色阶，松杉以短节塑造层次。
const types = [
  ["杉木", "162223", "1c302e", "244137", "325442", "548160"],
  ["松木", "17272b", "1b302d", "223e37", "30473f", "536862"],
  ["青冈", "163018", "1a451f", "205421", "32702a", "78a344"],
  ["榆树", "17241c", "203c21", "274c25", "32632d", "5a9238"],
  ["榉木", "1a361d", "2a4e1a", "386321", "4a7c26", "86b24c"],
  ["山樱", "815b59", "bf9fa7", "deb5c9", "f5d5dd", "fdebeb"],
  ["白桦", "1d3020", "2a481e", "405c27", "638234", "8ca335"],
]
const palette: Palette = {
  bark: { name: "树皮", color: "#49392b", texture: 0.72, pattern: "plank" },
  pale: { name: "白色树皮", color: "#a29c89", texture: 0.8 },
}
const colors = types.map(([name, ...colors], kind) =>
  colors.map((color, i) => {
    const id = "crown-" + kind + "-" + i
    palette[id] = { name: name + (i + 1), color: "#" + color, pattern: "leaf", texture: 0.68 }
    return id
  }),
)

export default defineBuilding({
  name: "山麓乔木",
  seed: 61,
  palette,
  params: { height: 10, species: 3, radius: 3 },
  fills: {
    foliage: {
      name: "树干与树冠",
      preview: colors[3][3],
      apply({ local: [x, y, z], params: p, random }) {
        const t = p.height - 1 - Math.floor(y)
        const u = Math.floor(x),
          v = Math.floor(z)
        const pine = p.species <= 1
        const crown = pine ? Math.ceil(p.height * 0.71) : Math.min(p.height - 2, Math.ceil(p.radius * 1.6))
        if (!u && !v && t >= crown * 0.38) return p.species === 6 ? "pale" : "bark"
        if (t >= crown) return
        const level = t / (crown - 1)
        const width = pine
          ? p.radius * (0.18 + 0.84 * level) * (t % 2 ? 0.7 : 1)
          : p.radius * Math.sqrt(1.05 - (level * 1.7 - 0.95) ** 2)
        if (u * u + v * v > (width * (0.77 + random() * 0.43)) ** 2) return
        const shade = Math.min(4, Math.max(0, Math.floor(4.15 - level * 2.95 + random(7) * 2.6 - 1.3)))
        return colors[p.species][shade]
      },
    },
  },
  build({ params }) {
    const height = Math.min(25, Math.max(5, Math.round(params.height)))
    const radius = Math.max(1.5, Math.min(6, params.radius)),
      r = Math.ceil(radius * 1.2)
    const species = Math.max(0, Math.min(types.length - 1, Math.round(params.species)))
    return [
      {
        kind: "box",
        id: "tree",
        name: types[species][0],
        center: [0.5, height / 2, 0.5],
        size: [2 * r + 1, height, 2 * r + 1],
        fill: "foliage",
        params: { height, radius, species },
      },
    ]
  },
})
