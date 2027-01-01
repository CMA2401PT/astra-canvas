import { defineBuilding, type Point } from "astra-canvas"
import { Joinery, lens, seq, swatch, tau, paints } from "@/shared/lib/joinery.ts"
import { sun } from "../stations.ts"

export const probeSite: Point = [-325,984,10]

// 碟面朝向来处。曲面和背面的辐条从同一个抛物线取样，薄边与主梁完全重合。
function antenna(g: Joinery) {
  const rim = 27
  const point = (r: number,a: number): Point => [r*Math.cos(a),r*Math.sin(a),9+r*r/72]
  const circles=(r:number)=>seq(96,t=>point(r,t*tau))
  for (let k=0;k<rim;k++) {
    g.strip("skin-"+k,k<5?"shade":k===25?"edge":"chalk",circles(k+.02),circles(k+1.03),1.1)
  }
  g.line("lip","iron",circles(rim),.93)
  g.line("foil","gold",circles(rim-.55),.78)
  for (let k=0;k<28;k++) {
    const a=k/28*tau
    g.line("rib-"+k,"shadow",seq(27,t=>{
      const [x,y,z]=point(4+23*t,a)
      return [x,y,z-.95]
    }),.77)
    if (k%7===0) g.line("stay-"+k,"iron",[point(23,a),[0,0,32]],.57)
  }
  g.oval("axle","ink",[0,0,10],[6.5,6.5,3.8])
  g.oval("sensor","iron",[0,0,32],[3.7,3.7,4])
  g.oval("pin","amber",[0,0,34],[2,2,2])
}

function boom(g: Joinery, length: number, sections: number, radius: number) {
  const p=(t:number,side:number):Point=>[t*length,radius*Math.sin(side*tau/3)*(1-t*.72),radius*Math.cos(side*tau/3)*(1-t*.72)]
  for (let k=0;k<3;k++) {
    g.line("rail-"+k,"alloy",[p(0,k),p(1,k)],.73)
    g.line("laces-"+k,"edge",seq(sections*2,(u,i)=>p(u,(i%2)+k)))
  }
  for (const i of [0,.32,.68,.97]) g.oval("coupling-"+i,"gold",p(i,0),[1.6,1.6,1.6])
}

function bus(g: Joinery) {
  g.cylinder("body","ink",[0,0,-1],14,14,14,{rotate:[90,0,0]})
  for (let i=0;i<10;i++) {
    const a=i*tau/10
    const box=g.group("unit-"+i,{translate:[12*Math.cos(a),12*Math.sin(a),0],rotate:[0,0,36*i]})
    box.span("film","gold",-3,-4,-7,3,3,6)
    box.span("rim","bronze",3,-4,-6,4,3,6)
    box.span("board","iron",4,-3,-5,4,2,5)
    for (let p=-2;p<3;p+=2) box.line("loop-"+p,"foil",[[4,p,-7],[5,p,-3],[5,p,3],[4,p,6]])
    box.box("plug","azure",[5,-.5,4],[1.5,1.5,2])
  }
  for (const i of [-1,1]) {
    g.line("wire-"+i,"alloy",[[i*9,-8,-6],[i*19,-34,-17],[i*35,-66,-27]],.62)
    g.line("aerial-"+i,"edge",[[i*35,-66,-27],[i*46,-89,-37]])
  }
  boom(g.group("tail",{translate:[-12,4,-5],rotate:[0,162,4]}),119,16,3.4)
  g.oval("sensor","azure",[-125,-4,-41],[1.9,1.8,2])
  boom(g.group("optics",{translate:[15,3,-2],rotate:[0,-24,20]}),37,5,3)
  const camera=g.group("cameras",{translate:[48,15,13],rotate:[0,31,-12]})
  camera.box("shoe","iron",[0,0,0],[13,12,11])
  for (let k=0;k<2;k++) {
    const y=k*6-3
    camera.cylinder("hood-"+k,"ink",[3,y,7],3,10,3.8,{rotate:[90,0,0]})
    camera.cylinder("ring-"+k,"gold",[3,y,10],3.85,2,3.85,{rotate:[90,0,0]})
    camera.oval("lens-"+k,k?"azure":"green",[3,y,12.5],[2.21,2.21,1.6])
  }
  const power=g.group("power",{translate:[-12,-6,-2],rotate:[0,153,-28]})
  power.line("hub","alloy",[[0,0,0],[34,0,0]],2.65)
  for (let n=0;n<3;n++) {
    const a=power.group("cell-"+n,{translate:[17+9*n,0,0],rotate:[0,0,90]})
    a.cylinder("core","bronze",[0,0,0],4,8)
    for (let j=0;j<8;j++) {
      const t=j*tau/8
      a.box("fin-"+j,"iron",[4.3*Math.cos(t),0,4.3*Math.sin(t)],[4,8,1.2],{rotate:-45*j})
    }
    a.ring("collar","gold",[0,3,0],4,.82)
  }
}

// 给远行者一面唱片。刻线从同一颗星出发，最末一条指回窗灯的方向。
function record(g: Joinery) {
  g.cylinder("disc","gold",[0,-10,0],13.5,2.62)
  g.ring("rim","edge",[0,-11.5,0],13.25,.96)
  g.ring("groove","foil",[0,-11,0],10.6,.8)
  g.ring("groove-in","foil",[0,-11,0],8.7,.75)
  for (let k=0;k<13;k++) {
    const a=k*tau/13, r=5+Math.sin(k*4.2)*2
    g.line("groove-"+k,"bronze",[[-2,-12,0],[r*Math.cos(a)-2,-12,r*Math.sin(a)]])
  }
  g.box("cue","flame",[-2,-12,0],[2,1,2])
  g.line("pointer","edge",[[-2,-12,0],[6,-12,7],[8,-12,10]])
}

export default defineBuilding({
  name:"远行者 · 带着一张金唱片",namespace:"first-probe",environment:"ink",
  palette:{...paints("chalk","edge","ink","iron","shadow","bronze","gold","amber","flame","azure","shade","green"),
    foil:swatch("金箔","#ffbb47",.16,"metal",.18),alloy:swatch("银白合金","#bfc8dd",.13,"metal")},
  build() {
    const j=new Joinery()
    const g=j.group("craft",{rotate:[-17,36,-24]})
    bus(g.group("bus"))
    antenna(g.group("dish"))
    record(g.group("record",{rotate:[90,0,0]}))
    return [{id:"voyager",kind:"group",sampling:"touch",children:j.parts}]
  },
  cameras:[
    lens("probe","飞出晨昏线",[115,65,203],[-20,-8,0],36),
    lens("golden","金唱片",[-36,-28,-61],[-6,-4,-8],38),
    lens("beyond","从星际回望",[-192,41,148],[97,-89,-4],42),
    lens("drift","在远处回头",[-308,54,105],[sun[0]-probeSite[0],-195,-70],47),
  ],
})
