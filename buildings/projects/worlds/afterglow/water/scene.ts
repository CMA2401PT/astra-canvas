import { defineBuilding, type Fill, type Palette, type Point } from "astra-canvas"
import { Joinery, clamp, grain, lens, swatch, tau, wave } from "../../voyage/craft.ts"
import { mist } from "../../voyage/field.ts"
import { land } from "../ridge/mass.ts"
import { shore, thrower } from "../stations.ts"
import fleet from "./fleet/scene.ts"

const dyes = [
  "#061c3c","#082a4b","#0c375f","#0a426d","#0b4c79","#145988","#156896","#197aa5",
  "#2388b4","#3198b8","#4db1c4","#74ccd0","#8ae2dd","#b4f1ec","#e5feff",
]
const palette: Palette = Object.fromEntries(dyes.map((color,i)=>[
  "t"+i,swatch("近岸水色 "+i,color,.09,"water",i>10?.16:0),
]))
const mirror: Fill = {
  name:"海上的字粒", preview:"t5",
  apply({local:[x,,z],seed,random}) {
    const r = (x/723)**4 + ((z+22)/505)**4
    const e = r + .016*mist(x/22,z/19,23) + .03*(random(9)-.5)
    if (e>1.015 || land(x,z)) return
    const eddy = mist(x/64,z/68,34)+.5*mist(x/28,z/20,34)
    const X = x+eddy*9, Z=z+eddy*2.3
    const dune = mist(X/156,Z/94,28)*1.15+mist(X/67,Z/65,10)*.67
    const ink = wave(X/14,Z*.71,seed)
    const crest = wave(x/5+3*eddy,z*1.1,seed+4)
    const wake = wave(x/43,z*.18,44)
    const quay = Math.min(
      Math.hypot((X-13)/190,(Z+5)/97),Math.hypot((X-shore[0])/42,(Z-shore[2])/41),
      Math.hypot((X-thrower[0])/46,(Z-thrower[2])/35),Math.hypot((X+478)/201,(Z-20)/198),
      Math.hypot((X-454)/175,(Z+27)/197),
    )
    const shallow = clamp(1-(quay-.93)*2.68)
    const rim = clamp((e-.78)*4.35)
    const current = Math.sin((Z+Math.sin(X*.043)*5+18*eddy)*.32)
    const sparkle = crest*.44+ink*.56
    if (rim>.19 && random(21)<rim*rim*.27) return random()>.92?"star":"bit"
    if (sparkle>.856 && (wake>.7 || current>.63)) return "star"
    if (quay>.92 && quay<1.17 && current>.93 && ink+crest>1.32) return "t14"
    const v = 1.02+ink*2.28+crest*1.32+wake*2.02+dune*1.25+.4*current+4.34*shallow+3.4*rim
    return "t"+clamp(Math.round(v),0,13)
  },
}

export default defineBuilding({
  namespace:"first-sea", name:"随机之海", seed:240, environment:"ink",
  palette:{...palette,bit:swatch("尚未说出","#268afb",.08,"water",.41),star:swatch("字粒","#98f6ff",0,undefined,.98)},
  fills:{mirror},
  build({place,random}) {
    const g=new Joinery()
    g.box("bay","mirror",[0,-.5,-22],[1476,1,1036])
    // 水沿分解成离散的格点。越靠外越疏，像一行还没有写完的字。
    for(let i=0;i<2200;i++) {
      const t=random("arc"+i)*tau, scatter=random("scatter"+i)
      const r=.987+.053*scatter
      const sign=(n:number)=>Math.sign(n)*Math.sqrt(Math.abs(n))
      const x=723*sign(Math.cos(t))*r,z=-22+505*sign(Math.sin(t))*r
      const y=(random("height"+i)-.57)*(7+scatter*scatter*53)
      const s=grain(i,34,209)<.89?1:2
      const pos:Point=[Math.floor(x)+s/2,Math.floor(y)+s/2,Math.floor(z)+s/2]
      g.box("drop-"+i,i%8===0?"star":i%3===1?"bit":"t"+i%9,pos,[s,s,s])
    }
    return [...g.parts,place("ships",fleet)]
  },
  cameras:[
    lens("coastline","山海之间",[0,443,901],[1,0,4],51),
    ...fleet.cameras!,
  ],
})
