import { defineBuilding, type Point } from "astra-canvas"
import { Joinery, lens, swatch } from "../craft.ts"
import { suspended } from "./plan.ts"

export const seat:Point = [111,6,103]
export const treads:Point[] = suspended(()=>{})

export default defineBuilding({
  name: "悬弧亭 · 不候问句", namespace:"voyage-neon", environment:"ink",
  params:{ light:0 },
  palette:{
    tuff:swatch("凝灰岩","#a4a6ae",.26,"brick"),
    birch:swatch("桦木","#efcf9b",.25,"plank"),
    glass:{...swatch("白玻璃","#cceeff",.01,"glass"),opacity:.54},
    lamp:swatch("海晶灯","#c9faf7",0,undefined,.67),
    verdigris:{...swatch("铜栅","#38857e",.22,"metal"),shape:"fence"},
    slate:swatch("无字黑石","#162339",.1),
    copper:swatch("初氧铜","#cb7e47",.25,"metal"),
    ivory:swatch("阶 · 象牙","#fff1d8",.1),
    shade:swatch("落影","#60667a",.24,"brick"),
    after:swatch("三秒余晖","#9fffff",0,undefined,1),
  },
  build({params}){
    const j=new Joinery()
    const grid=new Map<string, {pos:Point, f:string}>()
    const lights=suspended((x,y,z,f)=>grid.set([x,y,z].join(),{pos:[x,y,z],f}))
    const lit=lights[Math.round(params.light)-1]?.join()
    for(const [k,{pos:[x,y,z],f}] of grid){
      j.span("at-"+k.replaceAll(",","_"),k===lit?"after":f,x,y,z)
    }
    return j.parts
  },
  cameras:[
    lens("court","悬弧亭",[-13,17,16],[0,1.5,0],46),
    lens("exit","没有门的那一侧",[1.5,2.62,-4.5],[-3,2,3.5],75)
  ]
})
