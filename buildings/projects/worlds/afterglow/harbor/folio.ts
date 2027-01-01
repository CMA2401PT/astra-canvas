import type { Point } from "astra-canvas"
import { clamp, grain, tau } from "@/shared/lib/joinery.ts"
import { Mason, type Dye } from "./stone.ts"

export interface Volume {
  title: string
  // front 是书口的低点。长边向山上倾，读者在海上也能看到扉页。
  front: Point
  width: number
  depth: number
  rise: number
  skew: number
  turn: number
  center: [number,number]
  storeys: number
  radius: number
  depthRadius: number
  binding: Dye
}

export const novels: Volume[] = [
  {title:"球离开了手",front:[-88,68,61],width:96,depth:84,rise:31,skew:10,turn:.21,
    center:[-77,4],storeys:3,radius:43,depthRadius:30,binding:"wine"},
  {title:"赶在昨天以前",front:[-4,145,-4],width:89,depth:80,rise:32,skew:-3,turn:.46,
    center:[-2,-56],storeys:7,radius:40,depthRadius:27,binding:"deep"},
  {title:"在纸上读到的太阳",front:[77,221,-63],width:86,depth:76,rise:31,skew:9,turn:1,
    center:[84,-109],storeys:10,radius:38,depthRadius:26,binding:"indigo"},
]

// 全书只有一条脊。羊皮纸从订线拱起，页脚受海风影响，远端可以向外扭转。
function height(book:Volume, t:number, u:number, leaf:number): number {
  const right=u>0
  const r=Math.abs(u)
  const arc=book.width*(right?.217:.254)*Math.sin(r*(right?2.74:2.89))
  const back=book.rise*t-2.1*Math.sin(t*Math.PI)
  const lift=book.turn*(right?1:.14)*leaf**3
  const heel=(right?4:-3)*r*r
  const feather=leaf*(3.4+10.8*Math.pow(r,.69))+lift*(12+7*t)*r*r
  return book.front[1]+back+heel+arc+feather
}

// 墨图刻在纸面上。三幅插图依次画出落球、越地平线的航迹和有睫毛的太阳。
function plate(id:number,x:number,y:number):Dye|null {
  const d=Math.hypot(x,y)
  if(d>18.9) return null
  if(Math.abs(d-18)<.56) return "brass"
  if(id===0) {
    if(Math.abs(Math.hypot(x+1,y+25)-22)<.8) return "teal"
    if(Math.abs(y-8+x*x*.072)<.88) return "bronze"
    if(Math.hypot(x-6,y-6)<2.6) return "rose"
    if(Math.abs(x+10)<.7 && y<0) return "wash"
  } else if(id===1) {
    const v=y-.34*x
    if(Math.abs(Math.hypot(x,y+23)-19)<.65) return "teal"
    if(Math.abs(v-4)<.94 && x<13 || Math.abs(v-4)<(.4-.086*x)*5 && x>=-8 && x<2) return "indigo"
    if(Math.hypot(x+7,y-10)<3.8) return "copper"
  } else {
    if(d<4) return "brass"
    if(Math.abs(d-6)<.97 || Math.abs(Math.abs(y)-10*(1-(x/16)**2))<.85 && Math.abs(x)<17) return "bronze"
    if(Math.cos(16*Math.atan2(x,y))>.69 && d<15) return "saffron"
  }
  return "ivory"
}

// 行末的空白随段落变化。用双细线、角花和朱笔首字把图版和正文分开。
function ink(id:number,u:number,t:number,recto:boolean):Dye {
  const x=u*79, y=(1-t)*75
  const edge=Math.min(x,79-x,y,75-y)
  if(edge<1.1) return "saffron"
  if(Math.abs(edge-4)<.55) return "brass"
  if(Math.abs(edge-6)<.44) return "saffron"
  if(Math.hypot(Math.min(x,79-x)-7,Math.min(y,75-y)-7)<2.4) return "brass"
  const figure=recto===(id===1)
  if(figure) {
    const illustration=plate(id,x-39,y-27)
    if(illustration) return illustration
    if(y<48) {
      if(Math.abs(Math.abs(x-39)-23)<.6 && y>11 && y<44) return "saffron"
      if(Math.abs(y-47)<.56 && Math.abs(x-39)<20) return "brass"
      return "parchment"
    }
  }
  if(y<10 || x<11 || x>68 || y>65) return "parchment"
  if(!figure && y<19) {
    if(Math.abs(y-14)<1.28 && Math.abs(x-39)<19) return "bronze"
    if(y<13.5 && y>11.5 && Math.abs(x-39)<23) return "saffron"
    return "parchment"
  }
  const line=Math.floor((y-19)/3.24)
  const dir=recto?x:79-x
  if(line===0 && dir<19 && y<24) return dir<17 && y<23?"rose":"brass"
  if(line%6===5 || (y-19)%3.24>1.16 || dir<11+4*+(line%6===0)) return "ivory"
  const length=grain(line+id,recto?1:2,1345)
  if(dir>(line%6===4?45:60)+length*8 || grain(Math.floor(dir/1.42),line+id*14,77)<.16) return "ivory"
  return grain(Math.floor(dir/8),line,32)>.72?"ash":"wash"
}

