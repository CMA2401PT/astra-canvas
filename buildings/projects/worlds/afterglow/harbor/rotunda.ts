import type { Point } from "astra-canvas"
import { grain, tau } from "@/shared/lib/joinery.ts"
import { Mason, type Dye } from "./stone.ts"
import { type Volume } from "./folio.ts"

const bindings:Dye[]=["book","book","deep","copper","wine","indigo","rose","blush","bronze","teal","book"]

// 每半圈有一块水平的接驳平台。转完这一层时才加上那一层楼板，楼梯上方留足净高。
function staircase(g:Mason,b:Volume):void {
  const [x,z]=b.center
  const turns=b.storeys/2
  for(let u=-18;u<=18;u++) for(let v=-18;v<=18;v++) {
    const radius=Math.hypot(u,v)
    if(radius<11 || radius>18) continue
    let phase=Math.atan2(u,v)/tau
    if(phase<0) phase++
    for(let k=0;k+phase<=turns;k++) {
      const h=Math.round(72*(k+phase))*.5+7
      const top=Math.ceil(h)-1
      g.set(x+u,top,z+v,h%1?"half":radius>17 || radius<12?"brass":"cream")
      if (top>7) g.set(x+u,top-1,z+v,radius<12 || radius>17?"bronze":"sand")
      if(radius<12 && v!==0) {
        g.set(x+u,top+2,z+v,"brass")
        if(Math.floor(phase*48)%2) g.set(x+u,top+1,z+v,"oak")
      }
    }
  }
  for(let s=0;s<=b.storeys;s++) {
    const h=7+18*s, side=s%2?-1:1
    for(let v=19;v<=b.depthRadius;v++) for(let u=-4;u<=4;u++) {
      g.set(x+u,h-1,z+v*side,Math.abs(u)===4?"brass":Math.abs(u)===3?"walnut":"pear")
      if(Math.abs(u)===4 && s>0 && v<b.depthRadius-2) {
        g.set(x+u,h,z+v*side,"walnut")
        g.set(x+u,h+1,z+v*side,"brass")
      }
    }
    if(s<b.storeys) for(const sign of [-1,1]) g.lamp(x+sign*5,h,z+20*side)
  }
}

