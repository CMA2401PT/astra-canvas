import type { Point } from "astra-canvas"
import { clamp, grain, tau } from "@/shared/lib/joinery.ts"
import { mist } from "@/shared/lib/sparse-grid.ts"
import { arch, Mason, type Dye } from "./stone.ts"

// 钟的两根指针将要在午夜重合。表面留一圈空隙，能看见后面的擒纵轮。
function clock(g:Mason,x:number,y:number,z:number,r:number) {
  for(let u=-r-1;u<=r+1;u++) for(let v=-r-1;v<=r+1;v++) {
    const d=Math.hypot(u,v)
    if(d>r+1.22) continue
    const a=Math.atan2(u,v)
    let color:Dye="dusk"
    if(d>r) color="walnut"
    else if(d>r-1.47) color="brass"
    else if(d<r-4) color="cream"
    if(d>r-4 && d<r-1.43 && Math.cos(12*a)>.77) color="night"
    g.set(x+u,y+v,z,color)
    if(d>r-1.31) g.set(x+u,y+v,z+1,d<r?"gold":"bronze")
  }
  g.thread("indigo",[x-1,y+r*.6,z+1],[x,y,z+1],[x-1,y-2,z+1])
  g.thread("night",[x+1,y+r*.77,z+2],[x,y,z+2],[x,y-4,z+2])
  g.set(x,y,z+3,"gold")
}

function foundry(g:Mason) {
  const x=160, z=20
  for(let u=-25;u<=25;u++) {
    const peak=97-Math.abs(u)*.78
    const eave=Math.floor(peak)
    const X=x+u
    for(const near of [false,true]) {
      const Z=near?z:-21
      for(let y=7;y<=eave;y++) {
        let color:Dye=grain(X,y,48)>.68?"terra":"blush"
        if(y<11 || y===21 || y===22 || y===67) color="sand"
        const radius=Math.hypot(u,Math.max(0,y-48))
        const eye=y>24 && radius<16
        if(eye) {
          const fan=y<47?u%6===0:Math.cos(10*Math.atan2(u,y-47))>.86
          const rib=fan || (y%12===0 && y<50)
          color=rib?"walnut":Math.abs(u)<5 || y>=49?"honey":"dusk"
        } else if(y>22 && radius<17.81) color="brass"
        if(Math.abs(u)<4 && (y<15 || Math.abs(y-79)<4)) continue
        g.set(X,y,Z,color)
        if(y>=23 && radius>=16 && radius<18.71) g.set(X,y,Z+1,radius<17?"cream":"sand")
        if(y<21 && Math.abs(u)>=6 && Math.abs(u)<18) g.set(X,y,Z,(u+20)%4===0 || y===17?"oak":"indigo")
        if(y>66 && Math.abs(u)%4===0) g.set(X,y,Z+1,"copper")
      }
    }
    for(let v=-24;v<=24;v++) {
      const roof:Dye=u%5===0?"brass":v%7===2?"rose":grain(X,v,689)<.57?"terra":"copper"
      g.set(X,eave,v,Math.abs(v)===24?"brass":roof)
      if(Math.abs(v)>=22 || Math.abs(u)%6===1) g.set(X,eave-1,v,"walnut")
      if(Math.abs(u)<=21 && v>-22 && v<20 && (Math.abs(u)>15 || v< -12)) g.set(X,78,v,"oak")
    }
  }
  for(const side of [-1,1]) {
    for(let v=-21;v<=20;v++) {
      for(let y=7;y<=77;y++) {
        const q=(v+24)%10,k=y%18
        let dye:Dye=q<2?"cream":k<2?"bronze":"terra"
        if(q>=3 && q<9 && k>4 && k<16) dye=k===12 || q===5?"walnut":q<7?"dusk":"honey"
        g.set(x+24*side,y,v,dye)
      }
      g.set(x+25*side,71,v,"brass")
    }
    for(const s of [-20,20]) {
      const u=x+side*21
      g.box("blush",u-2,7,s-2,u+2,79,s+2)
      g.box("brass",u-3,72,s-3,u+3,73,s+3)
      g.box("sand",u-3,69,s-3,u+3,71,s+3)
      g.box("copper",u-2,80,s-2,u+2,81,s+2)
      g.box("brass",u,81,s,u,89,s)
      g.set(u,90,s,"beam")
      g.box("cream",u-1,7,s+3,u+1,68,s+3)
    }
  }
  // 车间里的一对齿轮和摆锤。临街的大窗是背光，走近才看得到它们的轮廓。
  for(const [cx,cy,r] of [[149,34,10],[167,47,12],[155,57,5]]) {
    for(let i=0;i<144;i++) {
      const t=tau*i/144
      const spoke=i%18===0
      const rim=r+Math.round(.83*Math.sin(18*t))
      for(let j=spoke?0:r-2; j<=rim; j++){
        g.set(cx+j*Math.sin(t),cy+j*Math.cos(t),5,j===r?"brass":"bronze")
        g.set(cx+j*Math.sin(t),cy+j*Math.cos(t),4,"oak")
      }
    }
    g.box("brass",cx-1,cy-1,-7,cx+1,cy+1,12)
  }
  g.box("walnut",x-1,20,-5,x+1,89,-4)
  for(let u=-5;u<=5;u++) for(let v=-5;v<=5;v++){
    if(u*u+v*v<=25) g.set(x+u,21+v,-3,u*u+v*v<12?"honey":"brass")
  }
  clock(g,160,77,24,11)
  // 后墙的一对折返楼梯。在顶层穿出夹层，沿栏杆能一直走到第二座书廊。
  g.box(null,144,78,-17,167,78,-8)
  for(let i=0;i<=12;i++) {
    const rear=i%2===0
    const lo=rear?141:168, platform=7+i*6
    g.box("oak",lo,platform-1,-17,lo+2,platform-1,-8)
    g.set(lo+1,platform-1,-12,"brass")
    g.set(lo+1,platform-1,-9,"honey")
    if(i===12) break
    const z=rear?-17:-12
    for(let k=0;k<24;k++) {
      const X=rear?144+k:167-k, y=platform+.5*Math.ceil(k/2)
      const h=Math.ceil(y)-1
      g.box("oak",X,h-1,z,X,h-1,z+3)
      g.box(y%1?"woodHalf":"pear",X,h,z,X,h,z+3)
      if(rear) continue
      if(k%2===1) g.box("bronze",X,h,-8,X,h+2,-8)
      g.set(X,h+2,-8,"brass")
    }
  }
}

