import { type Palette } from "astra-canvas"
import { mist, Shell } from "@/shared/lib/sparse-grid.ts"
import { swatch, grain, clamp } from "@/shared/lib/joinery.ts"

// 山脉在港口以北围成三道山坳，从每一条街出去都有不同的远山。
// 每座峰依次给出东西位置、南北位置、标高与两边的延伸长度。
const range = [
  [-641,-345,141,113,85],[-552,-401,161,188,116],[-439,-374,252,185,127],
  [-383,-353,192,135,114],[-302,-438,98,137,78],[-265,-369,55,104,93],
  [-185,-389,108,156,133],[-96,-404,190,149,128],[-33,-405,154,191,117],
  [90,-398,69,120,104],[109,-438,85,130,84],[200,-409,72,140,103],
  [277,-381,182,155,112],[349,-412,217,212,126],[445,-431,202,152,87],
  [541,-389,150,137,113],[594,-365,170,122,104],[647,-347,157,79,97],
  [-466,-301,102,134,74],[-158,-314,77,100,90],[-51,-313,93,101,107],
  [165,-311,65,87,88],[341,-294,83,120,48],[588,-309,97,117,75],
]

const dyes = [
  "#1a3d50","#204b55","#2b615b","#4b7965","#729086","#435378","#50668d","#687b9a",
  "#8495ab","#abb2bd","#c6cbd0","#8ca5c2","#a2bdd7","#c3d5ea","#e2e6ef","#fff6ea","#ffddb2",
]
const keys = dyes.map((_,i)=>"rock"+i)
export const palette: Palette = Object.fromEntries(dyes.map((c,i)=>[keys[i],swatch(i<5?"常绿林":i<11?"片麻岩":"初雪",c,i<5?.37:.18)]))

const width=1432, depth=340
const floor = new Int16Array(width*depth)
const path = new Float32Array(floor.length)
const area = new Float32Array(floor.length)
const offset = (i: number, k: number) => k*width+i

// 先将地势分水，再顺着坡面切出冰蚀谷。窄谷里的雪舌能一直伸到石壁的下半截。
function relief() {
  const order: number[][]=Array.from({length:425},()=>[])
  for (let k=1;k<depth-1;k++) for(let i=1;i<width-1;i++) {
    const x=i-width/2, z=k-543, p=offset(i,k)
    const u=x+17*mist(x/49,z/67,4)+5*mist(x/16,z/33,6)
    const v=z+12*mist(z/37,x/42,7)+4*mist(z/21,x/21,12)
    let h=0
    for (const [a,b,alt,r,s] of range) {
      const dx=(u-a)/r, dz=(v-b)/s
      const distance=Math.sqrt(dx*dx+dz*dz)
      if (distance>1.38) continue
      const pyramid=.78*distance+.22*Math.max(Math.abs(dx),Math.abs(dz))
      const height=alt*(1.05-1.04*pyramid)
      h = Math.max(h,height)+Math.max(0,38-Math.abs(h-height))**2/152
    }
    const spine=.56-Math.abs(mist(x/51,z/60,41))
    const ridge=.53-Math.abs(mist((x-z*.5)/26,z/39,48))
    const flutes=.56-Math.abs(mist((x-z*.39)/10,z/25,28))
    const noise=mist(x/4,z/7,24)*4+mist(x/1.7,z/2.1,19)*1.5
    h += (spine*56+ridge*27+flutes*14+noise)*clamp(h/84)
    const fade=clamp(Math.min(k,depth-k,i,width-i)/38)
    h *= fade*fade*(3-2*fade)
    if (h<1) continue
    path[p]=flutes+.49*ridge
    floor[p]=Math.floor(h)
    area[p]=1
    order[floor[p]].push(p)
  }
  const sides=[1,-1,width,-width,width-1,width+1,-width-1,-width+1]
  for (let h=order.length-1;h>0;h--) for (const p of order[h]) {
    let best=0, next=p
    for (let side=0;side<sides.length;side++) {
      const s=sides[side]
      const drop=(h-floor[p+s])*(side<4?1:Math.SQRT1_2)
      if (drop>best) {best=drop;next=p+s}
    }
    if (p!==next) area[next]+=area[p]
    const erosion = Math.min(12,Math.log(area[p])*1.87)
    floor[p]=Math.max(1,Math.round(h-erosion*clamp(h/8)))
  }
}

function summit() {
  relief()
  // 先对陡坡崩落的碎石做一次局部平均，削掉细如针尖的孤峰，山脊保持锐利。
  const smooth = new Int16Array(floor.length)
  for (const step of [1,width]) {
    for (let p=step*2;p<floor.length-step*2;p++) {
      smooth[p]=Math.round((floor[p-2*step]+4*floor[p-step]+6*floor[p]+4*floor[p+step]+floor[p+2*step])/16)
    }
    floor.set(smooth)
  }
  const grid=new Shell([-width/2,0,-543],[width,425,depth])
  const rows: number[][]=Array.from({length:425},()=>[])
  for (let k=1;k<depth-1;k++) for (let i=1;i<width-1;i++) {
    const p=offset(i,k), h=floor[p]
    if (!h) continue
    const ground=Math.min(h-1,floor[p+1],floor[p-1],floor[p+width],floor[p-width])
    const a=p+5, b=p-5, c=p+width*5, d=p-width*5
    const dx=(floor[a]-floor[b])*.1, dz=(floor[c]-floor[d])*.1
    const light=(.45-.72*dx+.52*dz)/Math.sqrt(1+dx*dx+dz*dz)
    const slope=Math.hypot(dx,dz)
    const q=mist(i*.051,k*.054,23)
    const snowLine=109+q*24+16*mist(i*.019,k*.022,3)+24*path[p]-6*Math.log(area[p])
    for (let j=ground;j<h;j++) {
      const r=grain(i,j,k)*.84
      const layers=mist(i/24,(j-k*.7)/6,37)*1.36
      const snow=j-snowLine+layers*10-6*(h-j)
      let m: number
      if (snow>0 && (slope<1.14+snow*.028 || path[p]<-.07 || j>207+34*q+path[p]*57)) {
        m=clamp(Math.floor(13.1+light*2.5+snow*.008+r),11,16)
      } else if (j<51+21*q && slope<1.4 && j>=h-5) {
        m=clamp(Math.floor(1.1+light*1.65+q+r*1.6),0,4)
      } else {
        m=clamp(Math.floor(6.4+2.2*light+layers+j/200+r),5,10)
      }
      rows[j].push(p*32+m)
    }
  }
  for (const [y,row] of rows.entries()) for (const code of row) {
    grid.positions.push((code>>5)+y*width*depth)
    grid.ids.push(code&31)
  }
  return grid.finish("divide","晨光下的分水岭",keys)
}
export const alps=summit()

// 山地与海面共用同一张高程表。只在外露的海岸线和真实的港湾里铺水，避免在山底浪费格子。
export function land(x:number,z:number):boolean {
  const i=Math.floor(x)+width/2,k=Math.floor(z)+543
  return i>=0 && k>=0 && i<width && k<depth && floor[offset(i,k)]>0
}
