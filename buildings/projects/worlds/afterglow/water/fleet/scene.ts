import { defineBuilding, type Point } from "astra-canvas"
import { mast } from "../../stations.ts"
import { Joinery, lens, paints, seq, swatch, tau } from "../../../voyage/craft.ts"

function ship(j: Joinery, colors: boolean, flagship:boolean) {
  const hull=(f:number,s:number):Point[]=>seq(52,t=>[
    (t-.5)*88+f*(t-.5)*11, f*6-1+5.5*(2*t-1)**4, s*(.67+.33*f)*(1-t*.12)*(.7+12.3*Math.sin(Math.PI*t)**.68),
  ])
  j.strip("deck","ashwood",hull(1,-1),hull(1,1),1.2)
  j.line("bowsprit","keel",[[30,5,0],[61,17,0]],1.32)
  j.line("sprit-trim","gold",[[51,14,0],[63,18,0]],.86)
  for(const s of [-1,1]) {
    const g=j.group("side-"+s)
    g.strip("bilge","keel",hull(-.6,s),hull(.34,s),1.4)
    g.strip("planks","bronze",hull(.34,s),hull(1.18,s),1.3)
    for(const [n,f] of [.32,.76,1.22].entries()) g.line("strake-"+n,n===1?"iron":"gold",hull(f,s),.89)
    const rails=hull(1.6,s)
    g.line("rail","copper",rails,.67)
    for(let i=4; i<=48; i+=3) g.line("spindle-"+i,"bronze",[rails[i],hull(1,s)[i]])
    g.line("wake","froth",seq(19,t=>[45-103*t,.17,s*(1+10*Math.sin(t*Math.PI)+13*t)]))
    for(let k=0;k<7;k++) {
      const x=k*8-24, z=s*11*Math.sin(Math.PI*(x/94+.5))**.63
      g.box("glass-"+k,"amber",[x,3.7,z],[2.6,1.66,1.7])
      g.box("shutter-"+k,"keel",[x,5,z],[3.8,.98,2])
    }
    g.line("bowline","edge",[[60,17,0],[23,55,0],[0,68,0],[-26,46,0],[-43,11,s*5]])
  }
  const fold=(k:number,u:number,t:number):Point=>[k+7*Math.sin(Math.PI*t)*(1-u*u*.8)+u*3-1,0,u]
  for(const [b,[x,y,w,n]] of [[-25,43,11,2],[0,67,18,3],[23,54,14,3]].entries()) {
    const mast=j.group("mast-"+b,{translate:[x,0,0]})
    mast.cylinder("beam","umber",[0,y*.5+4,0],1.32,y-4,.72)
    mast.cylinder("nest","gold",[0,y-1,0],2.2,2.8,3.2)
    mast.cylinder("hat","iron",[0,y+.65,0],3.5,1.7)
    mast.line("staff","copper",[[0,y+1,0],[0,y+7,0]],.82)
    mast.oval("star","flame",[0,y+7,0],[1.16,1.15,1.14])
    const flag=(v:number)=>seq(14,t=>[-t*16,y+6+Math.sin(t*tau)*1.5-v*(4-2*t),Math.sin(t*6)*2] as Point)
    if(!flagship || b!==1) mast.strip("flag",b===1?"heart":"green",flag(0),flag(1))
    for (const side of [-1,1]) {
      for (let k=-1;k<=1;k++) mast.line("halyard-"+side+"-"+k,"keel",[[k*6,7,side*10],[0,y-1,0]])
    }
    for(let s=0;s<n;s++) {
      const high = y-4-(y-16)*s/n, h=(y-16)/n-1.75
      const radius=w*(.59+.21*s)
      const sail=mast.group("sail-"+s)
      const warp=(u:number,t:number):Point=>{
        const [dx,,dz]=fold(0,u,t)
        return [1.5+dx,high-h*t+1.35*u*u*t,dz*radius*(.86+.21*t)]
      }
      sail.line("yard","keel",[warp(-1.15,0),warp(1.15,0)],.85)
      for(let k=0;k<12;k++) {
        const line=(v:number)=>seq(12,t=>warp(v/6-1,t))
        sail.strip("canvas-"+k,(k===0||k===11)?"vellum":colors&&k>=5&&k<=6?"wine":"paper",line(k),line(k+1))
        if (k%3===0) sail.line("seam-"+k,"hem",line(k))
      }
      sail.line("hem","edge",seq(27,t=>warp(t*2-1,1)))
      for (const side of [-1,1]) sail.line("rope-"+side,"umber",[warp(side,0),warp(side,1),[-4,6,side*8]])
    }
  }
  j.strip("jib","paper",seq(18,t=>[58-32*t,17+32*t,-.2]),
    seq(18,t=>[34-9.2*t+Math.sin(t*Math.PI)*3,14+35*t,3*(1-t)]))
  for (const x of [-30,-27,-24]) j.box("stern-"+x,"amber",[x,8,0],[2,4,14])
  j.box("upper-deck","green",[-27,11,0],[11,2,16])
  j.box("wheelhouse","keel",[-27,8,0],[12,5,13])
  j.box("gallery","gold",[-33,8,0],[1,5,12])
}

