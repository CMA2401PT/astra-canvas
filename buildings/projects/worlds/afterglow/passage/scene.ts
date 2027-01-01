import { defineBuilding, road, type Fill, type Point } from "astra-canvas"
import { Joinery, lens, seq, beacon, paints, swatch, mix } from "@/shared/lib/joinery.ts"
import { survey } from "@/projects/worlds/voyage/causeway/path.ts"
import { launch } from "../stations.ts"

const west = survey([
  [-265,12,92],[-251,12,92],[-246,12,63],[-230,12,47],[-208,12,41],[-166,12,43],
  [-140,10,42],[-119,7,43],[-99,7,44],
])
const east = survey([
  [257,12,85],[235,12,85],[212,10,79],[192,7,59],[171,7,56],[138,7,61],[111,7,62],
])

const floor: Fill = {
  name:"低拱上的水纹",preview:"paper",
  apply({road,along}) {
    const {offset,depth}=road!
    if (depth>=1.0) return depth>2.24?"shade":"stone"
    if (depth<.5) return "half"
    const d=Math.abs(offset)
    if (d>4.38) return "gold"
    if (d>3.18) return "green"
    return d<.54?"edge":((along+1.4*d)%9)<1?"chalk":"paper"
  },
}

function bridge(group: Joinery, route: typeof east, n: number, run: number, start: number) {
  const deck=route.samples.map(([x,y,z]): Point=>[x,y+.25,z])
  group.add(road("street",deck,{width:11,smooth:false,thickness:2.9,fill:"tesserae"}))
  for(let i=0;i<=n;i++) {
    const at=start+i*run/n
    const [x,y,z]=route.at(at)
    const pier=group.group("p"+i)
    pier.cylinder("shaft","stone",[x,(y-2)/2,z],3.4,y,3.9)
    pier.cylinder("base","ash",[x,.85,z],4.9,2.7)
    for (const side of [-1,1]) {
      const g=pier.group(side>0?"out":"in")
      const [a,b,c]=route.at(at,5.2*side)
      g.cylinder("sill","stone",[a,b*.5,c],1.91,b)
      g.cylinder("gold","gold",[a,b-2,c],2.21,1)
      g.cylinder("waterline","green",[a,.5,c],2.57,2.5)
      if (i%2===0) beacon(g,"guide",[Math.floor(a)+.5,b,Math.floor(c)+.5],true)
      else g.oval("heart","azure",[a,b+2,c],[1.12,1.27,1.12])
      if (!i) continue
      const arc=(d:number,h:number,sag:number)=>seq(16,t=>route.at(at+(t-1)*run/n,side*d,h-sag*(2*t-1)**2))
      g.strip("spandrel","stone",arc(4.7,-1,0),arc(4.7,-3.5,5),1.65)
      g.line("arch","edge",arc(5.39,-3.36,5),.76)
      g.line("rail","bronze",arc(5.25,1.35,.13),.72)
      g.line("inlay","copper",arc(5.3,-1,.12),.81)
      for(let k=1;k<7;k++) {
        const s=at-run/n*k/7
        g.line("rail-"+k,"bronze",[route.at(s,side*5.3,-.9),route.at(s,side*5.3,1.4)])
      }
    }
  }
}

// 朱线从孩子手里的球飞向机腹下方。最后一段只留下稀疏的点，留给眼睛补上余下的弧。
export function throwLine(t: number): Point {
  const start:Point=[253,335,275], tangent:Point=[134,64,-13]
  const first:Point=[-45,184,347], end:Point=[-226,406,238]
  const controls=[launch,first,start.map((v,i)=>v-tangent[i]),start,start.map((v,i)=>v+tangent[i]),[60,548,295],end]
  const [a,b,c,d]=controls.slice(t<.5?0:3)
  const v=t<.5?t*2:t*2-1, u=1-v
  const axis=(k:number)=>u*u*(u*a[k]+3*v*b[k])+v*v*(3*u*c[k]+v*d[k])
  return [axis(0),axis(1),axis(2)]
}

function liftOff(j: Joinery) {
  const path=seq(176,t=>throwLine(mix(.011,.702,t)))
  j.line("underside","wine",path,.96)
  j.line("thread","vermilion",path.map(([x,y,z]): Point=>[x,y+.13,z+.71]),.88)
  j.line("light","wick",path.map(([x,y,z]): Point=>[x+.77,y+.59,z+.85]),.42)
  for (let i=0; i<27; i++) {
    const t=i<10?.041+i*.068:.707+.014*(i-10)
    const [x,y,z]=throwLine(t)
    const r=i<10?1.48:1.84-.067*(i-10)
    j.oval("gauge-"+i,i<10?"gold":"vermilion",[x,y,z+1],[r,r,r])
    j.oval("glint-"+i,"flame",[x+.5,y+.5,z+r],[Math.max(.88,r*.55),Math.max(.88,r*.61),Math.max(.88,r*.54)])
  }
}

export default defineBuilding({
  namespace:"first-passage",name:"球离开手，桥接住岸",environment:"ink",
  palette:{...paints("paper","chalk","stone","gold","shade","ash","green","edge","bronze","azure","amber","flame","iron","copper","wine"),
    half:{...swatch("台阶","#f8e9cb"),shape:"slab"},
    vermilion:swatch("朱线","#ff3423",.06,"metal",.42),wick:swatch("金丝","#ff9554",.01,undefined,.61)},
  fills:{tesserae:floor},
  build() {
    const j=new Joinery()
    bridge(j.group("morning"),west,6,152,6)
    bridge(j.group("evening"),east,4,92,8)
    liftOff(j.group("toss"))
    return j.parts
  },
  cameras:[
    lens("curve","如果扔得再远一些",[-166,35,416],[-4,201,302],74),
    lens("reach","飞出海湾",[-28,423,667],[94,395,122],50),
    lens("canal","风过桥下",[-191,18,-39],[-199,15,45],57),
  ],
})
