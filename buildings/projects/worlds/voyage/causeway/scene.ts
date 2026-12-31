import { defineBuilding, road, type Point, type Fill } from "astra-canvas"
import { Joinery, lens, paints, seq, mix, beacon } from "../craft.ts"
import { up, cloudFork, herFork, initial, firstBall, survey } from "./path.ts"

const way:Fill={
  name:"书页阶与金缝",preview:"paper",
  apply({road:r,along,random,params}){
    if(!r)return "stone"
    const side=Math.abs(r.offset)
    if(r.depth>=2.75) return "shade"
    if(r.depth>=1.65) return "stone"
    if(side>params.half-1.1) return "gold"
    if(r.depth>=1.05)return "vellum"
    if(side<.7) return along%24<1.4?"amber":"edge"
    return random(1)>.85?"chalk":"paper"
  }
}
type Course=ReturnType<typeof survey>

function arcade(j:Joinery,course:Course,half:number) {
  const {length,at}=course
  const count=Math.round(length/28), step=length/count
  for(let i=0;i<count;i++){
    const pier=j.group("arch-"+i)
    const start=i*step, end=(i+1)*step
    const y=at(start)[1], y2=at(end)[1]
    const land=y<145, mass=(land || (y>298 && y<352) || y>485)
    const foot=land?-3: y-(mass?44:23)-10*Math.cos(i*2.1)
    const thickness=mass?2.45:1.38
    const base=(s:number,h:number,d:number):Point=>{
      const [x,,z]=at(s,d);return [x,h,z]
    }
    const damper= y>480 && y<507
    for(const sign of [-1,1]){
      const side=pier.group(sign===1?"east":"west")
      const d=sign*(half-1.08)
      const column=(id:string,f:string,lo:number,hi:number,r:number)=>{
        const [x,,z]=at(start,d)
        side.box(id,f,[x,(lo+hi)*.5,z],[r,hi-lo,r])
      }
      const h=damper?Math.min(22,y-foot):y-foot
      column("post",mass?"stone":"ash",y-h,y-2,2*thickness)
      column("shoe","iron",y-h-2,y-h+1,2.6*thickness)
      column("ferrule","gold",y-h+1,y-h+2,2.8*thickness)
      column("head","shade",y-10,y-4,2.8*thickness)
      column("abacus","edge",y-7,y-5,3.4*thickness)
      if(!land && i%2===0) side.line("plumb","gold",[at(start,d,-h),at(start,d,-h-8)],.71)
      if(h>31){
        column("band","ash",y-32,y-30,2.5*thickness)
        column("string","gold",y-30,y-29,2.75*thickness)
        side.line("edge","chalk",[at(start,d+sign*thickness,-h+2),at(start,d+sign*thickness,-8)],.8)
      }
      const arch=(lower:number,d0:number)=>seq(17,t=>{
        const a=Math.PI*t,u=(1-Math.cos(a))*.5
        const s=mix(start,end,u)
        return at(s,d0,-4.8-(mass?18:12)*(1-Math.sin(a))-lower)
      })
      const edge=arch(0,d), inset=arch(-1.8,d), upper=seq(17,t=>at(mix(start,end,(1-Math.cos(t*Math.PI))/2),d,-2))
      side.strip("vault",mass?"ash":"stone",inset,upper,1.7)
      side.line("voussoirs",mass?"stone":"vellum",edge,1.32)
      side.line("lip","chalk",arch(0,d+sign*1.1),.72)
      side.box("key",i%4===0?"amber":"gold",at((start+end)/2,d,-5.5),[2.8,4.7,2.8])
      if(y>151 && i%3===0 && y<425) {
        const low=Math.min(y,y2)-23
        side.line("tie","bronze",[base(start,low,d),base(end,low,d)],.79)
        side.line("stud","gold",[at(start+step*.5,d,-7),base(start+step*.5,low,d)],0)
      }
    }
    if(i%5===1) {
      const h=land?5:7
      pier.box("stage","iron",at(start,0,-h),[half*1.55,2,half*1.55])
    }
  }
}

