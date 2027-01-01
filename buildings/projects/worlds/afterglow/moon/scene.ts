import { defineBuilding } from "astra-canvas"
import { Joinery, lens, swatch } from "@/shared/lib/joinery.ts"
import { pigments } from "../harbor/stone.ts"
import { crescent } from "./moorage.ts"
import { writingDesk, lampwork } from "./desk.ts"
import { hull, roof, sails, walls } from "./hull.ts"
import { horizon } from "./earth.ts"
import { eyes } from "./seats.ts"

const timbers=[hull(),walls(),roof(),writingDesk(),horizon()]

export default defineBuilding({
  name:"第二十五小时 · 月上窗前",namespace:"first-moon",environment:"ink",
  palette:{...pigments,wisp:{...swatch("热茶","#ebdfcf",.11),opacity:.24},starlight:swatch("星芒","#45bdff",0,undefined,.8)},
  fills:Object.fromEntries(timbers.map(t=>[t.part.id,t.fill])),
  build() {
    const frame=new Joinery(), details=new Joinery()
    crescent(frame.group("crescent"))
    sails(details.group("sail"))
    lampwork(details)
    return [...frame.parts,...timbers.map(t=>t.part),...details.parts]
  },
  cameras:[
    lens("house","帆下暖屋",[61,970,182],[-55,922,-20],42),
    lens("deck","门外",[-131,901,-25],[-64,914,-25],67),
    lens("copper-moon","第二十五小时",[5,930,690],[-13,898,-23],29,283),
    lens("window-left","左边的杯子",eyes[0],[185,874,-25],56),
    lens("window-right","往右 1.08 格",eyes[1],[185,874,-25],56),
    lens("window-desk","晨光下的搪瓷",[-54,906,-45],[-36,902,-28],53),
  ],
})
