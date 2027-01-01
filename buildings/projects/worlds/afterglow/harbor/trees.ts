import type { Point } from "astra-canvas"
import { grain, tau } from "@/shared/lib/joinery.ts"
import { mist } from "@/shared/lib/sparse-grid.ts"
import { Mason, type Dye } from "./stone.ts"

// 海风把枝条吹到同一侧，枝尖的几片叶留出缝隙，阳光才会透到路面。
export function cypress(g:Mason,x:number,y:number,z:number,height:number):void {
  for(let h=0;h<=height;h++) {
    const t=h/height
    const radius=height*.139*Math.sin((.035+.965*t)*Math.PI)**.6*(1-t*.43)
    const k=Math.ceil(radius)+1
    for(let u=-k;u<=k;u++) for(let v=-k;v<=k;v++) {
      const r=Math.hypot(u,v)
      const n=grain(x+u+h,z+v,h+81)
      if(r<.7 && t<.74) {
        g.set(x+u,y+h,z+v,"oak")
        continue
      }
      if(t<.16 || r>radius+.97*(n-.38)) continue
      const f=n*.43+.26*t+.27*mist((h+x+u)/5,(v+z)/3,h/4)+u*.075
      g.set(x+u+t*t*1.6,y+h,z+v,f<.24?"pine":f<.514?"leaf":f<.82?"moss":"fern")
    }
  }
}

// 枝干在分叉时逐段变细。每一朵花团有朝光的白边、粉色的中层和透绿的下摆。
function limb(g:Mason,base:Point,end:Point,r0:number,r1:number):void {
  const n=Math.ceil(Math.hypot(...base.map((v,i)=>end[i]-v))*1.4)
  for(let k=0;k<=n;k++){
    const t=k/n,r=r0+(r1-r0)*t,m=Math.ceil(r)
    const [x,y,z]=base.map((v,i)=>v+(end[i]-v)*t)
    for(let u=-m;u<=m;u++) for(let w=-m;w<=m;w++) for(let v=-m;v<=m;v++) {
      if(u*u+w*w+v*v>r*r) continue
      g.set(x+u,y+w,z+v,u+v*.3>r*.27?"oak":"walnut")
    }
  }
}

function crown(g:Mason,[x,y,z]:Point,r:number,rose:boolean):void {
  const m=Math.ceil(r*1.4)
  for(let v=-m;v<=m;v++) for(let u=-m;u<=m;u++) for(let w=-m;w<=m;w++) {
    const d=Math.hypot(u*.89,v,w*1.52)
    const X=Math.round(x+u),Y=Math.round(y+w),Z=Math.round(z+v)
    const grit=grain(X+Y*5,Z,585)
    const billow=mist(X*.35,Y*.5,Z*.31)
    if(d>r*(.91+.29*billow+.22*(grit-.53))) continue
    const value=(w+.21*u)/r+.29*grit+.46*mist(X/4,Y/3,Z/4)
    const dye=rose?
      value<-.48?"leaf":value<-.08?"bloom":value<.33?"petal":value<.7?"powder":"ivory":
      value<-.18?"pine":value<.09?"leaf":value<.33?"moss":value<.74?"fern":"jadeLight"
    g.set(X,Y,Z,dye)
    if(rose && w<0 && grit>.92 && d>.8*r) {
      const n=2+Math.floor((grit-.92)*r*8)
      for(let h=1;h<=n;h++) {
        if(grain(X+Y,Z,h)>.92) break
        g.set(X,Y-h,Z,h===n?"powder":h>2?"petal":"bloom")
      }
    }
  }
}

export function tree(g:Mason,x:number,y:number,z:number,height:number,rose=false):void {
  const joint:Point=[x-.06*height,y+.34*height,z-.05*height]
  limb(g,[x,y,z],joint,height*.088,height*.064)
  for(let i=0;i<8;i++) {
    const a=2.4*i, t=i/8
    const reach=height*(1.12-t)*.38
    const u=Math.cos(a)*reach,v=Math.sin(a)*reach
    const mid:Point=[joint[0]+u*.47,y+height*(.4+t*.28),z+v*.48]
    const end:Point=[x+u+.14*t*height,y+height*(.49+.49*t),z+v]
    limb(g,joint,mid,height*.054,.94)
    limb(g,mid,end,.94,.38)
    for(const s of [-1,0,1]) {
      const tip:Point=[end[0]+height*.084-s*v*.44,end[1]-.052*height*s*s,end[2]+s*u*.44]
      limb(g,end,tip,.65,.24)
      crown(g,tip,height*(.138+.041*grain(x+i,z,s+7)),rose)
    }
  }
  for(let i=0;i<6;i++) {
    const a=i*tau/6
    limb(g,[x,y+height*.08,z],[x+height*.13*Math.cos(a),y,z+height*.13*Math.sin(a)],height*.063,.6)
  }
}

// 一片花坡用同一组花色。色差沿着水流分区，每片里高低不同。
export function flowers(g:Mason,x:number,y:number,z:number,bed:number,low=false):void {
  const n=grain(x,z,860)
  if(n<.16) return
  g.set(x,y,z,n<.42?"leaf":n<.64?"fern":bed<.42?"jadeLight":"moss")
  if(n<.48) return
  const t=bed+.17*(grain(x,z,70)-.5)
  const hue:Dye=t<.22?"saffron":t<.31?"ivory":t<.42?"petal":t<.51?"bloom":
    t<.59?"lilac":t<.69?"bluebell":t<.85?"powder":"white"
  const height=low?1:1+Math.floor((n-.48)*(bed>.5?7:4))
  for(let i=1;i<=height;i++){
    const color=i===height?hue:i===height-1 && height>=3?bed>.52?"lilac":"bloom":"fern"
    g.set(x,y+i,z,color)
  }
}