export function pages(book:Volume,id:number) {
  const g=new Mason()
  const [X,Y,Z]=book.front
  const {width,depth,skew,turn}=book
  // 书芯上下两面封边，中间几层只需刻出切口。最上面一对完全展开的纸会投下真阴影。
  const cuts=[0,.12,.24,.39,.49,.63,.78,1]
  for(let i=0;i<cuts.length;i++) {
    const leaf=cuts[i], upper=i===cuts.length-1, cover=i===0
    const full=cover || upper || i===5
    for(let z=Z-depth-9;z<=Z+7;z++) for(let x=X-width-18;x<=X+width+19;x++) {
      const t0=(Z-z)/depth
      const side=x-X-skew*t0
      const wind=leaf**3*turn*(side<0?.21:1)
      const r=width-leaf*6-19*wind
      const u=side/(r*(1-.061*t0))
      const w=Math.abs(u)
      const bow=5.5*w*w-3*Math.sin(3.6*u)+1.8*Math.sin(4.9*w)*leaf
      const t=(Z-z-bow-2*leaf-4*wind*w)/(depth-5*leaf-2*w)
      if(t<0 || t>1 || w>1) continue
      const edge=Math.min(t*depth,(1-t)*depth,(1-w)*r)
      if(!full && edge>4.1) continue
      const h=Math.round(height(book,t,u,leaf))
      const rib=Math.abs(t-.5)<.014 || Math.abs(t-.13)<.018 || Math.abs(t-.83)<.018
      let c:Dye
      if(cover) c=edge<2?"brass":w<.04?"bronze":rib?"copper":book.binding
      else if(upper) c=w<.022?"saffron":ink(id,w,t,u>0)
      else c=edge<.95?i%2?"saffron":"ivory":i<3?"cream":"vellum"
      if(cover && (edge<2 || w<.032 || rib)) g.set(x,h-2,z,edge<1?"gold":"bronze")
      if(edge<1.42 || !upper && w<.08 || w<.19 && full || wind>.42 && w>.7)
        g.set(x,h-1,z,cover?book.binding:i%2?"saffron":"cream")
      if(!cover && edge<2.46 && i!==7) {
        const prev=height(book,t,u,cuts[i-1])
        for(let h0=Math.round(prev);h0<h;h0++) g.set(x,h0,z,h0===h-1?"saffron":"cream")
      }
      g.set(x,h,z,c)
    }
  }
  // 架起书的弧形桁架在两侧收尖，在中缝处加粗；读者从下面可以看见书脊的装订线。
  for(const t of [.09,.25,.51,.80,.92]) {
    for(const sign of [-1,1]) {
      const foot:Point=[X+skew*t+sign*(17+t*8),Y+t*book.rise-12,Z-t*depth]
      for(let i=0;i<width-.05;i++) {
        const u=sign*i/width
        const x=X+skew*t+u*width*(1-.061*t)
        const h=height(book,t,u,0)
        const z=Z-t*(depth-2*Math.abs(u))-5.5*u*u+3*Math.sin(3.6*u)
        for(let k=1;k<=3;k++) g.set(x,h-k,z,k!==2?"bronze":"gold")
        if(i===55 || i===35 || i===72) {
          const base:Point=[foot[0]+(i-45)*.22*sign,foot[1]+1,foot[2]]
          g.thread(i===55?"gold":"oak",base,[x,h-3,z])
        }
      }
    }
  }
  // 朱红书签从中缝垂落。三枚坠饰各自长出一片小小的光芒。
  for(let i=0;i<47;i++) {
    const u=i/46, x=X-u*u*15+3*Math.sin(u*tau), z=Z+1+u*6
    const y=Y+3-u*29
    for(let k=-2;k<=2;k++) g.set(x+k,y,z-k*.38,Math.abs(k)===2?"wine":"scarlet")
    if(i===46) {
      for(let a=-4;a<=4;a++) for(let b=-5;b<=5;b++)
        if(Math.abs(a)+Math.abs(b*.8)<=4) g.set(x+a,y-4+b,z,Math.abs(a)+Math.abs(b*.8)>2?"brass":"honey")
    }
  }
  return g.finish("paper-"+id,book.title+" · 扉页")
}
