import { defineBuilding, type Sample } from "astra-canvas"
import { block, camera, clamp } from "../joinery.ts"
import { enamels } from "../lacquer.ts"

// 0 为桥头石灯，1 是八面高灯，2/3 是挑起的宫灯和无牵线的天灯，4 为水面漂灯。
function light({local:[X,Y,Z],params:{form,colour}}:Sample) {
  const x=Math.abs(Math.floor(X)),z=Math.abs(Math.floor(Z)),y=Math.floor(Y)
  const r=Math.max(x,z), d=x+z
  const glow=colour===1?"light":colour===2?"glow":"lamp"
  const lantern=colour===1?"seaGlass":colour===2?"teaGlass":"redGlass"
  if(form===0){
    if(y===0&&!r) return "pearl"
    if(y===1&&!r) return "brass"
    if(y===2&&!r) return "lantern"
    return
  }
  if(form===4){
    if(y===0&&r<=1)return d===2?"rose":!r?"candle":colour===1?"red":"blush"
    if(y===1)return d===1?"pink":!r?"lantern":undefined
    return
  }
  if(form===3){
    if(!y) return !r?"candle":r===1&&d===1?"bronze":undefined
    if(y<=3){
      if(!r)return glow
      return d===2? y===2?"orange":"velvet":y===1?"teaGlass":y===3?"velvet":lantern
    }
    if(r===0)return "orange"
    if(d===1)return "red"
    return
  }
  if(form===2){
    if(y<2)return !r?y?"brass":"rail":undefined
    if(y===2 || y===8)return r<=1?(d===1?"brass":"cinnabar"):undefined
    if(y===9)return !r?"knot":undefined
    if(!r)return "candle"
    if((y===3 || y===7)&&d>2 || d>3)return
    if(r===2&&d===3)return colour===1?"teal":"velvet"
    if(y===3 || y===7)return d===2?"orange":glow
    if(d===1||d===2&&r===1)return y===5?"candle":glow
    return y===5?"teaGlass":lantern
  }
  if(y===0&&r<=2) return d>3?"curb":r===2?"flint":"frost"
  if(y===1&&r<=1) return d===2?"teal":"brass"
  if(y<=4&&y>=2&&r<=1){
    if(d===2)return y===4?"brass":"rail"
    return !d||y===3?"lacquer":"wine"
  }
  if(y===5&&r<=2&&d<4)return r===1?"brass":d===3?"knot":"wood"
  if(y===6&&r<=2)return d===4?"brass":d===3?"cinnabar":glow
  if(y<7)return
  if(y<=10&&r<=2){
    if(d===4)return y===7||y===10?"brass":"lacquer"
    if(r===2)return d===3?lantern:(y===8||y===9?"candle":glow)
    return !d?"candle":glow
  }
  if(y===10&&r===3&&d===6)return "lamp"
  if(y===11)return r<=2?(d===4?"brass":"wine"):r===3&&d>=5?"knot":undefined
  if(y===12&&r<=3)return d===6?"brass":d>=5?"tile":r===3?"hip":"teal"
  if(y===13&&r<=2)return d>3?"brass":"tile"
  if(y===13&&d===6)return "knot"
  if(y===14&&r<=1)return d===2?"hip":"brass"
  if(!r&&y>14)return y===15?"candle":"knot"
}
export default defineBuilding({
  name:"一盏 · 八棱灯与天灯", namespace:"huadeng",
  params:{form:1,colour:0},
  normalize:({form,colour})=>({form:clamp(Math.round(form),0,4),colour:clamp(Math.round(colour),0,2)}),
  environment:"ink",
  palette:enamels("ink brass lantern lamp pearl candle light glow velvet red pink rose blush orange bronze redGlass teaGlass seaGlass cinnabar rail knot curb flint frost lacquer wine wood tile teal hip"),
  fills:{frame:{name:"描金透光灯骨",preview:"velvet",apply:light}},
  build({params:{form,colour}}){
    const w=[0,3,2,1,1][form],h=[3,17,10,5,2][form]
    return [block("ribs","frame",[-w,0,-w],[w,h-1,w],{form,colour})]
  },
  cameras:[camera("main","八角攒尖",[12,12,25],[0,8,0],40)],
})
