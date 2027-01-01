import { defineBuilding, road, type Fill, type Point } from "astra-canvas"
import { Joinery, lens } from "@/shared/lib/joinery.ts"
import { Mason, pigments } from "../harbor/stone.ts"
import { alley, levels } from "./wind.ts"
import { cottages, viaduct } from "./cornice.ts"

const panels=levels.flatMap((r,i)=>[viaduct(r,i),cottages(r,i)])
const stone:Fill={
  name:"向日的半级石阶",preview:"cream",
  apply({road,random}) {
    const {offset,depth}=road!
    if(depth>=2) return "ash"
    if(depth>=1) return "sand"
    if(depth<.5) return "half"
    if(Math.abs(offset)>4.5) return "brass"
    return Math.abs(offset)<.52?"cream":random()<.76?"sand":"white"
  },
}

function balustrade(){
  const g=new Mason()
  for(const side of [-1,1]) {
    for(let s=11;s<alley.length-10;s+=.5) {
      const at=(y:number,d=5.67)=>alley.at(s,d*side,y)
      g.set(...at(-2),"ash")
      g.set(...at(-1),"cream")
      g.set(...at(.9),"sand")
      g.set(...at(1.8),"brass")
      if(s%4===0) g.thread("cream",at(-1),at(2))
      if(s%33===0) g.lamp(...at(1.5,6.5))
    }
  }
  return g.finish("terrace","倾斜的石窗")
}
panels.push(balustrade())

export default defineBuilding({
  name:"长街在云上",namespace:"first-town",environment:"ink",palette:pigments,
  fills:{...Object.fromEntries(panels.map(p=>[p.part.id,p.fill])),stone},
  build(){
    const g=new Joinery()
    g.span("west-opening","air",-223,12,34,-218,19,38)
    g.span("north-opening","air",-221,506,71,-217,515,76)
    g.add(road("high-street",alley.samples.map(([x,y,z]):Point=>[x,y+.25,z]),
      {width:11,fill:"stone",thickness:4,smooth:false}))
    return [...panels.map(p=>p.part),...g.parts]
  },
  cameras:[
    lens("wind-street","在风中住下的人们",[-116,389,1013],[-120,273,-71],35,570),
    lens("wind-door","第一扇窗",[-229,45,91],[-272,66,-49],52),
    lens("wind-turn","石巷的转弯",[177,333,-138],[16,270,-258],44),
    lens("wind-stair","攀到云上",[-253,587,370],[-264,577,-49],42),
  ],
})
