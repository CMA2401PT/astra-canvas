import type { Point } from "astra-canvas"
import { grain, mix } from "@/shared/lib/joinery.ts"
import { Mason, type Dye } from "../harbor/stone.ts"
import { alley, type Reach } from "./wind.ts"

// 拱券的肩部顺坡倾斜，拱脚垂直入水。出云后，柱脚缩成一座座提灯的小尖塔。
export function viaduct(reach:Reach, number:number) {
  const {path,begin,end,name}=reach, {at}=path
  const g=new Mason()
  const spans=[begin]
  for(let s=begin; s<end;) {
    const step=31+Math.round(28*grain(Math.round(s),61,207))
    s=end-s-step<25?end:s+step
    spans.push(s)
  }
  for(let k=0;k<spans.length;k++) {
    const s=spans[k]
    const [,y]=at(s)
    const footing=path===alley && y<170
    const width=number?8:6
    const h=footing?y+1:42+Math.floor(36*grain(k,14,81))
    const thick=k%3===1?3:2
    for(const sign of [-1,1]) {
      const d=(width+.5)*sign
      const [x,,z]=at(s,d)
      for(let a=5;a<h;a++) {
        const taper=a>h-21 && !footing
        const r=taper?a>h-10?0:1:thick
        const band=a%22===7 || a%22===9
        const mat:Dye=band?"brass":a%22===8?"oak":a<10?"sand":a>h-5?"shadow":"ash"
        const center=at(s,d*(taper?1-.26*((a-h+21)/21):1))
        for(let u=-r;u<=r;u++) for(let v=-r;v<=r;v++) {
          const radius=Math.hypot(u,v)
          if(radius>r+.36 || r>1 && radius<r-1) continue
          const stone:Dye=mat==="ash" && (u>0 || v>0)?"sand":mat
          g.set(center[0]+u,y-a,center[2]+v,stone)
        }
        if(!taper && !band) g.set(...at(s,d+sign*(r+.43),-a),"cream")
      }
      if(!footing) {
        g.thread("brass",at(s,d,18-h),at(s,d*.74,-h),at(s,d*.48,-h-7))
        g.set(...at(s,d*.5,-h-5),"honey")
      }
      if(k===0) continue
      const gap=s-spans[k-1]
      for(let i=0;i<=Math.ceil(gap*1.7);i++) {
        const u=i/Math.ceil(gap*1.7)
        const t=mix(spans[k-1],s,u)
        const low=9+(1-Math.sqrt(1-(2*u-1)**2))*(17+gap*.15)
        for(let q=4;q<=Math.ceil(low+1);q++) {
          const hat=q>=Math.floor(low)
          const col:Dye=q===4?"walnut":hat?"white":q===5?"cream":q>low-2?"ash":"sand"
          g.set(...at(t,d,-q),col)
          g.set(...at(t,d-sign,-q),hat?"cream":"ash")
          if(hat || q===5 || i%17===4) g.set(...at(t,d+sign,-q),hat?"cream":"sand")
        }
        g.set(...at(t,d+sign*1.62,-low+.75),"brass")
        g.set(...at(t,d+sign,-3),"ash")
        if(number) for(let j=5;j<=width;j++) g.set(...at(t,sign*j,-3),"sand")
      }
      const middle=s-gap/2
      g.lamp(...at(middle,d,-16),true)
      g.thread("gold",at(middle,d,-10),at(middle,d,-12))
    }
    for(let d=-width;d<=width;d++) {
      const h=-11+4*Math.sqrt(1-(d/width)**2)
      g.thread("sand",at(s,d,h),at(s,d,-3))
      g.set(...at(s,d,h),"cream")
    }
  }
  return g.finish("arches-"+number,name+" · 临空的拱")
}

