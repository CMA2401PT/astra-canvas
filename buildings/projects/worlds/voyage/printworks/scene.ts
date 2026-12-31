import { defineBuilding, type Fill, type Point } from "astra-canvas"
import { Joinery, clamp, lens, paints, grain } from "../craft.ts"
import pages from "../leaves/scene.ts"

const binding=["wine","iron","persimmon","green","ashwood","shade","copper","foam","keel","vellum"]
function spine(x:number,y:number,seed:number,r:number) {
  const col=grain(Math.floor(x),Math.floor(y/6),seed)
  if (y%6===0) return "keel"
  if ((y%6===1 || y%6===4) && col>.56) return r>.4?"gold":"copper"
  return binding[Math.floor(col*binding.length)]
}
const shelf:Fill={
  name:"书脊高低",preview:"umber",
  apply({local,uvw:[u,v,w],seed,random}){
    return spine(local[0]+local[2],Math.floor(local[1]+12000),seed,random(1))
  }
}
// One bay in a two-sided colonnade. The arch is an opening in the stone, including at night.
const pier:Fill={
  name:"砖券 · 楣心与窗披",preview:"stone",
  apply({uvw:[u,v,w],params:p,seed,random}){
    const l=p.n*u, x=(l%1-.5)*p.pitch
    const y=v*p.h,rad=p.pitch*.366,dy=Math.max(0,y-(p.h-rad-3))
    const d=Math.hypot(x,dy)
    const k=grain(Math.floor(l),p.tier,seed)
    const center=Math.floor(l)===Math.floor(p.n/2)
    if(d>rad){
      if(d<rad+1.28) return Math.abs(x)<.8 && y>p.h-6 ? "gold":random(2)>.27?"paper":"edge"
      if(d<rad+2.32 || y<2) return "ash"
      if (w>.7 && y>2.1 && y<p.h-4.3) return k>.2?"stone":"copper"
      return p.ochre?"persimmon":random(1)<.17?"ash":"stone"
    }
    if(center || (k<.22 && p.open)) return
    if(w>.55 && y<2.1)return "vellum"
    if (w>.5) return
    if(p.books && k>.58) return spine(x,y|0,seed,random(3))
    if(Math.abs(x)<.7 || Math.abs(y-5.5)<.6 || Math.abs(y-p.h+6)<.74) return "keel"
    if(k>.31) return (y>4.8 && y<10?"flame":"amber")
    return "panes"
  }
}
const brick:Fill={
 name:"港口砌体 · 街窗",preview:"wine",
 apply({local:[x,y,z],uvw:[u,v,w],params:p,random}){
   const h=Math.floor(y), sp=Math.floor(x+z)
   if((h+30000)%10<1) return "bronze"
   if ((sp+30000)%6>=4 || (h+30000)%10<3 || (h+30000)%10>=9)
     return random(0)>.85?"umber":p.red?"wine":"persimmon"
   if((h+30000)%10===5) return "iron"
   return grain(Math.floor(sp/6),Math.floor(h/10),831)>.35?"amber":"ink"
 }
}
export default defineBuilding({
  name:"四面临海的印书所",namespace:"voyage-press",environment:"ink",seed:245,
  params:{bays:5,rows:3,levels:3,pitch:13,height:16,ochre:0,roof:1,open:0},
  normalize(p){
    const n=(v:number,lo:number,hi:number)=>clamp(Math.round(v),lo,hi)
    return {bays:n(p.bays,1,9),rows:n(p.rows,1,7),levels:n(p.levels,1,8),pitch:n(p.pitch,9,18),
      height:n(p.height,14,22),ochre:+(p.ochre>.5),roof:n(p.roof,0,2),open:+(p.open>.5)}
  },
  palette:paints("shade","stone","chalk","paper","vellum","persimmon","amber","flame","edge","iron","ash","keel","green","gold","bronze","ink","copper","wine","umber","ashwood","panes","foam","heart"),
  fills:{pier,shelf,brick},
  build({place,params:p,random}){
    const g=new Joinery()
    const W=p.pitch*p.bays,D=p.pitch*p.rows,H=p.height
    const y0=H*p.levels
    g.box("plinth","shade",[0,-1.75,0],[W+5,3.5,D+5])
    g.box("foot","gold",[0,-.8,0],[W+6,1.1,D+6])
    for(let level=0;level<p.levels;level++){
      const b=g.group("tier-"+level,{translate:[0,H*level,0]})
      const color=p.ochre?"ashwood":"stone"
      b.box("deck","umber",[0,-.5,0],[W,1,D])
      b.box("rug",level%2?"wine":"green",[0,-.5,0],[W-7,1,3.5])
      if(level>0) b.box("gutter","bronze",[0,-1.5,0],[W+4,1,D+4])
      for(const s of [-1,1]){
        const arch=(id:string,n:number,d:number,angle:number)=>{
          const wrap=b.group(id+s,{rotate:angle})
          const wall=wrap.box("lintels","pier",[0,H/2-1,d/2-1],[n*p.pitch,H-2,2.4])
          wrap.parts[0]={...wall,params:{n,h:H-2,pitch:p.pitch,tier:level,books:+(level>0),ochre:p.ochre,open:p.open}}
          for(let i=0;i<=n;i++){
            const x=(i-n/2)*p.pitch
            const col=wrap.group("column-"+i,{translate:[x,0,d/2+.5]})
            col.box("base","ash",[0,1.5,0],[3.8,3,3.8])
            col.box("shoulder",color,[0,H*.5,0],[2.4,H-2,2.6])
            col.box("flute",p.ochre?"copper":"chalk",[0,H*.46,1],[1.2,H*.57,1.44])
            col.box("collar","gold",[0,H-6.5,0],[3.55,1,3.44])
            col.box("cap","copper",[0,H-3.5,0],[3.9,1,3.5])
          }
          wrap.box("fascia",color,[0,H-2.5,d/2+1],[n*p.pitch+4,2,2.5])
          wrap.box("fillet","edge",[0,H-1.5,d/2+1],[n*p.pitch+4,1,3.3])
        }
        arch("long-",p.bays,D,s>0?0:180)
        arch("return-",p.rows,W,90*s)
        if(D>=25 && W>=27) {
          const pos:Point=[s*(W*.5-6),H*.37,-D*.18]
          b.box("stacks-"+s,"shelf",pos,[2,H*.74,D*.32])
          if(!level){
            b.box("counter-"+s,"keel",[s*W*.24,.7,D*.225],[W*.24,1.4,2])
            b.box("worktop-"+s,"ashwood",[s*W*.24,1.7,D*.225],[W*.27,1.01,3])
            b.box("paper-"+s,"paper",[s*W*.24,2.5,D*.225],[3,1,2])
            b.box("inkwell-"+s,"ink",[s*W*.24+2.5,2.5,D*.225],[1,1,1])
          }
        }
      }
      for(let i=0;i<p.bays;i++){
        const x=(i+.5-p.bays*.5)*p.pitch
        b.box("chain-"+i,"bronze",[x,H-3,0],[1,6,1])
        b.box("lamp-"+i,"amber",[x,H-6.5,0],[2.34,3,2.34])
        b.box("burner-"+i,"gold",[x,H-8.5,0],[2.66,1,2.66])
      }
    }
    // A narrow service staircase along the longer wall. Keep the front window
    // clear. Each new floor can be reached without flying.
    if(p.levels>1 && Math.max(W,D)>=H+11 && Math.min(W,D)>=18){
      const sideways=W>=D
      const off=-Math.floor(Math.min(W,D)/2)+4
      const start=-Math.floor(H/2)
      for(let k=0;k<p.levels-1;k++){
        const stairs=g.group("stairs-"+k,{translate:[0,H*k,0]})
        const span=(id:string,fill:string,t:number,a:number,b:number,h0:number,h1=h0)=>{
          const p=start+t
          if(sideways)stairs.span(id,fill,p,h0,off+a,p,h1,off+b)
          else stairs.span(id,fill,off+a,h0,p,off+b,h1,p)
        }
        for(let i=0;i<H;i++){
          span("clear-"+i,"air",i,-1,1,i+1,i+4)
          span("step-"+i,"umber",i,-1,1,Math.max(0,i-1),i)
          span("tread-"+i,i%4===0?"edge":"ashwood",i,0,1,i)
          if(i>0&&i<H-1){
            span("stringer-"+i,"bronze",i,-2,-2,i-1,i+1)
            span("light-"+i,i%6===2?"amber":"copper",i,-2,-2,i+2)
          }
        }
        span("lower","air",-1,-1,1,0,3)
        span("upper","air",H,-1,1,H,H+3)
      }
    }
    g.box("crown","iron",[0,y0-.5,0],[W+6,1,D+6])
    if (p.roof===1) {
      const width=W+13,depth=D+7
      g.box("tie","ashwood",[0,y0+1,0],[5,3,D+6])
      for (const s of [-1,1]) {
        g.box("eave-"+s,"copper",[s*W*.39,y0+.8+.035*W,0],[3,2+.076*W,D+4])
      }
      for(let i=0;i<=p.bays;i++){
        const x=(i-p.bays/2)*p.pitch
        const top=2.4+.13*Math.abs(x)
        for(const s of [-1,1]){
          g.box("pillow-"+i+"-"+s,"gold",[x,y0+top/2,s*D*.43],[2.33,top,2.75])
          if(i>0)g.line("cross-"+i+"-"+s,"copper",[[x,y0,s*D*.43],[x-p.pitch/2,y0+top-1,s*D*.43],[x-p.pitch,y0,s*D*.43]],1)
        }
      }
      return [...g.parts,place("folio",pages,{transform:{translate:[0,y0+2.5,0]},params:{
        width,depth,tone:p.ochre?1:0,lift:.41+random("wind")*.51
      }})]
    }
    if(p.roof===2){
      g.box("attic","brick",[0,y0+5,0],[W-2,10,D-1])
      for(let i=0;i<Math.ceil(D*.3);i++){
        const m=D+6-i*3.04
        g.box("seam-"+i,i%4===0?"copper":"green",[0,y0+10.5+i,0],[W+5,1,Math.max(1,m)])
      }
      g.box("chimney","wine",[.25*W,y0+D*.26+8,0],[4,14,4])
      g.box("flue","iron",[.25*W,y0+D*.26+15,0],[6,2,6])
    }
    return g.parts
  },
  cameras:[lens("archive","沿海书馆",[50,45,126],[0,28,0],40,100),
    lens("reading","自习桌",[0,3,11],[7,4,-7],65)]
})
