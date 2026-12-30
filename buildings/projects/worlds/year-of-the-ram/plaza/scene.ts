import { defineBuilding, type Sample } from "astra-canvas"
import { Workshop, camera, clamp, pi, tau } from "../joinery.ts"
import { enamels } from "../lacquer.ts"
import lantern from "../lantern/scene.ts"

// 把玉盘分作十六瓣扇区，u 是到主轴或斜轴的距离，v 是沿相应轴线的距离。
function court({local:[X,Y,Z],random}:Sample){
  const x=Math.abs(Math.floor(X)),y=Math.floor(Y),z=Math.abs(Math.floor(Z))
  const r=Math.hypot(x,z)
  if(r>49.55)return
  const a=Math.atan2(x,z),sector=Math.round(a*4/pi),theta=Math.abs(a-sector*pi/4)
  const u=r*Math.sin(theta),v=r*Math.cos(theta)
  const diagonal=sector===1, gate=diagonal?6.5:sector===0?11:8
  const dist=49.55-r
  if(y>0){
    if(dist>1.38 || u<=gate)return
    const join=theta>.36||u<gate+1.1||Math.abs(theta-.28)<.015
    if(y===1)return join?"frost":"wall"
    if(y===2&&join)return theta>.36?"brass":"step"
    return
  }
  if(y<0){
    if(y===-1)return dist<1.2?"brass":"ash"
    if(y===-2)return dist<.92?"teal":"mortar"
    if(y===-3&&dist<1.6)return u<2||theta>.35||u>9&&u<11?"candle":"dusk"
    if(dist<2.8&&y>=-4)return u<2||theta>.34?"lamp":"tile"
    if(dist<3.2)return "mortar"
    if(r<4 || y===-5)return "dusk"
    return
  }
  if(r<1.5)return "candle"
  if(r<3.4)return "brass"
  if(r<6.8+1.2*Math.cos(a*8))return u<.68?"yellow":"red"
  if(r<8.7+1.15*Math.cos(a*8))return r<7.8+1.15*Math.cos(a*8)?"candle":"brass"
  if(r<10.5)return "wine"
  if(r<11.7)return "brass"
  if(r<12.6)return "lamp"
  // 牡丹瓣的外沿由内凹双曲线和花尖相交，内嵌如意云头与一颗灯珠。
  const t=clamp((v-8)/29)
  const width=Math.min(v*.389-.67, 11.7*Math.sin(t*pi)**.68)
  const edge=width-u
  if(v<37.8&&edge>-.64){
    if(edge<.47)return "brass"
    if(edge<1.66)return (Math.round(v)+Math.round(u))%4===0?"brass":"lamp"
    if(edge<2.5)return "ochre"
    const star=Math.abs(v-31)+u
    if(star<1.2)return "candle"
    if(star<2.1)return "brass"
    const wave=Math.hypot(u-2.94,v-24)
    if(wave<1.2)return "lamp"
    if((Math.abs(wave-3)<.71&&!(u<3.6&&v>24)) ||
       (u<.7&&v>16&&v<26)||(Math.abs(v-18-.74*u)<.8&&u<4.6))
      return "brass"
    if(Math.abs(v-16)+u<1.9)return "candle"
    return edge<3.8?"teal":diagonal?"night":"indigo"
  }
  if(r<38.8){
    if(Math.abs(theta-.3927)<.034&&r>25&&r<34)return r>31?"brass":"mint"
    if(theta>.34&&Math.abs(r-24)<1.3)return "candle"
    return r<24 || theta<.20?"frost":"pearl"
  }
  if(r<39.74)return "bronze"
  if(r<40.9)return u<1||theta>.35?"candle":"brass"
  if(r<42.5)return "tile"
  if(r>47.1)return dist<1.42?"frost":"flint"
  if(r<43.4)return "frost"
  if(u<gate&&Math.abs(u-gate+1)<.72)return "brass"
  return random()>.35?"silver":"flint"
}

export default defineBuilding({
  name:"八方来春 · 掐丝牡丹台", namespace:"eight-petals",seed:2027,environment:"ink",
  params:{lanterns:1},
  palette:enamels("brass lamp candle goldPad mint blue frost silver step wall teal yellow orange red berry indigo night wine flint ash bronze mortar tile dusk pearl ochre rail curb wood"),
  fills:{inlay:{name:"金线八瓣、回云和花蕊",preview:"indigo",apply:court}},
  build({params}){
    const s=new Workshop()
    s.box("medallion","inlay",[-49,-5,-49],[49,2,49])
    if(params.lanterns)for(let i=0;i<8;i++){
      const a=(i+.5)*tau/8
      const x=Math.round(45.6*Math.sin(a)),z=Math.round(45.6*Math.cos(a))
      s.put("watchlight-"+i,lantern,[x,1,z],{colour:0,form:1})
    }
    return s.parts
  },
  cameras:[camera("rose","花心",[.5,135,.501],[.5,0,.5],40,112),
    camera("court","落灯",[24,62,106],[0,0,0],42),
    camera("player","桥边",[1,2.6,23],[16,9,-35],64)],
})
