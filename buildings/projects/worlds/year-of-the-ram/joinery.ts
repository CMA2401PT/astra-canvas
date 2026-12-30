import { place, type Building, type Camera, type Leaf, type Node, type Point, type Transform } from "astra-canvas"

// 小木作图以整数格号标注，首尾格均包含在内。放样中心则用格心。
export const cell = ([x,y,z]: Point): Point => [x + .5, y + .5, z + .5]
export const pi = Math.PI, tau = 2 * pi
export const clamp = (n:number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo,n))
export const mix = (a:number,b:number,t:number) => a + (b-a)*t
export const ease = (t:number) => clamp(t)**2 * (3 - 2 * clamp(t))
export const steps = (count:number) => Array.from({length:count+1}, (_,i)=>i/count)
export function noise(x:number,z:number,seed=27) {
  let u = Math.imul(0x9e3779b1,x) ^ Math.imul(0x6aa01f55,z) ^ Math.imul(seed,0x7b421d47)
  u = Math.imul(u ^ (u>>>16), 0x7feb352d)
  u = Math.imul(u ^ (u>>>15), 0x846ca68b)
  return ((u ^ (u>>>16))>>>0) / 4294967296
}
export function cloud(x:number,z:number,scale:number,seed=27) {
  const X=x/scale,Z=z/scale,a=Math.floor(X),b=Math.floor(Z)
  const u=ease(X-a),v=ease(Z-b)
  return mix(mix(noise(a,b,seed),noise(a+1,b,seed),u),mix(noise(a,b+1,seed),noise(a+1,b+1,seed),u),v)
}
export function camera(id:string,name:string,eye:Point,target:Point,fov=44,ortho?:number): Camera {
  return {id,name,eye,target,fov,ortho,rect:[0,0,1,1],avoidPanels:true}
}
export function facing([x,y,z]:Point, rotate=0):Transform {
  const a=rotate*pi/180, c=Math.cos(a), s=Math.sin(a)
  const tidy = (n:number) => Math.round(n*1e9)/1e9
  return {translate:[tidy(x+.5-(c+s)*.5),y,tidy(z+.5-(c-s)*.5)],rotate}
}
export function block(id:string,fill:string,[x,y,z]:Point,[X,Y,Z]:Point=[x,y,z],params?:Record<string,number>):Leaf {
  return {id,fill,kind:"box",center:[(x+X+1)*.5,(y+Y+1)*.5,(z+Z+1)*.5],
    size:[Math.abs(X-x)+1,Math.abs(Y-y)+1,Math.abs(Z-z)+1],params}
}
export class Workshop {
  parts: Node[] = []
  box(id:string,fill:string,p:Point,q?:Point,params?:Record<string,number>){
    this.parts.push(block(id,fill,p,q,params))
  }
  bulb(id:string,fill:string,centre:Point,radii:Point,params?:Record<string,number>){
    this.parts.push({id,fill,kind:"ellipsoid",center:cell(centre),radii,params})
  }
  wire(id:string,fill:string,chain:Point[],radius=.7,smooth=false,params?:Record<string,number>){
    this.parts.push({id,fill,kind:"line",points:chain.map(cell),radius,smooth,params})
  }
  put(id:string,building:Building,p:Point,params?:Record<string, number>,rotate=0,seed?:number){
    this.parts.push(place(id,building,{transform:facing(p,rotate),params,seed}))
  }
  add(id:string,position:Point,children:Node[],rotate=0) {
    this.parts.push({kind:"group",id,transform:facing(position,rotate),children:children.map(child=>({...child,id:id+"."+child.id}))})
  }
}