function deck(j:Joinery,points:Point[],width:number,isMain=false,guards=true){
  const c=survey(points), half=width*.5
  if(isMain)arcade(j.group("arcade"),c,half)
  else {
    const n=Math.max(1,Math.round(c.length/15))
    for(let i=0;i<n;i++){
      const s=(i+.5)*c.length/n, [x,y,z]=c.at(s)
      const foot=y>250?y-15:-1
      j.cylinder("column-"+i,"ash",[x,(y+foot)/2-1,z],1.75,y-foot,2.4)
      j.cylinder("capital-"+i,"gold",[x,y-3,z],2.9,1.4,3.5)
    }
  }
  j.add(road("open",c.samples.map(([x,y,z]):Point=>[x,y+5,z]), {width:width-2.6,thickness:5.05,smooth:false,fill:"air"}))
  j.add(road("paving",c.samples,{width,smooth:false,thickness:3.8,fill:"travertine",params:{half}}))
  if(!guards)return
  for(const sign of [-1,1]){
    const wall=j.group("rail-"+sign)
    const line=(h:number,o:number)=>c.metres.map(s=>c.at(s,sign*(half+o),h))
    wall.line("shadow","iron",line(-2,.2),.97)
    wall.line("outer","vellum",line(-1.2,.69),.81)
    wall.line("cord","copper",line(.91,-.5),.72)
    wall.line("vermillion",isMain?"heart":"gold",line(2.5,-.5),isMain?1.07:.83)
    const n=Math.floor(c.length/4)
    for(let i=1;i<n;i++){
      const s=i*c.length/n
      const [x,y,z]=c.at(s,sign*(half-.54))
      wall.box("strut-"+i,i%5===1?"gold":"bronze",[x,y+.34,z],[1.32,5.45,1.32])
      if(i%16===(sign>0?0:8)) beacon(wall,"lamp-"+i,[Math.floor(x)+.5,Math.floor(y)+1,Math.floor(z)+.5],true)
    }
  }
}

export default defineBuilding({
  name:"接下去的路 · 朱线拱廊",namespace:"voyage-path",environment:"ink",
  palette:paints("paper","chalk","stone","vellum","ash","iron","shade","gold","bronze","edge","amber","heart","copper","flame"),
  fills:{travertine:way},
  build(){
    const p=new Joinery()
    deck(p.group("fly"),up,11,true)
    deck(p.group("harbour"),initial,8,false,false)
    deck(p.group("bank"),firstBall,7,false,false)
    deck(p.group("sleeve"),cloudFork,6,false,false)
    deck(p.group("balcony"),herFork,6,false,false)
    // One can leave the route, in either direction, without vaulting the rail.
    p.span("fork","air",-129,481,80,-108,490,92)
    p.span("pad","stone",-129,478,80,-108,480,92)
    p.span("gilt","edge",-128,480,84,-109,480,85)
    p.span("islet","stone",-185,477,90,-141,480,117)
    p.span("roof","paper",-184,480,91,-142,480,116)
    p.span("rim","gold",-185,478,118,-141,479,118)
    p.span("pier","shade",-175,444,98,-151,476,109)
    const arm=p.group("balcony-lip")
    for (let i=0;i<5;i++){
      const x=-183+10*i
      arm.span("shoe-"+i,"stone",x-1,474,116,x+1,477,118)
      arm.span("tile-"+i,"bronze",x-1,476,117,x+1,477,119)
      arm.span("light-"+i,"amber",x,475,119)
      arm.line("corbel-"+i,"stone",[[x,476,116],[-163+(x+163)*.57,458,104]],1.32)
      if(i>0)arm.line("arch-"+i,"edge",seq(12,t=>[x-5-5*Math.cos(Math.PI*t),471+5*Math.sin(Math.PI*t),117]),.86)
    }
    p.span("last","air",-149,610,-28,-136,614,-22)
    p.span("final","gold",-150,609,-28,-137,609,-22)
    return p.parts
  },
  cameras:[lens("helix","印刷港上空",[50,440,833],[-32,320,30],48,700)]
})
