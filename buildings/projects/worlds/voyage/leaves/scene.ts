import { defineBuilding, type Point } from "astra-canvas"
import { clamp, Joinery, lens, paints, seq, tau } from "../craft.ts"

export function dimensions(width:number,depth:number){
  const r=Math.max(8,Math.round(width/2)), run=Math.max(12,Math.round(depth))
  return {r,run,top:Math.ceil(.525*r+1)}
}

/** Each leaf is a ruled surface bending at the gutter. The fan opens to a
 * different angle on each side. In the single map the books are also roofs. */
export default defineBuilding({
  name:"风翻哪一页 · 书脊屋面",namespace:"voyage-book",environment:"ink",
  params:{width:82,depth:45,lift:.65,tone:0},
  palette:paints("bronze","paper","chalk","edge","vellum","gold","ash","ink","iron","green","wine","copper","ashwood","heart"),
  normalize(p){
    return {width:clamp(Math.round(p.width),16,150),depth:clamp(Math.round(p.depth),12,100),
      lift:clamp(p.lift),tone:clamp(Math.round(p.tone),0,2)}
  },
  build({params:p}){
    const {r,run}=dimensions(p.width,p.depth),g=new Joinery()
    const cover=["wine","green","iron"][Math.round(p.tone)%3]
    const n=Math.round(clamp(r/3.4,5,13))
    const verySmall=r<22
    for(const side of [-1,1]){
      const wing=g.group(side<0?"recto":"verso")
      const rise=.29+side*.065
      function at(t:number,w:number,z:number):Point{
        const bend=Math.sin(Math.PI*t),turn=clamp((w-.87)/.13)
        return [side*(.33+t*(r-1-turn*r*.047)),(w<0?0:.83)+r*(
          .13*t+w*(.113*t+.236*bend+.055*Math.sin(2.1*t))
          +turn*clamp(p.lift)*(.34+side*.086)*t**3 + rise*.11*bend
        ),run*z*.5]
      }
      const curve=(w:number,d:number)=>seq(18,t=>at(t,w,d))
      const frame=seq(18,t=>at(t,-.05,1.065))
      wing.strip("board",cover,frame,curve(-.05,-1.065),r<22?1.28:2.55)
      for(const z of [-1,1]){
        wing.line("gilding-"+z,"gold",curve(-.04,z*1.088),r<20?.72:1)
        if(!verySmall)wing.line("sleeve-"+z,cover,curve(.1,z*1.084),.87)
      }
      for(let i=0;i<=n;i++){
        const w=i/n
        const c=i===n?"chalk":i%4===1?"vellum":i%2?"paper":"edge"
        const a=1+.03*Math.sin(52*w)
        wing.strip("leaf-"+i,c,curve(w,a),curve(w,-a))
        if(i===0 || i===n || (!verySmall && i%3===0))
          wing.line("trim-"+i,"paper",curve(w,1.01),i===n?1.02:.74)
      }
      if (side>0 && !verySmall) {
        // One page studies a series of orbits. The text page is left unwritten.
        for (let k=0;k<3;k++){
          const u=.096+.054*k
          wing.line("orbit-"+k,k===2?"copper":"gold",seq(31,t=>{
            const [x,y,z]=at(.52+u*Math.cos(tau*t),1,u*1.95*Math.sin(tau*t))
            return [x,y+.61,z]
          }),0)
        }
      }
      if (!verySmall) {
        for(let i=0;i<4;i++) {
          const [x,y,z]=at(.84,-.06,i/2-.75)
          wing.oval("brass-"+i,"gold",[x,y-1.32,z],[1.24,1.4,1.23])
        }
      }
    }
    g.cylinder("hinge","copper",[0,0,0],Math.max(1.32,r*.066),run*1.11,undefined,{rotate:[90,0,0]})
    const k=Math.max(1,r*.06)
    g.line("marker","heart",[[0,2.5,run*.33],[0,1.83,run*.55],[.2,-2,run*.59],[1.6,-k*4,run*.57]],Math.max(.8,k*.58),true)
    return g.parts
  },
  cameras:[lens("folio","成册",[34,42,98],[0,8,0],42,82)]
})
