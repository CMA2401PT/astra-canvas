import type { Palette, Point } from "astra-canvas"
import { clamp, grain, mix, swatch, tau } from "../craft.ts"
import { Shell, mist } from "../field.ts"

// 明暗分成三段。浓云偏靛紫，云腰透出玫瑰色，日光穿过薄雾时才接近白色。
const dyes = [
  "#323d71","#3c4d82","#495b94","#5564a0","#636eaa","#747eb4",
  "#898dc0","#9c9acc","#b5acd0","#cdbbd4","#e4c3cc","#f1cdc8",
  "#ffd6bc","#ffdda9","#ffe5b0","#ffebc5","#fff2d3","#fff8e6","#fffdf7",
]
const keys = dyes.map((_,i)=>"ice"+i)
export const cloudPalette: Palette = Object.fromEntries(dyes.map((color,i)=>[
  keys[i],swatch("云水 "+i,color,.044,"grain",.18+Math.max(0,i-8)*.025)
]))

// 两片海的日轮、天梯与云层标高各不相同。高度相对云腰计算，保证两边的云底都有冷光。
type Sky = {
  sun: Point
  openings: (x: number, y: number, z: number) => number
  altitude: number
  heightRange: number
}

type Thermal = [number, number, number, number, number, number]
export type Bank = { id: string, name: string, heads: Thermal[], shear: number, scale: number }

// 在一个气团的上沿继续长出更小的上升气流。边上卷入的空气比较冷，因而比中心更早摊开。
function convection(seeds: Thermal[], seed: number): Thermal[] {
  const jets: Thermal[] = []
  for (const [i,head] of seeds.entries()) {
    const [x,y,z,w,h,d] = head
    jets.push(head)
    const n = Math.round(6+w/h*1.8)
    for (let k=0; k<n; k++) {
      const a = (k*.381966+grain(i,1,seed))*tau
      const b = grain(i,k+4,seed)*1.35-.32
      const s = (.23+grain(i,k+17,seed)*.31)*(1-.27*Math.abs(b))
      const cap = Math.min(w*.74,h*1.4)
      const wx = x + .83*w*Math.cos(a)*Math.cos(b)
      const wy = y + .85*h*Math.sin(b)
      const wz = z + .85*d*Math.sin(a)*Math.cos(b)
      jets.push([wx,wy,wz,s*(w+cap)*.5,s*cap,s*(d+cap)*.5])
    }
  }
  return jets
}

// 以三格间距保存连续的云水分布。先融合所有上升气流，再统一卷曲边缘，交界处不会出现球壳。
function vaporField(heads: Thermal[], w: number, h: number, d: number, origin: Point) {
  const stride = Math.ceil(w/3)+3, slab = stride*(Math.ceil(d/3)+3)
  const data = new Float32Array((Math.ceil(h/3)+3)*slab).fill(-60)
  for (const [x,y,z,rx,ry,rz] of heads) {
    const [cx,cy,cz] = [x-origin[0],y-origin[1],z-origin[2]]
    const r = Math.min(rx,ry,rz)
    const blur = Math.min(12,r*.51)
    const shell = Math.min(2.1,1+30/r)
    for (let j=Math.max(0,Math.floor((cy-shell*ry)/3)); j<=Math.min((h+6)/3,(cy+shell*ry)/3); j++) {
      const a = ((3*j-cy)/ry)**2
      for (let k=Math.max(0,Math.floor((cz-shell*rz)/3)); k<=Math.min((d+6)/3,(cz+shell*rz)/3); k++) {
        const b = a + ((3*k-cz)/rz)**2
        if (b>shell*shell) continue
        const i0 = Math.max(0,Math.floor((cx-shell*rx)/3))
        const i1 = Math.min((w+6)/3,(cx+shell*rx)/3)
        for (let i=i0, p=j*slab+k*stride+i0; i<=i1; i++,p++) {
          const density = (1-Math.sqrt(b+((3*i-cx)/rx)**2))*r
          const a = Math.max(0,blur-Math.abs(data[p]-density))
          data[p] = Math.max(data[p],density)+a*a/(4*blur)
        }
      }
    }
  }
  function sample(x: number, y: number, z: number): number {
    if (x<0 || y<0 || z<0 || x>=w || y>=h || z>=d) return -60
    x /= 3
    y /= 3
    z /= 3
    const i = x|0, j = y|0, k = z|0
    const p = i + j*slab + k*stride, q = p+slab
    const u = x-i, v = y-j, t = z-k
    return mix(
      mix(mix(data[p],data[p+1],u),mix(data[p+stride],data[p+stride+1],u),t),
      mix(mix(data[q],data[q+1],u),mix(data[q+stride],data[q+stride+1],u),t),v,
    )
  }
  return sample
}

