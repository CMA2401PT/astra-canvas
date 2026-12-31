import type { Camera, Group, Material, Palette, Part, Point, Transform } from "astra-canvas"

export const tau = 2 * Math.PI
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const seq = <T>(n: number, f: (t: number, i: number) => T) => Array.from({ length: n + 1 }, (_, i) => f(i / n, i))
export const offset = (p: Point, q: Point): Point => [p[0]+q[0],p[1]+q[1],p[2]+q[2]]
export const polar = (a: number, r: number, y: number, zScale = 1): Point => [r*Math.cos(a),y,zScale*r*Math.sin(a)]
export const lens = (id: string, name: string, eye: Point, target: Point, fov=44, ortho?: number): Camera =>
  ({ id,name,eye,target,fov,rect:[0,0,1,1],...(ortho ? {ortho} : {}) })
export function translated(cameras: Camera[], d: Point): Camera[] {
  return cameras.map(c => ({ ...c, eye: offset(c.eye,d), target: offset(c.target,d) }))
}
export const swatch = (name:string,color:string,texture=0.07,pattern?:Material["pattern"],glow=0):Material =>
  ({name,color,texture,pattern,glow})

export const pigment = {
  paper:swatch("书页 · 象牙","#ffefd2",.12), edge:swatch("切口 · 烫金","#ffcc7c",.12,"metal",.08),
  shadow:swatch("纸背 · 鸽蓝","#858ca4",.21), vellum:swatch("羊皮纸","#edc591",.2),
  chalk:swatch("瓷白石","#fff8e8",.14), stone:swatch("米灰石灰岩","#ddc6a6",.31,"brick"),
  ash:swatch("灰紫岩","#9e9291",.26,"brick"), shade:swatch("暮色阴面","#4d536a",.29,"brick"),
  iron:swatch("蓝铁梁","#29394f",.11,"metal"), ink:swatch("墨蓝","#142437",.15),
  heart:swatch("球 · 朱红","#f33623",.07,undefined,.25), lacquer:swatch("朱漆","#c22d21",.09),
  copper:swatch("熟铜","#b36337",.19,"metal"), bronze:swatch("老铜","#703823",.2,"metal"),
  gold:swatch("黄铜光边","#eda653",.16,"metal",.06), green:swatch("孔雀绿铜","#24777e",.22,"metal"),
  foam:swatch("海盐青","#76c3bb",.14), persimmon:swatch("陶红","#c9653f",.33,"brick"),
  wine:swatch("黯红","#822e30",.24,"brick"), umber:swatch("橡木","#81462d",.3,"plank"),
  keel:swatch("龙骨木","#482932",.21,"plank"), ashwood:swatch("桅木","#cf8749",.28,"plank"),
  amber:swatch("琥珀灯","#ffad41",.09,undefined,.84), flame:swatch("灯芯","#fff2ab",.03,undefined,1),
  azure:swatch("微蓝星砂","#87ddff",.03,undefined,.72),
  panes:{...swatch("深海窗","#246187",.11,"glass"),opacity:.79},
  smoke:swatch("蒸汽","#e5dece",.24), darkLeaf:swatch("背光绿","#2f5758",.32,"leaf"),
  fern:swatch("绿苔","#60835e",.44,"leaf"), bud:swatch("新芽","#adc656",.3,"leaf"),
  petal:swatch("海滨开花","#ff9e86",.13,"leaf")
}
export const paints = (...ids:(keyof typeof pigment)[]):Palette =>
  Object.fromEntries(ids.map(k=>[k,pigment[k]]))

/** A local assembly. Every label remains a stable part id inside its own group. */
export class Joinery {
  parts: Part[] = []
  private prefix = ""
  add<T extends Part>(part:T) { part.id=this.prefix+part.id; this.parts.push(part); return part }
  group(id:string, transform?:Transform, name?:string) {
    const nested = new Joinery()
    nested.prefix=this.prefix+id+"."
    this.add<Group>({id,transform,name,kind:"group",children:nested.parts})
    return nested
  }
  box(id:string, fill:string, center:Point, size:Point, transform?:Transform) {
    return this.add({id,kind:"box",fill,center,size,transform})
  }
  /** Both endpoints are cells, inclusive. */
  span(id:string,fill:string, x:number,y:number,z:number,x1=x,y1=y,z1=z) {
    return this.box(id,fill,[(x+x1+1)/2,(y+y1+1)/2,(z+z1+1)/2],
      [Math.abs(x-x1)+1,Math.abs(y-y1)+1,Math.abs(z-z1)+1])
  }
  oval(id:string,fill:string,center:Point,radii:Point) {
    return this.add({id,fill,kind:"ellipsoid",center,radii})
  }
  cylinder(id:string,fill:string,center:Point,radius:number,height:number,topRadius?:number,transform?:Transform) {
    return this.add({id,fill,kind:"cylinder",center,radius,height,topRadius,transform})
  }
  ring(id:string,fill:string,center:Point,radius:number,tube:number,transform?:Transform) {
    return this.add({id,fill,kind:"ring",center,radius,tube,transform})
  }
  line(id:string,fill:string,points:Point[],radius=0,smooth=false) {
    return this.add({id,fill,kind:"line",points,radius,smooth})
  }
  face(id:string,fill:string,points:Point[],thickness=0) {
    return this.add({id,fill,kind:"face",points,thickness})
  }
  strip(id:string,fill:string,a:Point[],b:Point[],thickness=0) {
    const triangles: [number,number,number][] = []
    const points=a.flatMap((v,i)=>[v,b[i]])
    for (let i=0; i<points.length-2; i+=2) triangles.push([i,i+1,i+2],[i+2,i+1,i+3])
    this.add({id,fill,kind:"face",points,triangles,thickness})
  }
}

export function beacon(p:Joinery,id:string,at:Point,small=false) {
  const b=p.group(id,{translate:at})
  const m=small?1:1.9
  b.box("stem","iron",[0,2,0],[1.1,4,1.1])
  b.box("base","gold",[0,4,0],[m+1,1,m+1])
  b.box("oil","amber",[0,4.7+m/2,0],[m,m+1,m])
  b.box("lid","iron",[0,5.4+m,0],[m+1,1,m+1])
  b.box("ring","gold",[0,6.3+m,0],[1,1,1])
}

/** A continuous global value-noise field for the water, the weather and the terminator. */
export function grain(x:number,z:number,seed=0) {
  let n=Math.imul(x,0x27d4eb2d)^Math.imul(z,0x165667b1)^seed
  n=Math.imul(n^(n>>>15),0x85ebca6b)
  return ((n^(n>>>13))>>>0)/4294967296
}
export function wave(x:number,z:number,seed=0) {
  const X=Math.floor(x), Z=Math.floor(z)
  const u=x-X,v=z-Z, a=u*u*(3-2*u), b=v*v*(3-2*v)
  return mix(mix(grain(X,Z,seed),grain(X+1,Z,seed),a),
    mix(grain(X,Z+1,seed),grain(X+1,Z+1,seed),a),b)
}
