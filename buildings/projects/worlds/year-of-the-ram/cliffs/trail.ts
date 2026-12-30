import {type Sample} from "astra-canvas"
import {clamp} from "../joinery.ts"
// 山中栈道的外缘悬三色小宫灯，桥板广七格，中间留五格。陡坡用整级梯。
export function climb({local:[X,Y,Z],params:{L,H,steep,side}}:Sample) {
  const x=Math.floor(X),y=Math.floor(Y),z=Math.floor(Z)
  const i=steep?-z:x*side
  const w=Math.abs(steep?x:z)
  const run=L-(steep?4:7)
  const j=clamp(i-2,0,run)
  const hh=steep?2*Math.floor(j*H/run):Math.round(j*2*H/run)
  const h=Math.floor(hh/2),slab=hh%2,post=i%7===0,last=i===L
  const up=steep&&Math.floor(Math.max(0,j-1)*H/(L-4))<h&&i<=L-2
  const d=y-h
  if(steep&&w===5) {
    // 山体内部是空壳。内弯的切口另砌两面石壁，避免透向山腹。
    if(i<8||i>L-6||d< -3||d>Math.min(10,Math.floor((i-7)*.93),Math.floor((L-i-5)*1.25)))return
    return d===4&&post?"lamp":d===0||d===6?"dusk":(i+d)%4?"ash":"mortar"
  }
  if(d>slab){
    if(w===4&&(!steep||i>4||x===side*4)){
      if(d===slab+1)return post?"lacquer":"rail"
      if(d===slab+2)return post?"brass":"ledge"
      if(post&&d===slab+3)return "lantern"
    }
    if(steep&&i<L-5 || d<=slab+4)return "air"
    return
  }
  if(d===1&&slab)return w===4?"cinnabar":"slat"
  if(!d){
    if(w===4)return post?"brass":"cinnabar"
    if(up)return "up"
    if(w===3)return post?"lamp":"wood"
    return last?"brass":steep?"mortar":w===0?"oak":"board"
  }
  if(d===-1)return w===4?"brass":w===3?"lacquer":"wood"
  if(post&&w<=3&&d===-2)return "wood"
  if(i%14===0&&w===3&&y>=-3)return d%5===0?"mortar":"lacquer"
  if(w===3&&i%2===0&&d===-2)return "lamp"
}
export function plinth({local:[X,Y,Z],params:{r,depth,kind}}:Sample) {
  const x=Math.floor(X),y=Math.floor(Y),z=Math.floor(Z)
  const a=Math.atan2(x,z),dist=Math.hypot(x,z),q=Math.max(Math.abs(x),Math.abs(z))
  const limit=r+Math.cos(a*7)*.7+Math.sin(a*3)*.8
  if(dist>limit+1.15||y< -depth)return
  if(y>0)return kind===2?"air":undefined
  if(y===0){
    if(dist>limit)return "grass"
    if(dist>r-1)return q%3?"flint":"brass"
    if(q<=6)return Math.abs(x+z)%2?"pearl":"silver"
    return kind===1?"grass":"silver"
  }
  if(y===-1)return dist>r-1?"teal":"mortar"
  if(kind===1){
    const section=(1+y/depth)**.59*(1+.09*Math.sin(a*6+y*.24))
    if(dist>limit*section)return
    if(y===-2)return "grass"
    if(Math.abs(Math.sin(a*6.35))>.955&&y> -8)return "leaves"
    return Math.sin(a*5+y*.17)>.23?"ash":Math.sin(a*13)>.27?"mortar":"dusk"
  }
  if(y===-2&&dist>r-2)return "brass"
  if(kind===2)return y< -4?"ash":"mortar"
  if(dist>r-2)return (q%4===2&&y===-4)?"lamp":"mortar"
  if(Math.abs(x)===5&&Math.abs(z)===5)return "wood"
  if(y===-2)return "flint"
}
