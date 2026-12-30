import { defineBuilding } from "astra-canvas"
import { Joinery } from "../craft.ts"
import { letters } from "./letters.ts"

export default defineBuilding({
  name: "九封回信",
  namespace: "nine-replies",
  palette: {
    stand: { name: "签名书", color: "#a86738", pattern: "plank" },
    marker: { name: "归航灯", color: "#ffd275", glow: 0.73 },
    pencil: { name: "铅笔", color: "#4a3333", pattern: "plank" },
    teal: { name: "小小书签", color: "#128a91" },
  },
  build() {
    const p = new Joinery()
    for (const {
      at: [x, y, z],
      id,
    } of letters) {
      p.beam(id, "stand", [x, y, z])
      const dx = id === "island" ? 2 : -1
      p.beam(id + "pen", "pencil", [x + dx, y, z])
      p.beam(id + "lamp", "marker", [x + dx, y + 1, z])
      p.beam(id + "leaf", "teal", [x + dx, y + 2, z])
    }
    return p.parts
  },
})
