import { defineBuilding, type Point } from "astra-canvas"
import { Joinery, lens, paints, seq, tau, beacon } from "../craft.ts"

// The spine is an eccentric open truss. Twenty-five brass shoes mark one borrowed hour.
function rib(t:number, s:number, side:number):Point{
  const a=(54+236*t)*Math.PI/180
  const power=Math.sin(t*Math.PI)**1.19
  const web=s*(.45+11.65*power)
  return [-8+(127+web)*Math.cos(a),626+(102+web)*Math.sin(a),-25+side*(1.25+13*power)]
}
function truss(j:Joinery){
  for(const side of [-1,1]){
    const bay=j.group(side===1?"glass-side":"night-side")
    for(const edge of [-1,1]){
      const curve=seq(110,t=>rib(t,edge,side))
      bay.line("teak-"+edge,edge===1?"bronze":"copper",curve,1.56)
      bay.line("foil-"+edge,edge===1?"gold":"edge",seq(110,t=>rib(t,edge*1.12,side*1.061)),.76)
      bay.line("reflector-"+edge,"amber",seq(100,t=>rib(t,edge*.85,side*.98)),0)
    }
    for(let i=0;i<25;i++){
      const t=(i+.5)/25
      const web=bay.group("cell-"+i)
      web.line("spoke","gold",[rib(t,-1,side),rib(t,1,side)],.89)
      web.line("return","copper",[rib(t,i%2?-1:1,side),rib(Math.min(t+1/25,1),i%2?1:-1,side)],1.1)
      if(i!==24){
        web.line("support","bronze",[rib(t,-1,side),rib(Math.min(t+1/25,1),1,-side)],.66)
      }
      if(i>0&&i<24){
        const node=rib(t,1,side*1.10)
        web.oval("rivet",i===12?"heart":"flame",node,[1.46,1.46,1.45])
      }
    }
  }
  for(const u of [-1,1]){
    const band=j.group(u>0?"sunward":"inward")
    for(let i=0;i<25;i++){
      const t=(i+.5)/25
      band.line("link-"+i,"gold",[rib(t,u,-1),rib(t,u,1)],1.02)
    }
    for(const s of [-1,1])band.strip("skin-"+s,u>0?"copper":"bronze",seq(100,t=>rib(t,u,.78*s)),seq(100,t=>rib(t,u,s)))
    band.line("core","gold",seq(100,t=>rib(t,u,0)),.95)
  }
}
function interfaceDeck(j:Joinery) {
  j.span("apron","iron",-145,603,-35,-85,605,-15)
  j.span("rail-base","copper",-146,606,-36,-86,607,-14)
  j.span("deck","ashwood",-145,608,-35,-89,609,-15)
  for (let s=0;s<2;s++){
    const z=s===0?-36:-15
    j.span("berth-"+s,"gold",-142,608,z,-89,609,z)
    j.line("sling-upper-"+s,"copper",[[-126,670,z],[-114,642,z],[-96,611,z]],1.15)
    j.line("sling-fan-"+s,"bronze",[[-139,646,z],[-105,610,z]],.86)
    j.line("sling-lower-"+s,"gold",[[-127,566,z],[-108,598,z],[-57,604,z]],1.65,true)
    j.line("sling-pin-"+s,"iron",[[-123,566,z],[-95,592,z],[-52,604,z]],.96,true)
    const ring=j.group("drive-"+s,{translate:[-133.5,609.5,s===0?-42:-8]})
    for (const [i,rad] of [13,10,8,4].entries())
      ring.ring("gimbal-"+i,["iron","copper","edge","bronze"][i],[0,0,0],rad,i<2?1.64:.94,{rotate:[90,0,0]})
    for(let i=0;i<12;i++){
      const a=i/12*tau
      ring.line("key-"+i,i===3?"heart":"gold",[[Math.cos(a)*4,Math.sin(a)*4,0],[Math.cos(a)*11,Math.sin(a)*11,0]],.75)
    }
    ring.oval("axis","amber",[0,0,0],[3.3,3.3,3.3])
  }
  j.span("gangway","air",-144,610,-29,-89,615,-21)
  j.span("seam","heart",-145,609,-26,-90,609,-25)
  j.span("trunk","iron",-141,585,-32,-129,603,-17)
  for (let y=586;y<604;y+=5)j.span("casing-"+y,y===601?"gold":"copper",-143,y,-34,-127,y+1,-16)
  for(const i of [0,3])beacon(j,"lamp-"+i,[-106,610,-32.5+i*5],true)

}

/** A slender pendulum doubles as the edge of the orbital viewing instrument. */
function pendulum(j:Joinery){
  j.line("arm","gold",[rib(0,0,0),[66.5,729,47.5],[66.5,729,69.5]],.85)
  j.line("line","gold",[[66.5,729,69.5],[66.5,546,69.5]],.8)
  for (let i=0;i<4;i++){
    const y=[700,663,588,549][i],r=[3,4,7,2.3][i]
    const b=j.group("plumb-"+i,{translate:[66.5,y,69.5]})
    b.ring("brass","gold",[0,0,0],r,.83,{rotate:[90,0,0]})
    b.oval("star",i===2?"heart":"flame",[0,0,0],[r*.54,r*.56,r*.54])
  }
}
export default defineBuilding({
  name:"第二十五小时 · 铜月航架",namespace:"voyage-keel",environment:"ink",
  palette:paints("gold","bronze","copper","edge","iron","heart","ashwood","amber","flame"),
  build(){
    const j=new Joinery()
    truss(j.group("truss"))
    interfaceDeck(j.group("landing"))
    pendulum(j.group("chime"))
    return j.parts
  },
  cameras:[lens("crescent","月牙桁架",[133,672,373],[-38,626,-25],38,254)]
})
