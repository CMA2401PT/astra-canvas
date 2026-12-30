import {type Point,type Sample} from "astra-canvas"
import {Workshop,block} from "../joinery.ts"
import lantern from "../lantern/scene.ts"
import {stringLights} from "../festoon/scene.ts"

// 桥面端点和街面同高，横梁在甲板下两格，栈桩穿过水线。岸边不在路中放绊脚的装饰。
function tiles({local:[X,Y,Z],params:{L,w,wood,fence},random}:Sample){
  const x=Math.floor(X),z=Math.floor(Z),y=Math.floor(Y),r=Math.abs(z),edge=w-r
  const post=x%8===0||x===L
  if(y>0){
    if(!fence||edge||x<=1||x>=L-1)return
    if(y===1)return post?"cinnabar":wood?"rail":"wall"
    if(y===2)return post?"brass":wood?"ledge":"step"
    if(y===3&&post)return "lantern"
    return
  }
  if(!y){
    if(!edge)return wood?"wood":"pearl"
    if(edge===1)return post?"lamp":wood?"oak":"brass"
    if(edge===2)return wood?"cinnabar":"tile"
    if(!r&&post)return "candle"
    if(wood)return x%4?"board":"oak"
    return random()>.72?"flint":"silver"
  }
  if(y===-1)return !edge?"brass":wood?"wood":"mortar"
  if(y===-2)return !edge?wood?"cinnabar":"tile":edge===1?"teal":post?"wood":undefined
  if(post&&edge===1)return y===-4?"brass":wood?"pine":"mortar"
  if(y===-3&&r>0&&edge===0&&x%8===4)return "lamp"
}
function wharf({local:[X,Y,Z],params:{x0,x1,z0,z1},random}:Sample){
  const x=Math.floor(X),z=Math.floor(Z),y=Math.floor(Y)
  const i=x-x0,j=z-z0,d=Math.min(i,j,x1-x,z1-z)
  if(y===64){
    if(!d)return i%7===0||j%7===0?"brass":"wood"
    if(d===1)return (i+j)%7===1?"lamp":"oak"
    if(d===2)return "cinnabar"
    const u=i%6,v=j%6
    if(!u||!v)return u===v?"brass":"wood"
    return random()>.9?"oak":"board"
  }
  if(y===63)return !d?"cinnabar":"wood"
  if(d===1&&y===62)return "brass"
  if(!d&&y===62)return "tile"
  if(i%6===1&&j%6===1)return y===61?"brass":"pine"
}
export const yardFills={
  flagstones:{name:"临水步道",preview:"oak",apply:tiles},
  pier:{name:"码头栈桩",preview:"wood",apply:wharf},
}

export function pave(s:Workshop,id:string,x:number,z:number,X:number,Z:number,w=4,wood=0,fence=0) {
  const angle=Z>z?-90:Z<z?90:X<x?180:0
  const L=Math.abs(Z-z)+Math.abs(X-x)
  s.add(id,[x,64,z],[block("rise","flagstones",[0,-6,-w],[L,3,w],{L,w,wood,fence})],angle)
}
export function dock(s:Workshop,id:string,x0:number,z0:number,x1:number,z1:number) {
  s.box(id,"pier",[x0,58,z0],[x1,64,z1],{x0,x1,z0,z1})
}
export function stack(s:Workshop,id:string,p:Point,form=0) {
  const g=new Workshop()
  g.box("rope","wood",[-2,0,-1],[2,0,1])
  g.box("crate","straw",[-2,1,-1],[0,2,0])
  g.box("wd","wood",[-1,1,-1],[-1,2,0])
  g.box("cargo","oak",[1,1,-1],[2,1,0])
  for (const x of [-2,-1,1,2])g.box("barrel"+x,"barrel",[x,1,1])
  g.box("seal","red",[1,2,-1])
  g.box("label","brass",[0,1,1])
  if(!form){
    g.box("beam","knot",[-2,3,-1],[-2,5,-1])
    g.box("lamp","lamp",[-2,6,-1])
    g.box("top","ledge",[-2,7,-1])
    g.box("parcel","velvet",[-1,3,0])
  }else{
    g.box("paper","blush",[-1,3,-1],[0,3,0])
    g.box("note","lantern",[-1,4,0])
  }
  s.add(id,p,g.parts)
}
export function landing(s:Workshop){
  // 南市一出门就是系缆石和船埠，两岸各放一艘小乌篷。
  pave(s,"south-avenue",0,198,0,218,9)
  dock(s,"arrival",-19,214,19,225)
  for(const side of [-1,1]){
    const id=side>0?"starboard":"port"
    pave(s,id+"-shore",side*10,206,side*74,206,4,1)
    pave(s,id+"-berth",side*31,208,side*31,223,3,1)
    for(let j=0;j<=3;j++){
      s.box(id+"-step"+j,"oak",[side*12,61,226+j],[side*4,64-j,226+j])
    }
    for(const z of [216,224])s.put(id+"-post"+z,lantern,[17*side,65,z],{form:z===216?1:0})
    stack(s,id+"-bale",[side*13,65,220],side>0?1:0)
    for(const x of [20,32,57,69]){
      s.box(id+"-stake"+x,"lacquer",[x*side,63,210],[x*side,78,210])
      s.box(id+"-cap"+x,"brass",[x*side,79,210])
      s.box(id+"-brazier"+x,"lantern",[x*side,80,210])
    }
    for(const x of [20,57])stringLights(s,id+"-carnival"+x,[side*x,78,210],[side*(x+12),78,210],2,4)
  }
  s.box("water-step","board",[-2,60,225],[2,63,225])
  for(const side of [-1,1]){
    const x=side*44,k="sky-deck-"+side
    // 借春联的额枋向城内悬挑一座观焰台。台前只留一格木栏，坐看火树银花。
    s.box(k+"-base","wood",[x-6,112,185],[x+6,113,194])
    s.box(k+"-deck","oak",[x-5,113,186],[x+5,113,193])
    s.box(k+"-hem","brass",[x-6,112,185],[x+6,112,185])
    s.box(k+"-front","rail",[x-6,114,185],[x+6,114,185])
    s.box(k+"-back","rail",[x-6,114,193],[x+6,114,193])
    for(const a of [-1,1]){
      const id=k+"-"+a
      s.box(id+"-balustrade","rail",[x+6*a,114,185],[x+6*a,114,193])
      s.box(id+"-pillar","lacquer",[x+6*a,112,185],[x+6*a,115,185])
      s.box(id+"-gold","brass",[x+6*a,116,185])
      s.box(id+"-light","lantern",[x+6*a,117,185])
      s.wire(id+"-brace","lacquer",[[x+a*5,105,193],[x+a*5,110,189],[x+a*5,112,185]],.88)
      s.box(id+"-corner","lamp",[x+4*a,113,191])
      s.box(id+"-seat","ledge",[x+4*a,114,188],[x+4*a,114,190])
      s.box(id+"-hem","brass",[x+6*a,112,186],[x+6*a,112,193])
    }
    s.box(k+"-lamp","candle",[x,113,188])
    s.box(k+"-pad","goldPad",[x,114,188])
    s.box(k+"-sign","book",[x-2,114,192])
  }
}
