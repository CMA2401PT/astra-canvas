import { defineBuilding } from "astra-canvas"
import { Detail, range, assembly } from "../works.ts"
import { stops } from "./stops.ts"
export default defineBuilding({
  name: "值班札记 · 十四封信",
  namespace: "spring-letters",
  palette: {
    ...range("teal", "cream", "amber"),
    south: { name: "书台 · 朝南", color: "#b1784e", pattern: "plank" },
    east: { name: "书台 · 朝东", color: "#b1784e", pattern: "plank" },
  },
  build() {
    return stops.map(({ id, lectern, face, title, lamp: [x, , z] }) => {
      const s = new Detail()
      s.box("book", face ?? "south", [0.5, 0.5, 0.5], [1, 1, 1])
      s.box("stripe", "teal", [x + 0.5, 0.5, z + 0.5], [1, 1, 1])
      s.box("light", "cream", [x + 0.5, 1.5, z + 0.5], [1, 1, 1])
      s.box("cap", "amber", [x + 0.5, 2.5, z + 0.5], [1, 1, 1])
      return assembly(id, s.list, { translate: lectern }, title)
    })
  },
  cameras: [
    { id: "letter", name: "第一封信", eye: [-34, 9, 100], target: [-38, 7.2, 96], fov: 43, rect: [0, 0, 1, 1] },
  ],
})
