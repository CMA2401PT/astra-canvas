import { defineBuilding, fills } from "astra-canvas"

// 树根在原点。树冠和树干共用一个包围盒，填充决定枝叶之间的留白。
export default defineBuilding({
  name: "山樱",
  params: { width: 9, height: 13, blossom: 0.04, crown: 0.66 },
  palette: {
    blossoms: { name: "早樱", color: "#ffb1bf", pattern: "leaf", texture: 0.51 },
    bark: { name: "樱树皮", color: "#63443e", pattern: "plank", texture: 0.62 },
  },
  fills: {
    foliage: {
      name: "树干与花冠",
      preview: "blossoms",
      apply(sample) {
        const block = fills.tree.apply(sample)
        return block === "blossom" ? "blossoms" : block === "wood" ? "bark" : block
      },
    },
  },
  build({ params: { width, height, crown, blossom } }) {
    return [
      {
        id: "crown",
        name: "树冠与树干",
        kind: "box",
        center: [0, height / 2, 0],
        size: [width, height, width],
        fill: "foliage",
        params: { crown, blossom },
      },
    ]
  },
})
