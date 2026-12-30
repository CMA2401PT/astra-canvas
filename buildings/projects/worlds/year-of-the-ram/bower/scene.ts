import {defineBuilding,type Sample} from "astra-canvas"
import roof from "@/shared/parts/chinese/jade-roof"
import {Workshop,block,camera,clamp} from "../joinery.ts"
import {enamels} from "../lacquer.ts"

// 正中四面透空，迎水侧保留宽阔的取景口。檐下坐凳、窗格与灯笼同用一套柱距。
function frame({local:[X,Y,Z],params:{a,b,h,high}}:Sample) {
  const x=Math.abs(Math.floor(X)),y=Math.floor(Y),z=Math.abs(Math.floor(Z))
  const u=a-x,v=b-z,d=Math.min(u,v),q=Math.max(u,v),w=y-h
  const post=x===a&&z===b
  if(y===-1&&d>=-1)return d<0?"wood":d===0?"brass":"board"
  if(y<0)return
  if(y===0&&d>=-1){
    if(!d)return "wood"
    if(d<0)return q===-1?"brass":"lacquer"
    if((!x&&!z)||x+z===4&&x*z===4)return "lamp"
    if(x+z<=3)return x*z===0?"brass":"wine"
    return d===1?"cinnabar":"oak"
  }
  if(w===-1&&d>=-1)return d===-1?(q%3?"teal":"brass"):x===0||z===0?"cinnabar":"wood"
  if(w===-2){
    if(d===0)return q%2?"wood":"lacquer"
    if(d===-1&&q<=2)return q===2?"knot":"cinnabar"
    if(q<=-1&&d===-2)return "brass"
    if(x===0&&z===0)return "candle"
  }
  if(w===-3&&d===0&&q<=1)return "brass"
  if(post)return y===1?"pearl":y===2||w===-4?"brass":"lacquer"
  if(w< -2&&d===-2&&q===-1){
    if(w===-3)return "knot"
    if(w===-5)return "lamp"
    if(w===-4||w===-6)return "red"
    if(w===-7)return "rail"
  }
  if(w===-3&&x+z===1)return "lamp"
  if(w===-3&&!x&&!z)return "brass"
  if(w===-4&&!x&&!z)return "knot"
  if(d!==0)return
  const s=u<v?z:x
  if(high)return s%3===2?"candle":s%3===1?"cinnabar":"wood"
  if(s<3)return
  if(y===1)return "rail"
  if(y===2)return "ledge"
  if(y>2&&w< -3&&q<=1&&q>=0)return "knot"
}
export default defineBuilding({
  name:"映彩 · 临水看台",namespace:"fishing-bower",environment:"ink",
  params:{a:7,b:5,h:10,double:0,rise:7},
  normalize:({a,b,h,double,rise})=>({a:clamp(Math.round(a),4,13),b:clamp(Math.round(b),4,10),h:clamp(Math.round(h),9,17),double:+!!double,rise:clamp(Math.round(rise),5,12)}),
  palette:enamels("brass board pearl tile teal wine lamp candle lacquer cinnabar rail knot red wood oak ledge"),
  fills:{frame:{name:"合角斗拱和四座绢灯",preview:"lacquer",apply:frame}},
  build({params:{a,b,h,double,rise}}){
    const s=new Workshop()
    s.box("frame","frame",[-a-2,-1,-b-2],[a+2,h-1,b+2],{a,b,h,high:0})
    s.put("hip",roof,[0,h,0],{width:2*a+9,depth:2*b+9,flare:4,rise:double?6:rise})
    if(double){
      const A=a-1,B=b-1
      s.add("paper",[0,h+4,0],[block("lintel","frame",[-A-2,0,-B-2],[A+2,7,B+2],{a:A,b:B,h:8,high:1})])
      s.put("upper",roof,[0,h+12,0],{width:2*a+5,depth:2*b+5,flare:4,rise})
    }
    return s.parts
  },
  cameras:[camera("main","水阁",[24,16,37],[0,10,0],48)],
})
