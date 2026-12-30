import type { Sample } from "astra-canvas"
import { clamp } from "../joinery.ts"

// 西南角平接每一层的外廊，绕中柱一圈升十二格。各拐角保留 3×3 的平地。
export function tread(x:number,z:number) {
  if(z>=3)return clamp(x+3,0,6)
  if(x>=3)return 6+clamp(3-z,0,6)
  if(z<=-3)return 12+clamp(3-x,0,6)
  return 18+clamp(z+3,0,6)
}
export function corkscrew({local:[X,Y,Z],params:{floors}}: Sample) {
  const x=Math.floor(X),z=Math.floor(Z),y=Math.floor(Y)
  const r=Math.max(Math.abs(x),Math.abs(z))
  const top=12*(floors-1)
  if(r<=2){
    if(y===0||y===top+6)return "wood"
    if(r===2){
      if(x===0||z===0)return y%6===0?"brass":"lamp"
      if(x*z===4||x*z===-4)return y%6===0?"teal":"lacquer"
      return y%3===0?"brass":"rail"
    }
    if(!r)return y%4===0?"candle":"red"
    return
  }
  const n=tread(x,z),h=Math.floor(n/2)
  const d=(y-h+24)%12
  if(r===6){
    if(Math.max(0,y-1)%12===0&&y<=top+1&&z>=3&&x<=-3)return y%12===0?"brass":undefined
    if(y>top)return z>=3&&x<=-3?undefined:y===top+1?"rail":undefined
    if(y%12===0)return "brass"
    if(z>=3&&x<=-3&&y%12<5)return
    if(x===0||z===0)return y%3===0?"lamp":"ink"
    return y%12<3?"rail":y%12===11?"teal":"cinnabar"
  }
  if(y>top)return
  if(y>=top-1&&n<20)return n===0?"oak":undefined
  if(y===0)return "board"
  if(!d)return r===3?"oak":n%6===0?"brass":"board"
  if(d===1 && n%2)return "slat"
  if(d===11)return "wood"
}
export function flight({local:[X,Y,Z],params:{half,rise}}:Sample) {
  const x=Math.abs(Math.floor(X)),y=Math.floor(Y),z=Math.floor(Z)
  const j=clamp(-z-1,0,2*rise),h=Math.floor(j/2),cap=j%2,k=y-h
  const edge=half-x
  if(k>0){
    if(!edge&&k===1+cap)return z%5===0?"frost":"wall"
    if(!edge&&k===2+cap)return z%5===0?"brass":"step"
    if(!edge&&k===3+cap&&z%5===0)return "lantern"
    if(!cap||k!==1)return
    return edge===0?"frost":edge<3?"step":"curb"
  }
  if(!k)return edge===0?"pearl":edge===1?"brass":edge===2&&z%4===0?"lamp":edge===2?"tile":x<=1?"flint":"silver"
  if(k===-1)return "flint"
  if(edge===0)return y<0?"mortar":y===1?"teal":k===-2?"brass":"mortar"
  return "mortar"
}