// 岸上的活动从桅楼看起。前缘用低栏，帆角和旗索都留在观察者的背后。
function lookout(g:Joinery) {
  const x=mast[0]-1,z=mast[2]+6
  for(let i=-6;i<=6;i++) for(let k=-8;k<=5;k++) {
    const d=Math.max(Math.abs(i),Math.abs(k+2),Math.abs(i)+Math.abs(k+2)-4)
    if(d>6) continue
    const id="cell-"+i+"-"+k
    const rim=d===6
    g.span(id,rim?"copper":i===1 && k===-6?"gold":(i+12)%4===0?"umber":"ashwood",x+i,83,z+k)
    if(!rim) continue
    g.span("trim-"+id,"gold",x+i,82,z+k)
    if(k===-8) continue
    if((k+i)%2===0) g.span("upright-"+id,"keel",x+i,84,z+k)
    g.span("handrail-"+id,"bronze",x+i,k<-5?84:85,z+k)
  }
  for(const side of [-1,1]) {
    g.line("brace-"+side,"keel",[[x+.5,75,z+.5],[x+.5+side*5,82.5,z-5.5]],1.1)
    g.line("stay-"+side,"gold",[[x+.5,95,z+.5],[x+.5+side*6,85.5,z+1.5]])
    g.box("light-"+side,"amber",[x+.5+side*6,86.2,z+1.5],[1.1,2,1])
  }
  g.line("main","umber",[[x+.5,80,z+.5],[x+.5,99,z+.5]],1)
  g.oval("bead","flame",[x+.5,99,z+.5],[1.37,1.6,1.37])
  const standard=(v:number)=>seq(21,t=>[x+16*t,98+Math.sin(t*6)*1.21-v*(5-3*t),z+.5+Math.sin(t*8)*2.1] as Point)
  g.strip("flag","heart",standard(0),standard(1))
  g.line("line","gold",standard(.94))
}

export default defineBuilding({
  name:"潮间的信使",namespace:"first-sail",environment:"coast",seed:99,
  palette:{...paints("keel","umber","copper","bronze","gold","paper","vellum","ashwood","flame","amber","iron","green","heart","wine","edge"),
    hem:swatch("帆骨","#ebd1a5"),froth:swatch("白沫","#95e4e5",.1,"water",.28)},
  build() {
    const j=new Joinery()
    for (const [i,[x,z,size,yaw]] of [
      [253,254,1.06,-38],[-309,373,.83,149],[393,312,.72,64],
      [mast[0]-.5,mast[2]+6.5,1.24,194],[-504,336,.53,40],[92,-285,.52,15],
    ].entries()) ship(j.group("clipper-"+i,{translate:[x,0,z],scale:size,rotate:yaw}),i===0||i===3,i===3)
    lookout(j.group("watch"))
    return [{kind:"group",id:"flotilla",sampling:"touch",children:j.parts}]
  },
  cameras:[
    lens("nest","从桅楼初见海港",[mast[0]+.5,mast[1]+1.62,mast[2]+.5],[-2,136,43],69),
    lens("clipper","帆影",[210,56,406],[253,33,254],42),
    lens("sails","桅尖的风",[320,35,432],[250,41,254],49),
  ],
})