// 用椭圆的法向放置拱券。开间沿圆周分布，越靠近书口越宽，最底下两拱特意透海。
export function rotunda(b:Volume, id:number) {
  const g=new Mason()
  const [X,Z]=b.center, rx=b.radius, rz=b.depthRadius
  const roof=7+18*b.storeys
  const columns=14
  const point=(t:number,h:number,r=0):Point=>[X+Math.sin(t*tau)*(rx+r),h,Z+Math.cos(t*tau)*(rz+r)]
  const opening=(t:number,h:number)=> {
    const [x,y,z]=point(t,h)
    const v=(b.front[2]-z)/b.depth
    const u=(x-b.front[0]-v*b.skew)/b.width
    return Math.round(b.front[1]+v*b.rise+b.width*.211*Math.sin(2.73*Math.abs(u))-3)
  }
  const landing=[0,b.storeys-2,b.storeys-1,b.storeys]
  for(let f=b.storeys-4;f>0;f-=2) landing.push(f)
  for(let i=0;i<columns;i++) {
    const t=(i+.5)/columns
    const [x,,z]=point(t,7)
    const peak=opening(t,roof)
    const pillar=grain(id,i,57)
    const bearing:Dye=pillar<.26?"ash":pillar<.68?"sand":"cream"
    for(let h=7;h<=peak;h++) {
      const f=Math.floor((h-7)/18), k=(h-7)%18
      const wooden=h>roof-36
      const course=landing.includes(f)
      let col:Dye = wooden?"oak":bearing
      const wide=(k<=1 || k>=16) && course || h<10 || h===peak-2
      if(wide) col=wooden?"brass":"ash"
      if(k===2 || k===15) col=wooden?"copper":"sand"
      const radius=wide?2:wooden && k>4?1:1.59
      for(let a=-2;a<=2;a++) for(let c=-2;c<=2;c++) {
        if(a*a+c*c<=radius*radius) g.set(x+a,h,z+c,col)
      }
      if(!wide) g.set(...point(t,h,1.85),wooden?"copper":"white")
      if(k===4 && course) {
        const at=point(t,h,3)
        g.thread("brass",[x,h,z],at)
        g.set(at[0],h+1,at[2],"honey")
      }
    }
    for(let k=0; k<=roof-7; k+=36) {
      const h=k+7
      if(h+36>roof-2) continue
      for(const side of [-1,1]) {
        const q=t+side*.5/columns
        g.thread("bronze",point(t,h+16,-1),point(q,h+34,-1))
        g.thread("sand",point(t,h+18,0),point(q,h+33,0))
      }
    }
  }

  // 楼层在柱间留出缺口，海风一直通到内侧的螺旋梯。
  const laps=Math.round(tau*rx*1.9)
  for(let i=0;i<laps;i++) {
    const t=i/laps, bay=Math.floor(t*columns+.5)
    const u=(t*columns-bay)*2
    const rise=Math.sqrt(1-u*u)
    const peak=opening(t,roof)
    const section=grain(bay,id,94)
    for(const f of landing) {
      const y=f*18+7
      const high=f>=b.storeys-2
      if(f>0) {
        const rim=high ? 3 : 1
        for(let r=high?-5:-3;r<=rim;r+=.72) {
          g.set(...point(t,y-1,r),r<-4 || r>=rim-.64?"brass":high?"pear":"sand")
        }
        g.set(...point(t,y-2,rim-.2),high?"walnut":"ash")
        if(!high || f===b.storeys) {
          g.set(...point(t,y+1,rim),high?"copper":"cream")
          if(i%5===0) g.set(...point(t,y,rim),high?"oak":"ash")
        }
      }
      if(!f) continue
      const dark=high && f!==b.storeys-2
      const lintel=y-4
      const curb=lintel-Math.round((1-rise)*9)
      for(let h=curb;h<lintel+3;h++) {
        const key=Math.abs(u)<.11
        const material=key?"brass":dark?"oak":"sand"
        g.set(...point(t,h),material)
        g.set(...point(t,h,1),h===curb?dark?"copper":"white":material)
      }
      if(!dark || (bay%7===0 || bay%7===1 && f===b.storeys-1)) continue
      const offset=Math.floor((u+1)*7.4)
      for(let h=y-17;h<curb;h++) {
        const q=h-y+17
        const lamp=section>.46 && f===b.storeys
        const k=grain(91*bay+offset,Math.floor(q/5)+f,121)
        const cover=bindings[Math.floor(k*bindings.length)]
        let col:Dye=q%5===0?"walnut":q%5===1 && k>.7?"brass":cover
        if(lamp) col=q===0 || q===6 || offset%5===2?"walnut":q>8?"dusk":k>.66?"honey":"dusk"
        g.set(...point(t,h,-1.41),col)
      }
    }
    for(let h=roof+2;h<peak;h++) {
      const d=peak-h
      if(d<=4 || d<13 && rise<1-d/16 || h%19===4) {
        g.set(...point(t,h),d===4?"brass":"walnut")
        g.set(...point(t,h,1.11),d===1?"honey":d===3?"brass":"bronze")
      } else if(h<=roof+19 && bay%3!==0 && bay%7) {
        const index=Math.floor((u+1)*8)
        const k=grain(index,bay,365)
        g.set(...point(t,h,-1),h%5===0?"walnut":h%5===1 && k>.66?"brass":bindings[Math.floor(k*bindings.length)])
      }
    }
  }
  staircase(g,b)

  // 书井的吊灯是越来越疏的一串球。地面的小球在井口留下另一条上升轨迹。
  g.thread("brass",[X,24,Z],[X,roof+24,Z])
  for(let y=23;y<roof+17;y+=18) {
    for(let u=-4;u<=4;u++) for(let v=-4;v<=4;v++) for(let w=-4;w<=4;w++) {
      const d=Math.hypot(u,v,w)
      if(d>3.89 || d<2.5) continue
      g.set(X+u,y+w,Z+v,w===0?"bronze":w<-1?"honey":w===2?"gold":"dusk")
    }
    for(let k=0;k<=69;k++) {
      const t=k*tau/69
      g.set(X+8*Math.sin(t),y+Math.sin(t+y)*3,Z+8*Math.cos(t),k%9===0?"beam":"brass")
    }
  }
  return g.finish("gallery-"+id,b.title+" · 藏书廊")
}