// 用到最近涡心的距离塑造云边。将周期场单独采好，避免每个方块反复查询相邻的 27 个格点。
function curlField(): (x: number, y: number, z: number) => number {
  const buf = new Float32Array(64**3).fill(5)
  for (let i=0; i<512; i++) {
    const x=(i&7)*8+7*grain(i,61,7), y=((i>>3)&7)*8+7*grain(i,51,5), z=(i>>6)*8+7*grain(i,31,3)
    const size=.8+.35*grain(i,47,2)
    for (let j=Math.floor(y)-10; j<=y+10; j++) for (let k=Math.floor(z)-10; k<=z+10; k++) {
      const a=(j-y)**2+(k-z)**2
      for (let l=Math.floor(x)-10; l<=x+10; l++) {
        const n=((j&63)<<12)+((k&63)<<6)+(l&63)
        buf[n]=Math.min(buf[n],Math.sqrt(a+(l-x)**2)*size*.25-.96)
      }
    }
  }
  return (x,y,z) => {
    const i=Math.floor(x), j=Math.floor(y), k=Math.floor(z)
    const a=i&63, b=(i+1)&63
    const p=((j&63)<<12)+((k&63)<<6), q=(((j+1)&63)<<12)+((k&63)<<6)
    const r=((j&63)<<12)+(((k+1)&63)<<6), s=(((j+1)&63)<<12)+(((k+1)&63)<<6)
    const t=x-i
    return mix(mix(mix(buf[p+a],buf[p+b],t),mix(buf[r+a],buf[r+b],t),z-k),
      mix(mix(buf[q+a],buf[q+b],t),mix(buf[s+a],buf[s+b],t),z-k),y-j)
  }
}
const curl = curlField()

// 将同一片云里的气流融合、挖出通道，再为露在外面的方块着色。
export function formBank(bank: Bank, { sun, openings, altitude, heightRange }: Sky) {
  const {id, name, heads, scale: m, shear} = bank
  const buds = convection(heads,id.charCodeAt(1)*37+id.length)
  const lo = (axis: number) => Math.floor(Math.min(...buds.map(t=>t[axis]-t[axis+3])))
  const hi = (axis: number) => Math.ceil(Math.max(...buds.map(t=>t[axis]+t[axis+3])))
  const pad = Math.ceil(32*m+4)
  const left = lo(0)-pad*2, bottom = lo(1)-pad, back = lo(2)-pad
  const w=hi(0)+2*pad-left, h=hi(1)+pad-bottom, d=hi(2)+pad-back
  const shape = new Shell([left,bottom,back],[w,h,d])
  const core = vaporField(buds,w,h,d,shape.origin)
  const slab = w*d, field = new Int8Array(h*slab).fill(-120)
  const yMid = h*.46
  for (let j=1; j<h-1; j++) {
    const y=j+bottom
    for (let k=1; k<d-1; k++) {
      const z=k+back
      for (let i=1, p=j*slab+k*w+1; i<w-1; i++,p++) {
        const x=i+left, u=i-(j-yMid)*shear
        const a=core(u,j,k)
        if (a < -27*m) continue
        const dx=mist(x/56,y/29,z/47)*13*m, dz=mist(z/31,x/48,y/38)*10*m
        const dy=mist(y/30,z/46,x/57)*10*m
        const base=core(u+dx,j+dy,k+dz)
        let e=base
        if (base<18*m && base>-20*m) {
          const X=x+dx*.52, Y=y+dy*.41, Z=z+dz*.46
          e -= m*(12*curl(X*.243,Y*.285,Z*.24)+5.8*curl((Y+Z)*.56,(Z-Y)*.48,X*.54)
            +2.65*curl(Z*1.26,X*1.56,Y*1.87)-1.15*mist(x*.44,y*.54,z*.39))
        }
        if (e>0) e=Math.min(e,openings(x,y,z))
        field[p]=clamp(Math.floor(e*6),-120,120)
      }
    }
  }

  // 沿一条朝日光的斜线积分周围云水，近景保留翻卷的明暗，薄边染成浅金，厚处留下蓝紫底光。
  const [X,Y,Z] = sun
  const read = (i: number,j: number,k: number): number =>
    i<0 || j<0 || k<0 || i>=w || j>=h || k>=d ? -120 : field[(j|0)*slab+(k|0)*w+(i|0)]
  for (let j=1; j<h-1; j++) {
    for (let k=1; k<d-1; k++) {
      for (let i=1,p=j*slab+k*w+1; i<w-1; i++,p++) {
        if (field[p]<0 || (field[p-1]>=0 && field[p+1]>=0 && field[p-w]>=0 &&
          field[p+w]>=0 && field[p-slab]>=0 && field[p+slab]>=0)) continue
        const x=i+left, y=j+bottom, z=k+back
        const sx=X-x, sy=Y-y, sz=Z-z
        const dist=Math.sqrt(sx*sx+sy*sy+sz*sz)
        const ax=sx/dist, ay=sy/dist, az=sz/dist
        const nx=read(i-4,j,k)-read(i+4,j,k), ny=read(i,j-4,k)-read(i,j+4,k), nz=read(i,j,k-4)-read(i,j,k+4)
        const norm=Math.sqrt(nx*nx+ny*ny+nz*nz)+.1
        const direct=clamp(.47+.58*(nx*ax+ny*ay+nz*az)/norm)
        let sunken=0, depth=0
        for (let t=4;t<145;t*=1.67) {
          const r=read(i+.5+t*ax,j+.5+t*ay,k+.5+t*az)
          depth+=clamp(.51+r/52)*t*.54
          sunken+=clamp(.5+read(i,j+t,k)/65)
        }
        const sky=1-sunken/8
        const thin=Math.exp(-depth*.055)
        const light=clamp(.04 + (.24+.12*ny/norm)*sky + .21*clamp(.6+(y-altitude)/heightRange)
          + thin*(.18+.27*direct) + .11*direct + .032*mist(x/13,y/9,z/12))
        const tint=(light*(keys.length-1)+.12+grain(x+4*z,y,240)*.74)|0
        shape.positions.push(p)
        shape.ids.push(Math.min(keys.length-1,tint))
      }
    }
  }
  return shape.finish(id,name,keys)
}
