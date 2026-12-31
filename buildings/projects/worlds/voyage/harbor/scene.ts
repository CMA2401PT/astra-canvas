import { defineBuilding, type Node, type Point } from "astra-canvas"
import { Joinery, lens, paints, swatch, tau, seq, grain } from "../craft.ts"
import press from "../printworks/scene.ts"
import { bank, boat, chimney, crane, port } from "./quay.ts"
import { seat } from "../rest/scene.ts"

function orchard(j:Joinery,id:string,x:number,z:number,r:number,seed:number){
  const g=j.group(id,{translate:[x,7,z]})
  g.box("curb","ash",[0,1,0],[7,2,7])
  g.box("soil","fern",[0,2.1,0],[5,1,5])
  g.line("trunk","keel",[[0,2,0],[0,r*.7,0],[1,r,0]],1.24)
  for(let k=0;k<8;k++){
    const a=tau*k*.38197,p=grain(k,37,seed)
    const center:Point=[r*.34*Math.cos(a),r*(.66+.48*p),r*.34*Math.sin(a)]
    g.line("bough-"+k,"umber",[[0,r*.5,0],center],.78)
    const R=r*(.21+.08*p)
    g.oval("crown-"+k,k%3===2?"bud":k%4?"darkLeaf":"fern",center,[R*1.2,R,R])
  }
}
function garden(j:Joinery){
  j.box("island","headland",[-108,7.5,147],[102,21,74])
  j.span("stone","shade",-126,2,104,-90,4,112)
  j.span("stair","ashwood",-126,5,104,-90,6,112)
  j.span("marker","gold",-121,5,112,-118,6,112)
  for(let k=0;k<16;k++){
    const t=k/16*tau
    j.oval("quartz-"+k,k%2?"stone":"ash",[-109+44*Math.cos(t),1,147+31*Math.sin(t)],[5.2,4,4.5])
  }
}
function pressHall(j:Joinery){
  const p=j.group("rotary",{translate:[144,7,-26]})
  for(const x of [-8,8]){
    p.box("stand-"+x,"iron",[x,6,0],[3,12,6])
    p.box("cap-"+x,"copper",[x,12,0],[4,2,7])
  }
  for (const y of [4,9]){
    const k=p.group("press-"+y,{translate:[0,y,0],rotate:[0,0,90]})
    k.cylinder("journal","bronze",[0,0,0],1.22,25)
    k.cylinder("drum",y>4?"paper":"iron",[0,0,0],2.45,14)
    k.ring("drive","gold",[0,-12,0],3.4,1)
  }
  p.strip("strip","paper",seq(11,t=>[-6,6.5-t*3+.8*Math.sin(tau*t),t*12]),seq(11,t=>[6,6.5-t*3+.8*Math.sin(tau*t),t*12]))
  p.box("tray","ashwood",[0,2,11],[14,3,5])
}

export default defineBuilding({
  name:"潮字港 · 第一页", namespace:"voyage-port",environment:"ink",
  palette:{...paints("gold","bronze","vellum","edge","persimmon","iron","chalk","shade","ash","copper","amber","flame","wine","paper","umber","keel","stone","ashwood","green","bud","fern","foam","darkLeaf","petal","heart","ink"),
    vapor:{...swatch("薄雾","#fbe4cf",.05),opacity:.5},steam:swatch("白汽","#bbc1cb",.11)},
  fills:{headland:bank},
  build({place,seedFor}){
    const g=new Joinery(), city:Node[]=[]
    garden(g.group("terrace"))
    // Low stepped embankments leave the sea visible between the three book spines.
    port(g,"market",-36,-29,215,166)
    port(g,"paper-quay",8,83,94,63)
    port(g,"backyard",-4,-120,149,39)
    port(g,"print-hall",124,-28,155,168)
    port(g,"gas-quay",119,57,117,24)
    port(g,"last-shed",196,8,42,69)
    port(g,"breakwater",-153,-53,48,74)
    port(g,"mooring",111.5,80,9,30,7,true)
    port(g,"ticket",55,51,64,35)
    port(g,"lay-by",-84,53,50,34)
    port(g,"fork",-121,108,38,10,7,true)
    const courtyard=g.group("stonework",{translate:seat})
    for(const x of [-5,0,5])for(const z of [-5,0,5]){
      if(z-x<=7)courtyard.cylinder("column-"+x+"-"+z,"shade",[x+.5,-3,z+.5],1.5,7,2)
    }
    courtyard.span("ledge","ash",-6,-1,-6,6,-1,1)
    courtyard.span("shelf","ash",0,-1,2,6,-1,6)
    const house=(id:string,x:number,z:number,bays:number,rows:number,pitch:number,levels:number,roof:number,ochre=0,height=16)=>{
      city.push(place(id,press,{transform:{translate:[x,7,z]},seed:seedFor(id),
        params:{bays,rows,pitch,levels,roof,height,ochre,open:1}}))
    }
    house("first",-59,3,5,3,15,4,1,0,17)
    house("second",30,-54,5,3,16,7,1,0,16)
    house("third",7,84,3,2,12,1,1)
    house("woodcut",-79,-69,5,2,12,3,1,1)
    house("turner",-149,-50,3,2,11,2,2)
    house("stitch",-122,4,2,3,12,2,2,1)
    house("fold",33,12,4,3,13,3,2,1)
    house("ink",99,21,3,2,14,3,1,1)
    house("bindery",156,23,3,2,13,1,2,1)
    house("crane",183,-78,2,3,10,3,2)
    house("brick",114,-67,5,3,12,4,2,1)
    house("gate",197,14,1,3,11,1,2)
    for(const [i,[x,z,h]] of [[151,-69,107],[167,-74,94],[93,-19,78]].entries())
      chimney(g,x,z,h,"flue-"+i)
    crane(g,183,48,.88,-62)
    crane(g,58,61,.59,-32)
    crane(g,-39,90,.65,187)
    pressHall(g)
    for(const [i,[x,z,h]] of [[-112,39,11],[-49,42,9],[37,84,10],[84,47,12],[147,55,13],[-4,31,12],[-100,-28,10],[131,-7,8]].entries())
      orchard(g,"lime-"+i,x,z,h,seedFor("lime-"+i))
    for(let i=0;i<4;i++){
      const shop=g.group("bookstall-"+i,{translate:[-77+14*i,7,37]})
      shop.box("counter","keel",[0,1,0],[9,2,3])
      for (const x of [-4.5,4.5])shop.box("post-"+x,"copper",[x,3,0],[1.18,6,1.18])
      for(let x=-5;x<=5;x++)shop.line("awning-"+x,x%3===0?"paper":"wine",
        [[x,7,-2.5],[x,7.6,0],[x,5,3.7]],.95)
      shop.box("title","paper",[0,2.5,0],[4,1,2])
      shop.box("night","amber",[-3,4,1],[1,2,1])
    }
    boat(g,"return",[169,0,110],39,18,false)
    boat(g,"reed",[-39,0,173],29,19,true)
    boat(g,"linotype",[40,0,136],21,-18,false)
    boat(g,"ferry",[229,0,-17],32,-48,true)
    return [...g.parts,...city]
  },
  cameras:[
    lens("shore","在这里投球",[-176,70,272],[-52,47,56],49),
    lens("book","书页迎风",[141,118,265],[-14,70,-2],43),
    lens("press","最后一版",[126,17,-4],[144,12,-26],51)
  ]
})
