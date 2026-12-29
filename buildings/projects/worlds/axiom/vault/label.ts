import { Form, point, cos, sin, tau, sample } from "../atelier.ts"
import marks from "./marks.ts"
import { planeLibrary } from "../plates/plane.ts"

// 六角孔的两侧留给署名和四冲程，在主图下边缘形成一对很小的平衡点。
export function label() {
  const { plane, fills } = planeLibrary(marks, { prefix: "mark" })
  const g = new Form()
  g.fills = fills
  const stamp = (key: keyof typeof marks, name: string, u: number, v: number, h: number, t = 1) => {
    g.parts.push(plane(key, { name, at: point([u, v, h]), thickness: t, outline: true }))
  }
  stamp("logo", "轨道 · 八芒", 3, 1036, -50, 2)
  stamp("letters", "ASTRA", 91, 1040, -49, 2)
  stamp("title", "万物可解", 138, 1094, -50, 2)
  g.wire("hairline-l", "oxide", [
    [93, 1104.5, -52],
    [123, 1104.5, -52],
  ])
  g.wire("hairline-r", "oxide", [
    [277, 1104.5, -52],
    [307, 1104.5, -52],
  ])
  g.ball("axis", "glass", [42, 1078, -46], [3, 3, 3])
  g.ball("centre", "slit", [42, 1078, -42], [1.23, 1.23, 1])
  for (let i = 0; i < 4; i++) {
    const a = (tau * i) / 4
    const b = a + tau / 4
    g.wire(
      "rim-" + i,
      "thread",
      sample(22, (t) => {
        const th = a + 0.08 + (b - a - 0.16) * t
        return [42 + 34.83 * cos(th), 1078 + 34.83 * sin(th), -54]
      }),
    )
  }
  stamp("stages", "四个曲柄转角", 1375, 1033, -52, 2)
  stamp("motion", "气流、气门与冲程", 1375, 1033, -48, 1)
  const caption = ["intake", "compress", "expand", "exitGas"] as const
  const title = ["进气", "压缩", "做功", "排气"]
  caption.forEach((key, i) => stamp(key, title[i], 1389 + i * 75, 1105, -51, 1))
  return g
}
