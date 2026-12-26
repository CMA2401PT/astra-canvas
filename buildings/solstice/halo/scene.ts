import { defineBuilding, type Part } from "astra-canvas"
const rad = Math.PI / 180
function halo(orbitRadius: number, gap: number): Part[] {
  if (gap <= 0 || gap >= orbitRadius) throw Error("内外环的间距应大于 0 且小于轨道半径")
  const children: Part[] = [
    { id: "outer", name: "黄道", kind: "ring", center: [0, 0, 0], radius: orbitRadius, tube: 1.15 },
    {
      id: "inner",
      name: "内圈",
      kind: "ring",
      center: [0, -1.5, 0],
      radius: orbitRadius - gap,
      tube: 0.76,
      fill: "brass",
    },
  ]
  for (let i = 0; i < 24; i++) {
    const big = i % 6 === 0
    children.push({
      id: "tick" + i,
      name: "刻度 " + (i + 1),
      kind: "box",
      center: [0, -0.5, orbitRadius - gap / 2],
      transform: { rotate: i * 15 },
      size: big ? [3, 4, gap + 4] : [1.4, 2, gap + 2],
      fill: big ? "light" : undefined,
    })
    if (big) {
      const a = i * 15 * rad
      children.push({
        id: "drop" + i,
        name: "坠饰",
        kind: "cylinder",
        radius: 0.6,
        topRadius: 1.65,
        height: 5,
        center: [Math.sin(a) * orbitRadius, -5, Math.cos(a) * orbitRadius],
      })
    }
  }
  return children
}

export default defineBuilding({
  name: "轨道与刻度",
  params: { orbitRadius: 39, gap: 3 },
  build({ params: { orbitRadius, gap } }) {
    return halo(orbitRadius, gap).map((p) => ({ ...p, fill: p.fill ?? "gold" }))
  },
})
