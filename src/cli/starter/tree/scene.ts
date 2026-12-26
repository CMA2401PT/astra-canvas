import { defineBuilding, fills } from "astra-canvas"

export default defineBuilding({
  name: "樱树",
  params: { height: 14, blossom: 0.78 },
  palette: { pink: { name: "春樱", color: "#ffb2ca", pattern: "leaf" } },
  fills: {
    crown: {
      name: "樱花与枝干",
      preview: "pink",
      apply(sample) {
        const block = fills.tree.apply(sample)
        return block === "blossom" ? "pink" : block
      },
    },
  },
  build({ params: { height, blossom } }) {
    return [
      {
        id: "crown",
        kind: "box",
        center: [0, height / 2, 0],
        size: [11, height, 11],
        fill: "crown",
        params: { blossom, crown: 0.62 },
      },
    ]
  },
})
