import {defineBuilding,type Point} from "astra-canvas"
import {Workshop, camera, clamp, mix, steps} from "../joinery.ts"
import {enamels} from "../lacquer.ts"
import lantern from "../lantern/scene.ts"

const festoon=defineBuilding({
  name:"灯河 · 随地势起伏的红纱串",namespace:"red-festoon",environment:"ink",
  params:{dx:56,dz:13,dy:8,sag:6,spacing:6,large:0},
  normalize:({dx,dy,dz,sag,spacing,large})=>({dx:Math.round(dx),dy:Math.round(dy),dz:Math.round(dz),
    sag:clamp(sag,0,24),spacing:clamp(spacing,4,18),large:+!!large}),
  palette:enamels("cord knot brass lamp candle velvet red rail ink"),
  build({params:{dx,dy,dz,sag,spacing,large}}) {
    const s=new Workshop()
    const p=(t:number):Point=>[mix(0,dx,t),dy*t-4*sag*t*(1-t),mix(0,dz,t)]
    const length=Math.hypot(dx,dz)
    const n=Math.max(2,Math.round(length/spacing))
    s.wire("thread","cord",steps(13).map(p),.77)
    for(let i=1;i<n;i++){
      const [X,Y,Z]=p(i/n),x=Math.round(X),y=Math.round(Y),z=Math.round(Z),id="silk-"+i
      if(large&&i%3===1){
        s.put(id,lantern,[x,y-10,z],{form:2})
        continue
      }
      s.box(id+"-cap","knot",[x,y-1,z])
      s.box(id+"-shade",i%2?"velvet":"red",[x,y-2,z],[x,y-4,z])
      s.box(id+"-candle",i%3?"lamp":"candle",[x,y-3,z])
      s.box(id+"-tassel","rail",[x,y-5,z])
    }
    return s.parts
  },
  cameras:[camera("side","灯串",[26,7,56],[26,-5,4],38)],
})
export function stringLights(s:Workshop,id:string,[x,y,z]:Point,[a,b,c]:Point,sag=6,spacing=6,large=0){
  s.put(id,festoon,[x,y,z],{dx:a-x,dy:b-y,dz:c-z,sag,spacing,large})
}
export default festoon