// 烟的浮升、横风、膨胀分别受三组连续噪声影响。只留下外露表皮，烟尾碎成短小的丝。
function flue(g:Mason,x:number,z:number,base:number,top:number,r:number) {
  for(let y=base;y<=top;y++) {
    const t=(y-base)/(top-base)
    const collar=y>top-4 || (y-base)%21<2
    const radius=r-t*2.4+(collar?1:0)
    for(let u=-r-1;u<=r+1;u++) for(let v=-r-1;v<=r+1;v++) {
      const d=Math.hypot(u,v)
      if(d>radius+.5 || d<radius-1.07 && !collar) continue
      let material:Dye=v>0?u>0?"terra":"rose":"bronze"
      if(collar) material=y===top-3?"brass":"walnut"
      if(y===top) material=d>radius-.31?"copper":"night"
      g.set(x+u,y,z+v,material)
    }
    g.set(x-r+t*2.4,y,z,"oak")
    if(y%3===0) g.set(x-r+t*2.4,y,z+1,"brass")
  }
  const air=new Map<number,Point>()
  const key=(x:number,y:number,z:number)=>x+800*y+300000*z
  for(let n=0;n<=56;n++){
    const t=n/56
    const cx=x+59*t*t+4*Math.sin(2.5*tau*t)
    const cy=top+4+34*t+Math.sin(6*tau*t)*.85
    const cz=z-17*t+Math.cos(2*tau*t)*2
    const width=3.3+4.4*Math.sin(Math.PI*t)
    const reach=Math.round(width+1)
    for(let u=-reach;u<=reach;u++)for(let v=-reach;v<=reach;v++)for(let w=-reach;w<=reach;w++) {
      const X=Math.round(cx+u),Y=Math.round(cy+w),Z=Math.round(cz+v)
      if(Y<=top) continue
      const weight=1-Math.sqrt(u*u+v*v+w*w)/width+.3*mist(X*.13,Y*.27,Z*.16)
      if(weight<t*.34+.17*grain(X+Z,Y,763)) continue
      air.set(key(X,Y,Z),[X,Y,Z])
    }
  }
  for(const [i,[X,Y,Z]] of air) {
    if([1,-1,800,-800,300000,-300000].some(d=>!air.has(i+d))) {
      const hue=mist(X/8,Y/4,Z/7)+.36*(Y-top-22)/24
      g.set(X,Y,Z,hue<-.09?"fog":hue>.45?"ivory":"vapor")
    }
  }
}

export function works() {
  const g=new Mason()
  foundry(g)
  flue(g,145,-39,27,162,7)
  flue(g,166,-46,27,144,6)
  flue(g,208,-39,27,98,5)
  // 东端穿入工房，西端在第二座书廊四层接住螺旋梯。
  for(const z of [-26,-18]) {
    arch(g,[40,7,z],[123,7,z],74,1,"sand",true)
    arch(g,[4,7,z],[40,7,z],74,1,"sand",true)
    arch(g,[123,7,z],[150,7,z],74,1,"sand",true)
  }
  for(let X=-5;X<=163;X++) {
    for(let z=-27;z<=-17;z++) {
      const rim=z===-27 || z===-17
      g.set(X,78,z,rim?"brass":z===-22?"cream":"sand")
      if(!rim || X<6 || X>150 || X===106 || z===-17 && X>=141 && X<=143) continue
      if(X%2===0) g.set(X,79,z,"walnut")
      g.set(X,80,z,"brass")
      if(X%23===14) g.lamp(X,79,z)
    }
  }
  g.box("cream",-6,78,-32,3,78,-24)
  g.box(null,156,79,-25,164,85,-14)
  g.box("cream",156,78,-27,164,78,-13)
  return g.finish("factory","午夜前的钟表厂")
}
