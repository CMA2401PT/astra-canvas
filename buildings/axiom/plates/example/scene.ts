import { defineBuilding } from "astra-canvas"
import { planeLibrary } from "../plane.ts"
import art from "./art.ts"

const { plane, fills } = planeLibrary(art)
function title(key: "author" | "caption" | "index", x: number) {
  const { width, height } = art[key]
  return plane(key, { at: [Math.round(x - width / 2), 0, -Math.floor(height / 2)], thickness: 2, outline: true })
}

export default defineBuilding({
  name: "引擎手稿 · 款识",
  namespace: "plate-example",
  fills,
  palette: {
    jade: { name: "翠墨", color: "#2ed1b1", glow: 0.45, texture: 0 },
    pearl: { name: "银墨", color: "#e6e3e1", glow: 0.23, texture: 0 },
    ground: { name: "墨底", color: "#051e1e", texture: 0 },
  },
  params: { paper: 1 },
  build({ params: { paper } }) {
    return [
      { id: "base", kind: "box", center: [0, -0.5, 0], size: [350, 1, 70], fill: "ground", hidden: !paper },
      plane("frame", { at: [-170, 0, -30], outline: true }),
      title("author", -70),
      title("caption", 32),
      title("index", 125),
    ]
  },
  cameras: [
    {
      id: "main",
      name: "正视",
      eye: [0, 600, 0],
      target: [0, 0, 0],
      ortho: 70,
      fitAspect: 5,
      fov: 43,
      rect: [0, 0, 1, 1],
    },
  ],
})
