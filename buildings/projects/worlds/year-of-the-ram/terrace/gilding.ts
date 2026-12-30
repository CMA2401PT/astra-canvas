import type { Sample } from "astra-canvas"
import { clamp } from "../joinery.ts"

// 栖霞塔的正、斜两组开间。最大一层加宽至 43 格，留出内部旋梯及能走一整圈的赏灯廊。
export function octagon(X:number,Z:number) {
  const x=Math.abs(Math.floor(X)),z=Math.abs(Math.floor(Z))
  const a=Math.max(x,z), b=Math.SQRT1_2*(x+z)
  const r=Math.round(Math.max(a,b))
  const offset=Math.round(a>=b?Math.min(x,z):Math.abs(x-z)*Math.SQRT1_2)
  const corner=Math.abs(a-b)
  return {x,z,r,u:offset,c:corner}
}
export function balcony({local:[X,Y,Z],params:{R,n,top}}:Sample) {
  const {r,x,z,u,c}=octagon(X,Z), y=Math.floor(Y),side=Math.max(x,z)
  const edge=R-3, wall=R-6
  const open=top||u<2
  if(y===0){
    if(r>edge||side<=6)return
    if(r===edge)return c<.67?"brass":"cinnabar"
    if(r===edge-1||r===wall)return "wood"
    if(!u&&r===wall-1)return "candle"
    if(r===wall+1&&c<1)return "lamp"
    return !n?"pearl":r<wall?"oak":"board"
  }
  if(y===-1){
    if(r>edge||side<=6)return
    if(r===edge)return "brass"
    if(r===edge-1)return "tile"
    return "wood"
  }
  if(r>edge)return
  if(r===edge&&y<3 && (n>0||u>2)){
    if(c<.51)return y===1?"lacquer":"candle"
    return y===1?"rail":"ledge"
  }
  if(r===edge&&u===2&&y>=3&&y<=6)return y===6?"brass":y===5?"lamp":y===4?"red":"knot"
  if(r===wall+1&&c<.8)return y===1?"pearl":y===6?"brass":"lacquer"
  if(y===7 && side>6)return r>=wall?"cinnabar":"wood"
  if(y===6&&r>=wall&&r<edge)return c<1?"brass":(u%2?"teal":"lacquer")
  if(y===5&&r===wall+1&&u===0)return "brass"
  if(r!==wall)return
  if(y===5||c<.58)return y===1?"bronze":y===5?"ink":"lacquer"
  if(open)return
  if(y===1)return "cinnabar"
  if(u===2||u%4===1)return "wood"
  if(y===4)return u%2===0?"candle":"brass"
  return u%2?"lamp":"candle"
}
export function roof({local:[X,Y,Z],params:{R,top}}:Sample) {
  const {r,u,c}=octagon(X,Z), y=Math.floor(Y), k=R-r
  if(k<0||k>5&&!top)return
  const hip=c<.53
  const slope=top?k/R:k/6
  const sweep=3.7*clamp(1-c/2.5)**1.7*clamp(1-k/5)
  const h=1+(top?9:3.8)*slope*(.5+.5*slope)+sweep+(hip?1.16:0)
  const n=Math.round(h*2),v=Math.ceil(n/2),d=v-y
  if(d<0){
    if(k===0&&hip&&d>=-2)return d===-2?"knot":"brass"
    return
  }
  if(!d){
    if(hip)return "brass"
    if(k===0)return "brass"
    if(k===1)return "tile"
    if((u+k)%5===0)return "yellow"
    return n%2?"thatch":"brass"
  }
  if(!k){
    if(d===1)return "cinnabar"
    if(d===2&&c<=1.1)return "brass"
    if(hip&&d===3)return "lamp"
    if(hip&&d===4)return "rail"
    return
  }
  if(!top&&k===5&&y>=1)return y===1?"tile":y===2?"brass":"wine"
  if(d===1)return k===1?"brass":"ochre"
  if(d===2&&k===1)return u%2===0?"teal":"knot"
  if(d===2&&k>1)return hip?"lamp":"tile"
  if(top&&y===-1)return r===0?"lamp":"oak"
}
export function finial({local:[X,Y,Z]}:Sample){
  const {r,c}=octagon(X,Z),y=Math.floor(Y)
  if(r===0)return y>16?"knot":y%5===0?"candle":"brass"
  if(y<4){
    if(r>[2,3,2,1][y])return
    return y===2?"candle":r===3&&c>1?"teal":"brass"
  }
  if(y<=11&&y%2===0&&r<=Math.max(1,Math.floor(5-y/2)))return "thatch"
  if(y===13&&r===1&&c>=.1)return "lamp"
}
export function podium({local:[X,Y,Z],random}:Sample){
  const {r,u,c}=octagon(X,Z),y=Math.floor(Y)
  if(r>23)return
  if(y>=1){
    if(r===23&&u>2&&!(Math.abs(X)>21&&u<=6)&&!(Z>21&&u<=6)){
      if(c<.6)return y===1?"frost":y===2?"brass":"lantern"
      return y===1?"wall":y===2?"step":undefined
    }
    return
  }
  if(y===0){
    if(r===23)return "frost"
    if(r===22)return u<=6?"brass":"flint"
    return r===19?"teal":random()>.4?"silver":"pearl"
  }
  if(y===-1)return "flint"
  if(r<21&&y> -8)return
  if(y===-2)return "brass"
  if(y===-3||y===-7)return "dusk"
  if(r===23&&y===-5&&u%4===0)return "lamp"
  return c<1?"teal":"mortar"
}
