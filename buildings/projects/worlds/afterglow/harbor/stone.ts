import type { Point } from "astra-canvas"
import { grain, swatch } from "@/shared/lib/joinery.ts"
import { colors } from "../library/palette.ts"
import { Shell } from "@/shared/lib/sparse-grid.ts"

export const pigments = {
  ...colors,
  wash: swatch("落笔处", "#776059", .15, "grain"),
  saffron: swatch("旧纸", "#eac38e", .12, undefined, .26),
  ivory: swatch("新纸", "#fff1d1", .06, undefined, .42),
  parchment: swatch("翻起的纸", "#fff7e4", .05, undefined, .47),
  shadow: swatch("冷光", "#868798", .22, "brick"),
  book: swatch("书脊", "#9f603d", .43, "plank"),
  pine: swatch("松针", "#153c3d", .3, "leaf"),
  jadeLight: swatch("嫩梢", "#a0b84d", .25, "leaf"),
  lilac: swatch("羽扇豆", "#a378cd", .15, "leaf"),
  bluebell: swatch("风铃草", "#6576bf", .15, "leaf"),
  dusk: swatch("帷幕后的黄昏", "#f1994b", .13, "tile", .22),
  frost: swatch("海面反光", "#7fd2e4", .11, "glass", .18),
  vapor: swatch("炊烟", "#e3dde0", .08, "grain", .14),
  fog: swatch("蒸气", "#c1b7bb", .11, "grain", .14),
  half: {...swatch("浅石阶", "#fae8c6", .13),shape:"slab" as const},
  woodHalf: {...swatch("柚木阶", "#aa603a", .13),shape:"slab" as const},
}

export type Dye = keyof typeof pigments
const keys = Object.keys(pigments)
const number = Object.fromEntries(keys.map((k,i)=>[k,i]))

// 街面、檐口和书脊都只画外露的格子。每片街区独立落格，可以从窗口掏出透空的拱。
// 以 2048 格为跨度，三轴合成不超出安全整数的连续地址，按层排序后再裁到实际轮廓。
export class Mason {
  private blocks = new Map<number, number>()
  private low: number[] = [Infinity, Infinity, Infinity]
  private high: number[] = [-Infinity, -Infinity, -Infinity]

  set(x: number, y: number, z: number, dye: Dye | null): void {
    x=Math.round(x)
    y=Math.round(y)
    z=Math.round(z)
    const at=x+1024+2048*(z+1024+2048*y)
    if (!dye) {
      this.blocks.delete(at)
      return
    }
    this.low[0]=Math.min(x,this.low[0]); this.high[0]=Math.max(x,this.high[0])
    this.low[1]=Math.min(y,this.low[1]); this.high[1]=Math.max(y,this.high[1])
    this.low[2]=Math.min(z,this.low[2]); this.high[2]=Math.max(z,this.high[2])
    this.blocks.set(at,number[dye])
  }

  // 坐标取首尾方块。立面窗洞和楼板中庭以 null 掏空。
  box(dye: Dye|null, x0:number,y0:number,z0:number,x1:number,y1:number,z1:number): void {
    for(let z=z0; z<=z1; z++) for(let y=y0; y<=y1; y++) {
      for(let x=x0; x<=x1; x++) this.set(x,y,z,dye)
    }
  }

  // 沿一条空间折线镶金线或挂绳。
  thread(dye:Dye, ...points:Point[]): void {
    for(let k=1; k<points.length; k++) {
      const [x,y,z]=points[k-1]
      const [a,b,c]=points[k]
      const n=1+Math.ceil(Math.max(Math.abs(a-x),Math.abs(b-y),Math.abs(c-z))*1.9)
      for(let i=0; i<=n; i++) this.set(x+(a-x)*i/n,y+(b-y)*i/n,z+(c-z)*i/n,dye)
    }
  }

  lamp(x:number,y:number,z:number, suspended=false):void {
    this.box("night",x,y,z,x,y+5,z)
    const h=y+(suspended?1:4)
    this.box("brass",x-1,h-1,z-1,x+1,h-1,z+1)
    this.box("honey",x-1,h,z,x+1,h+1,z)
    this.box("honey",x,h,z-1,x,h+1,z+1)
    this.box("beam",x,h,z,x,h+1,z)
    this.box("deep",x-1,h+2,z-1,x+1,h+2,z+1)
    this.set(x,h+3,z,"gold")
  }

  finish(id:string,name:string) {
    const [x,y,z]=this.low
    const w=this.high[0]-x+1, h=this.high[1]-y+1, d=this.high[2]-z+1
    const shell=new Shell([x,y,z],[w,h,d])
    const at=Float64Array.from(this.blocks.keys()).sort()
    for(const p of at) {
      const a=Math.floor(p/2048)
      const b=Math.floor(a/2048)
      shell.positions.push(p-2048*a-1024-x+w*(a-2048*b-1024-z+d*(b-y)))
      shell.ids.push(this.blocks.get(p)!)
    }
    this.blocks.clear()
    return shell.finish(id,name,keys)
  }
}

// 柱廊嵌进街屋时也照常留门。半圆的拱肩是碎石，外一圈才有整块的白石券。
export function arch(
  wall:Mason, from:Point, to:Point, crest:number, width:number, dye:Dye="sand", gold=false
): void {
  const [x,y,z]=from, [a,,b]=to
  const span=Math.hypot(a-x,b-z), radius=span*.5
  for(let i=0; i<=Math.ceil(span*1.6); i++) {
    const t=i/Math.ceil(span*1.6)
    const u=(t-.5)*2
    const gap=radius*Math.sqrt(1-u*u)
    const lower=Math.floor(crest+(gap-radius)*.93)
    for(let k=-width; k<=width; k++) {
      const X=x+(a-x)*t+k*(b-z)/span, Z=z+(b-z)*t-k*(a-x)/span
      for(let h=Math.abs(u)>1-4.5/span?y:lower; h<=crest+4; h++) {
        const rim=Math.abs(k)===width
        const c=grain(Math.round(X+3*Z),h,172)
        const trim=h===lower || h===lower+1
        let col:Dye=trim?"cream":c>.79?"ash":dye
        if (rim && (h===crest+4 || h===lower+2 && gold)) col=gold?"brass":"cream"
        if (rim && h<lower && h>y+2) col=c>.22?"cream":"sand"
        if (rim && (h===y+1 || h===y+2)) col="ash"
        if (Math.abs(u)<.069 && h<=crest+2) col=gold?"gold":"white"
        wall.set(X,h,Z,col)
      }
    }
  }
}
