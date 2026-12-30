import { defineBuilding } from "astra-canvas"
import { waters } from "../water.ts"
import { sat } from "../forms.ts"
import { channels, current, lace, veil } from "./current.ts"
import { splash, surf } from "./surf.ts"

export default defineBuilding({
  name: "七条溪流",
  namespace: "confluence-cascade",
  seed: 732,
  params: { spray: 1 },
  normalize: ({ spray }) => ({ spray: sat(spray) }),
  palette: waters,
  fills: { current, lace },
  environment: "coast",
  build(ctx) {
    return [
      ...channels.map((ch) => ({
        id: ch.id,
        kind: "group" as const,
        children: [...veil(ctx, ch), ...splash(ctx, ch)],
      })),
      ...surf(ctx, -1),
      ...surf(ctx, 1),
    ]
  },
  cameras: [{ id: "veil", name: "垂帘", eye: [10, 120, 380], target: [0, 81, 88], fov: 39, rect: [0, 0, 1, 1] }],
})
