import {defineBuilding, type Point} from "astra-canvas"
import {Workshop, camera} from "../joinery.ts"
import burst from "./burst/scene.ts"
import year from "./year/scene.ts"
import lantern from "../lantern/scene.ts"

// 红梅、金柳和玉兰三层。火星沿各自的发射半径洒出，环心上方特意不挂灯。
const night:[string,Point,number,number,number,number][]=[
  ["peony",[-162,241,-123],49,0,0,12],
  ["welcome",[-95,265,-125],19,1,1,12],
  ["brocade",[-220,193,-139],17,2,1,-10],
  ["blossom",[153,248,-139],44,4,0,-20],
  ["jade",[195,187,-106],31,2,0,-15],
  ["plum",[120,179,-129],16,3,1,-25],
  ["tide",[-209,164,29],23,1,2,73],
  ["spark",[-219,132,131],18,0,1,55],
  ["comet",[213,157,81],24,3,2,-47],
  ["blush",[158,150,188],23,0,0,169],
  ["harbour",[-156,158,190],25,2,1,156],
  ["flame",[-119,191,198],16,4,2,173],
]
export default defineBuilding({
  name:"满城花火 · 天灯会",namespace:"lights-over-the-river",seed:1328,environment:"ink",
  params:{blooms:1,lanterns:72,year:1},
  normalize:({lanterns})=>({lanterns:Math.max(0,Math.min(120,Math.floor(lanterns)))}),
  build({params,random,seedFor}){
    const s=new Workshop()
    if(params.blooms)for(const [id,position,radius,colour,form,angle] of night)
      s.put(id,burst,position,{radius,colour,form},angle,seedFor(id))
    if(params.year)s.put("year",year,[0,144,-114])
    for(let i=0;i<params.lanterns;i++){
      const id="wish-"+i
      const sign=i%2?-1:1
      const x=sign*Math.round(55+163*random(id+"x")),z=Math.round(-190+377*random(id+"z"))
      const y=Math.round(109+random(id+"y")**1.6*112)
      if(x<0&&x>-174&&x< -109&&Math.abs(z+85)<34&&y<187)continue
      // 从南岸看，避开羊的轮廓、金塔尖和烟花的花心。
      const k=590/(472-z),screenX=x*k,screenY=162+(y-162)*k
      if(screenY>127&&screenY<227&&Math.abs(screenX)<123)continue
      if(x<0&&Math.abs(screenX+151)<13&&screenY<199)continue
      if(night.slice(0,6).some(([, [a,b],r])=>Math.hypot(screenX-a,screenY-b)<r*.86))continue
      if(y<150&&Math.abs(x)>182)continue
      if(y<146&&Math.abs(x)>95&&z< -43)continue
      if(y>140&&Math.abs(x)<95&&z< -43)continue
      if(night.some(([, [a,b,c],r])=>Math.hypot(x-a,y-b,z-c)<r+10))continue
      s.put(id,lantern,[x,y,z],{form:3,colour:0})
    }
    return s.parts
  },
  cameras:[camera("crown","星火",[0,144,408],[0,185,-90],33)],
})
