import { defineBuilding, type Point } from "astra-canvas"
import { Joinery, lens, paints, seq } from "../craft.ts"
import { up, survey } from "../causeway/path.ts"

const track=survey(up)
const leaves=[451,492,531,572,611,644,679,715,753,791,827,866,902]
function gust(j:Joinery,m:number,i:number){
  const size=.8+.23*Math.sin(i*1.62)+.13*Math.cos(i*.25)
  const length=15.1*size
  const rise=9.3*size
  const at=(u:number,v:number,h:number) => track.at(m+u,-v,h)
  // This is a flying press. The mast carries both the windward tip
  // of a sheet and a line of type impressed on the other side.
  const point=(side:number,t:number,w:number,sheet:number):Point=>{
    const q=t*size
    const bow=(4.33+1.6*side)*Math.sin(t*3.43)
    return at(side*(.37+t*length)+q*(w-.5)*2,6.2+10*w+q*3,
      3.3+w*6.5+bow+t*(rise*(1-.39*side)-sheet*2.18+size*5*(1-w))+.64*sheet*bow-t*t*2)
  }
  j.line("spar","bronze",[at(0,5,-7),at(0,5,4.5),at(0,17,11.6)],1.02)
  j.line("stay","edge",[at(0,5,-7),at(0,16,9)],.73)
  j.line("pin","gold",[at(0,5,-2),at(0,5,5)],.92)
  j.oval("joint","amber",at(0,5,5),[1.48,1.46,1.46])
  for (const side of [-1,1]){
    const ring=j.group(side<0?"back":"forward")
    for(let sheet=0;sheet<2;sheet++){
      const curve=(w:number)=>seq(12,t=>point(side,t,w,sheet))
      ring.strip("leaf-"+sheet,sheet?"paper":"chalk",curve(0),curve(1),1.23)
      ring.line("edge-"+sheet,sheet?"edge":"chalk",curve(.01),.93)
      if(!sheet)ring.line("top","edge",curve(1),.8)
    }
    ring.line("tension","bronze",[at(0,5,-2),point(side,.83,.45,1)],.63)
    if(side===1 && i%3===0){
      const [x,y,z]=point(side,.87,0,0)
      ring.line("tail","heart",[[x,y,z],[x+1.6,y-3,z],[x+6,y-6,z+2]],.88,true)
    }
  }
}

function marker(g:Joinery,s:number,dir:number,big:boolean){
  const high=big?21:12
  const d=dir*(big?9:7)
  const [x,y,z]=track.at(s,d)
  const w=big?5.4:3.1
  const k=g.group("room",{translate:[x,y,z]})
  const box=(id:string,mat:string,h:number,r:number,h1:number,r2=r)=>k.box(id,mat,[0,(h+h1)*.5,0],[r,h1-h,r2])
  box("stem","stone",-34,w-1.3,1)
  box("base","iron",-32,w+.66,-29)
  box("cap","gold",-29,w+.21,-28)
  box("step","ash",-6,w+.25,2)
  box("boss","edge",-4,w+1.1,-3)
  box("flag","copper",1,w,high)
  box("window","amber",high-7,w+.35,high-1.5)
  for (const i of [-1,1])for(const j of [-1,1])
    k.box("post-"+i+"-"+j,"iron",[i*w/2,high-4,j*w/2],[1.42,6.4,1.42])
  box("lintel","stone",high-1,w+2.2,high+.5)
  box("roof","green",high+.5,w+1.6,high+2)
  box("spire","gold",high+2,1.3,high+(big?11:5))
  if(big){
    k.line("tie","bronze",[[0,high+8,0],[6,high+3,0],[15,high-.8,0]],.8)
    k.line("flagstaff","green",[[0,high+7,0],[5,high+5,-1],[10,high+3,-1]],1.33)
    k.line("grass","amber",[[0,-33,0],[0,-39,0]],.83)
  }
  const [X,Y,Z]=track.at(s,dir*4.6,-4)
  g.line("link","stone",[[X,Y,Z],[x,y-5,z]],1.88)
}
export default defineBuilding({
  name:"读到风的那一页",namespace:"voyage-kites",environment:"ink",
  palette:paints("paper","chalk","stone","ash","amber","vellum","gold","edge","bronze","copper","heart","iron","green"),
  build(){
    const j=new Joinery()
    leaves.forEach((m,i)=>gust(j.group("gust-"+i),m,i))
    for (const [i,s] of [112,161,223,274,331,367,392,428,474,845,893,952,1265,1309,1351,1377,1416].entries()){
      const side=s<450 || s>1200?-1:1
      marker(j.group("tower-"+i),s,side,i%3===1||s===893||s===1265)
    }
    return j.parts
  },
  cameras:[lens("turn","看风翻页", [106,293,196],[58,274,60],38)]
})
