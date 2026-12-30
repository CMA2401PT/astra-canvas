import type {Point,Point2,Sample} from "astra-canvas"
import {Workshop} from "../joinery.ts"

const lotus:Point2[]=[
  [99,38],[105,38],[111,40],[115,46],[116,52],[117,58],[120,64],[124,70],[130,73],[137,74],
  [144,73],[150,70],[156,66],[161,61],[166,56],[169,50],[170,44],[169,38],[166,31],
  [162,25],[156,22],[150,20],[144,20],[138,22],[132,26],[128,32],[128,38],[133,44],
]
// 一共二十七跳。每过九盏花灯，脚下都会出现一枚大一圈的金钱灯。
export const course:Point[]=lotus.map(([x,z],i)=>[x,64+i-Math.floor(i/6),z])
export function lanternStep({local:[X,Y,Z],params:{n}}:Sample){
  const x=Math.abs(Math.floor(X)),z=Math.abs(Math.floor(Z)),y=Math.floor(Y)
  const d=x+z,r=Math.max(x,z),rest=n%9===0,k=rest?3:2
  const cloth=n>18?"red":n>9?"teal":"velvet",lit=n>18?"glow":n>9?"light":"lamp"
  if(r>k)return
  if(!y){
    if(r===k)return d===2*k?"candle":"brass"
    if(rest)return d===0?"candle":d<2?"red":d===2?"brass":"tile"
    return r===0?lit:d===2?"brass":cloth
  }
  if(y===-1)return d===k*2?"brass":r===k?"wine":"wood"
  if(y===-2||y===-3){
    if(r===k)return d===k*2? "knot":d===k?lit:cloth
    return "candle"
  }
  if(y===-4)return r<k? "brass":d>k+1?undefined:cloth
  if(y===-5&&r<=1)return !r||d===1?"lamp":undefined
  if(y===-6||y===-7)return !r?"rail":undefined
}
export function steps(s: Workshop) {
  for (const [n,pos] of course.entries()) {
    const k=n%9===0?3:2
    const a=new Workshop()
    a.box("silk","stepLamp",[-k,-Math.min(7,pos[1]-59),-k],[k,0,k],{n})
    if(n>0&&n<27){
      const dx=Math.sign(course[n+1][0]-pos[0]),dz=Math.sign(course[n+1][2]-pos[2])
      const [x,z]=Math.abs(course[n+1][0]-pos[0])>=Math.abs(course[n+1][2]-pos[2])?[dx,0]:[0,dz]
      a.box("point","candle",[x,0,z])
    }
    s.add("lantern-"+n,pos,a.parts)
  }
  // 终点的镂空灯亭，朝北敞开，能抬头看锦鲤。另留一侧可从高处跃入水中。
  const [x,y,z]=course.at(-1)!
  for(const sign of [-1,1]){
    const i=String(sign)
    s.box("column"+i,"lacquer",[x+4*sign,y-2,z+2],[x+4*sign,y+6,z+2])
    s.box("foot"+i,"brass",[x+4*sign,y,z+2],[x+4*sign,y+1,z+2])
    s.box("crown"+i,"brass",[x+4*sign,y+6,z+2],[x+4*sign,y+8,z+2])
    s.box("beam"+i,"wood",[x+5*sign,y+5,z+2],[x+3*sign,y+5,z+2])
    s.box("bell"+i,"lamp",[x+5*sign,y+4,z+2])
    s.box("rail"+i,"rail",[x+5*sign,y+2,z+2],[x+5*sign,y+3,z+2])
    s.box("cap"+i,"tile",[x+6*sign,y+7,z+1],[x+4*sign,y+7,z+3])
  }
  s.box("gate","cinnabar",[x-4,y+6,z+2],[x+4,y+6,z+2])
  s.box("brow","brass",[x-3,y+7,z+1],[x+3,y+7,z+3])
  s.box("ridge","tile",[x-3,y+8,z+2],[x+3,y+8,z+2])
  s.bulb("pearl","candle",[x,y+9,z+2],[1.36,1.36,1.36])
}
