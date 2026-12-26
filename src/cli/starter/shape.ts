import type { Leaf } from "astra-canvas"

export function arch(): Leaf {
  return {
    id: "arc",
    name: "弧线",
    kind: "line",
    smooth: true,
    points: [
      [-8, 1, 0],
      [-6, 11, 0],
      [0, 17, 0],
      [6, 11, 0],
      [8, 1, 0],
    ],
    radius: 0.65,
    fill: "gold",
    sampling: "touch",
  }
}
