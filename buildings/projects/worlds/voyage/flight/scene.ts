import { defineBuilding, type Point } from "astra-canvas"
import { Joinery, lens, paints, seq, swatch } from "../craft.ts"
import { launch } from "../sites.ts"

// Two cubics have the same derivative where the string changes direction.
// The gap at either end is intentional. At no point is the ball tethered.
export function arc(t:number):Point{
  const a:Point=[6,150,164],b:Point=[125,182,157],c:Point=[129,255,148],
    d:Point=[133,328,139],e:Point=[74,322,123],f:Point=[42,326,91]
  const [p,q,r,s]=t<.5?[launch,a,b,c]:[c,d,e,f]
  const v=t<.5?t*2:2*t-1, u=1-v
  const at=(i:number)=>u*u*u*p[i]+3*u*u*v*q[i]+3*u*v*v*r[i]+v*v*v*s[i]
  return [at(0),at(1),at(2)]
}

export default defineBuilding({
  name:"离手 · 弧线的第一个念头",namespace:"voyage-flight",environment:"ink",
  palette:{...paints("gold","edge","flame","heart","wine","bronze"),
    filament:swatch("朝阳的那一面","#ff914e",.02,undefined,.52),
    red:swatch("朱砂绳","#f72c0a",.04,undefined,.31)},
  build(){
    const p=new Joinery(), track=seq(127,t=>arc(.014+.956*t))
    p.line("core","wine",track,1.57)
    p.line("sunlit","filament",track.map(([x,y,z]):Point=>[x+.52,y+.51,z+.99]),1.16)
    p.line("swing","red",track.map(([x,y,z]):Point=>[x-.33,y-.1,z+1.32]),1.21)
    for(const [i,t] of [.083,.207,.359,.486,.655,.82].entries()){
      const [x,y,z]=arc(t)
      p.oval("bead-"+i,"gold",[x,y,z+.38],[2,2,2])
      p.oval("glint-"+i,"flame",[x+.1,y+.25,z+1.75],[1.14,1.14,1.14])
    }
    return p.parts
  },
  cameras:[lens("rise","离手以后",[-74,6,210],[44,180,132],53)]
})
