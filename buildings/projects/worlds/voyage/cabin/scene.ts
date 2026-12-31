import { defineBuilding, type Node } from "astra-canvas"
import daybreak from "../daybreak/scene.ts"
import room, { windowCameras } from "../window/scene.ts"
import { translated } from "../craft.ts"
import letter from "../letter/scene.ts"
import { home } from "../sites.ts"

// Restrict the original folded backdrop to the window frustum and the height limit.
// No sample, material, wall, horizon prop or sphere has been re-painted.
export default defineBuilding({
  ...daybreak,
  name: "远航 · 窗边与两只杯子",
  seed:108,
  cameras:translated(windowCameras, home),
  params: { ...daybreak.params, plate: 1 },
  build(ctx){
    const kept: Node[]=[]
    for (const item of daybreak.build(ctx)) {
      if (item.id === "morning" || item.id === "rainband") continue
      if (item.kind === "box" && item.id === "skylight")
        kept.push({...item,center:[62.5,631.5,-101.5],size:[309,277,1]})
      else if (item.kind === "box" && item.id === "sky-east")
        kept.push({...item,center:[216.5,631.5,47],size:[1,277,296]})
      else kept.push(item)
    }
    kept.push(ctx.place("window",room,{transform:{translate:home},params:{showSun:0}}))
    if (ctx.params.plate) kept.push(ctx.place("letter",letter,{transform:{translate:home}}))
    return kept
  }
})
