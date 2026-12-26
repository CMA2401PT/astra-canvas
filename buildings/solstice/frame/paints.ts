import type { Fills } from "astra-canvas"
export const paints: Fills = {
  enamel: {
    name: "拼缝瓷骨",
    preview: "porcelain",
    apply({ along, random }) {
      if (along % 17 < 0.9) return "silver"
      return random() < 0.12 ? "marble" : "porcelain"
    },
  },
  garland: {
    name: "垂花藤",
    preview: "leaf",
    params: { bloom: 0.22 },
    apply({ along, random, distance, params }) {
      if (distance > 1.25 && random() < 0.44) return
      if (random(1) < params.bloom) return random(2) < 0.8 ? "blossom" : "daisy"
      return Math.sin(along * 1.3) + random(3) > 0.95 ? "leaf" : random(4) < 0.5 ? "pine" : "moss"
    },
  },
}