// 大小相套的火柴盒般的铺子只占路的一侧。袖珍阁楼的亮窗和小露台沿着长坡一盏盏往上。
export function cottages(reach:Reach, number:number) {
  const {path,begin,end,name}=reach
  const {at}=path
  const g=new Mason()
  let s=begin+7,k=0
  while(s<end-7) {
    const seed=Math.floor(s*13)
    const bay=6+Math.floor(10*grain(seed,k,11))
    const high=grain(k,seed,14)
    const h=high>.88?35:high>.63?23:high>.27?15:9
    const d=7+Math.floor(6*grain(k,seed,9))
    const left=(k%7!==2 && k%11!==5)?reach.sign:-reach.sign
    const margin=number?9.8:6.4
    const face:Dye=high>.76?"cream":k%4===0?"shadow":k%3===0?"ash":"sand"
    const trim:Dye=k%4===1?"bronze":k%3===1?"teal":"ash"
    const off=margin+d*.5
    const level=Math.floor(at(s)[1])-2
    // 立面沿巷子弯折，楼板保持水平。把过长的檐口错开，避免在急弯内侧封住人行道。
    const wall=(u:number,v:number,y:number,c:Dye)=>{
      const p=at(s+u,(off+v)*left)
      g.set(p[0],level+y,p[2],c)
    }
    const front=bay/2, side=d/2
    for(let i=0;i<=bay*2;i++) {
      const u=i*.5-front
      const pier=Math.abs(u)>front-1.18
      const slit=Math.abs(u-(bay>9?Math.sign(u)*2.9:0))
      const foot=-Math.round(7+high*9-6*Math.abs(u/front))
      for(let y=foot;y<=h;y++) {
        let col:Dye=y<0?"ash":y===h || y===h-1 || y===1?"cream":pier?"sand":face
        const ring=y%9
        if(y>3 && y<h-1 && ring>2 && ring<=7 && slit<=1.14 && !pier) col=ring===6?"brass":k%4===0?"night":ring===7?"dusk":"honey"
        wall(u,side,y,col)
        if(y>=-3) {
          wall(u,-side,y,Math.abs(u)<1.24 && y<6 && y>1?"walnut":y%9===5?"brass":face)
          if(y===2 || y===h-1 || pier) wall(u,side+.8,y,y===2?"brass":y===h-1?trim:"cream")
          if(y>5 && y%9===2) wall(u,side+.54,y,"cream")
        }
      }
      for(let j=0;j<=2*d;j++) {
        const v=j*.5-side
        wall(u,v,h+1,trim)
        wall(u,v,-1,"ash")
        if(Math.abs(v)<side*.65 && !pier && high>.41) wall(u,v,h+2,k%3?"cream":"brass")
      }
      for(const t of [-1,1]) {
        if(i%6===0) wall(u,t*side,h+2,"cream")
        wall(u,t*side,h+1,"brass")
      }
    }
    for(const sign of [-1,1]) {
      for(let j=0;j<=d*2;j++) {
        const v=j*.5-side
        for(let y=-5;y<=h;y++) {
          const pane=y>1 && Math.abs(v)<1.38 && y%10>2 && y%10<8
          wall(front*sign,v,y,pane?k%3?"dusk":"indigo":y%9===2?"cream":face)
        }
      }
    }
    if(high>.49) {
      const x=front*.42
      const m=h+6+Math.floor(10*grain(seed,4,12))
      for(let y=h+2;y<=m;y++) {
        for(let u=-1;u<=1;u++) for(let v=-1;v<=1;v++)
          wall(x+u,v,y,y===m || y===m-2?"brass":y===m-1?"honey":face)
      }
      for(let y=m+1;y<m+7;y++) wall(x,0,y,"brass")
      wall(x,0,m+7,"beam")
      if(k%4===1) for(let i=0;i<9;i++) {
        wall(x-i,.6*Math.sin(i),m+4+i*.24,"wine")
        wall(x-i,.6*Math.sin(i),m+5+i*.24,"scarlet")
      }
    }
    if(k%4===0 || high>.72) {
      for(let i=0;i<8;i++) {
        const u=-front+1, v=side+i
        wall(u,v,3,"bronze")
        wall(u,v,2-i,"brass")
      }
      wall(-front+1,side+7,-4,"honey")
      wall(-front+1,side+7,-5,"gold")
    }
    for(let p=0;p<4;p++) {
      const t=s+(p-1.5)*3
      const a=at(t,left*margin,-4)
      const b=at(t,left*(margin+d*.83))
      g.thread("sand",[b[0],level-2,b[2]],a,at(t,left*(margin+.2),-16))
    }
    s+=bay+(k%6===0?19:k%4===1?10:2)
    k++
  }
  return g.finish("wind-"+number,name+" · 唤醒窗户")
}
