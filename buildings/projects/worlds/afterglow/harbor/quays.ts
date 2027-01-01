import { clamp, grain, tau, wave } from "@/shared/lib/joinery.ts"
import { offshore } from "../stations.ts"
import { Mason, type Dye } from "./stone.ts"

function surface(x:number,z:number) {
  const r=wave(x/18,z/14,81)
  // 西河口留给雪谷来船。两条分汊各自穿过一座拱，一直下到印刷厂的栈桥。
  const width=clamp((z+198)/49)
  const left=-203+Math.max(0,z-9)*1.53+(1-width)*102+Math.min(26,11*(1+Math.sin(z*.076)))
  const right=234-22*Math.cos(z*.046)-Math.max(0,z+24)*.13-(1-width)*118
  if(x<left || x>right || z<-198) return 0
  const coast=39+7*Math.sin(.059*x)+7*r
  if(z>coast && !(x>64 && x<208 && z<=59) && !(x<-42 && x>-120 && z<=53)) return 0
  if(Math.abs(x-(-33+z*.045))<8+3*r && z>-21 && z<61 && !(z>25 && z<35)) return 0
  if(Math.abs(x-(94+z*.12))<9 && z>-53 && z<=50 && (z>32 || z<20 && z>-16)) return 0
  if(x<-107 && z>26) return 7
  if(x>121 && x<214) {
    if(z<-106) return 69
    if(z<-66) return 47
    if(z<-23) return 27
  }
  if(x<-66 && z<-40 && z>-108 && x>-163) return z<-75?41:23
  return 7
}

export function terraces() {
  const g=new Mason()
  for(let z=-198; z<=62; z++) for(let x=-205; x<=260; x++) {
    let h=surface(x,z)
    if(!h) continue
    // 碎石台阶靠着厂房西侧，每半格向上，横街在大门处留出一段缓坡。
    const onStair=x>=123 && x<=131 && z<=18 && z>=-106
    if(onStair) h=7+(18-z)*.5
    const low=Math.min(surface(x-1,z),surface(x+1,z),surface(x,z-1),surface(x,z+1))
    const salt=grain(x,z,42)
    const edge=low<h
    const k=Math.abs((x+z+270)%16-8)
    const tile=Math.abs((x+200)%17-8)
    const fleck=grain(Math.floor(x/5),Math.floor(z/3),17)
    let dye:Dye=salt<.07?"ash":salt<.4?"sand":fleck<.38?"blush":"cream"
    if(k===0 && tile%3) dye="saffron"
    if(z===42 || z===43 || z===53 && x>107 || x===-77 || x===15) dye="brass"
    if(onStair) dye=h%1?"half":x%2?"cream":"sand"
    else if(edge) dye="white"
    g.set(x,Math.ceil(h)-1,z,dye)
    if(!edge) continue
    for(let y=low;y<h-1;y++) {
      const arch=Math.abs((x+z+303)%12-6)
      let stone:Dye=y===0?"deep":y<3?"shade":y===h-2?"brass":salt<.13?"shadow":"ash"
      if(arch>4 && y>1) stone="sand"
      if(y>7 && arch<3 && y+2<h && (h-y)%10>3) stone="indigo"
      g.set(x,y,z,stone)
    }
    if(low===0 && k<2 && !onStair) {
      const ox=surface(x+1,z)?surface(x-1,z)?0:-1:1
      const oz=surface(x,z+1)?surface(x,z-1)?0:-1:1
      for(let y=0;y<h+1;y++) g.set(x+ox,y,z+oz,y===h?"brass":y<2?"deep":"ash")
    }
  }
  // 把台地间的陡坎做成连续下到海面的石壁。
  for(const x of [122,132]) for(let z=-106;z<=18;z++) {
    const h=7+Math.ceil((18-z)*.5)
    g.box("sand",x,Math.min(surface(x,z),h)-1,z,x,h-1,z)
    g.set(x,h,z,"cream")
    if(z%18===0) g.lamp(x,h+1,z)
  }
  // 天梯、印务所、海螺观测室以及悬弧亭的四个门槛。
  for(const [x0,x1,z0,z1] of [[-106,-65,32,62],[-155,-88,103+offshore[2],113+offshore[2]],[105,118,60,98],[-19,39,29,57]]) {
    for(let x=x0;x<=x1;x++) for(let z=z0;z<=z1;z++) {
      const rim=x===x0 || x===x1 || z===z0 || z===z1
      g.set(x,6,z,rim?"sand":x%5===1?"oak":"pear")
      if(rim) g.set(x,5,z,"walnut")
      if(rim && (x+z)%7===0) g.box("walnut",x,0,z,x,5,z)
    }
  }
  for(let x=105;x<=117;x++) for(let z=97;z<=109;z++) {
    if(z-103-x+111>8) continue
    g.set(x,5,z,"ash")
    if((x-106)%5===0 && (z-98)%5===0) g.box("shadow",x,0,z,x,4,z)
  }
  return g.finish("streets","穿过两条水巷")
}

export function pressWharf() {
  const g=new Mason()
  for(let z=103;z<=215;z++) for(let x=-62;x<=88;x++) {
    const d=Math.min(z-103,215-z,x+62,88-x)
    if(d<6 && (Math.abs(x-13)+Math.abs(z-159)>122)) continue
    const edge=Math.abs(x-13)>69 || z<110 || z>200
    const plank=Math.abs(x%9)
    g.set(x,11,z,d<1?"brass":d===1?"walnut":edge?plank===2?"oak":plank===5?"saffron":"pear":"sand")
    if(d===0 || d<=6 && Math.abs(x-13)+Math.abs(z-159)>=122) {
      for(let y=0;y<11;y++) g.set(x,y,z,y===0?"deep":y===10?"copper":(x+z)%4?"ash":"sand")
    }
  }
  for(const x of [-61,87]) for(let z=113;z<210;z+=13) {
    g.box("walnut",x-1,0,z-1,x+1,12,z+1)
    g.box("brass",x-1,12,z-1,x+1,12,z+1)
    if(z%2) g.lamp(x,13,z)
  }
  for(let x=-49;x<=82;x+=10) {
    g.box("walnut",x-1,0,214,x+1,13,216)
    g.box("copper",x-1,9,214,x+1,10,216)
    g.box("brass",x-1,13,214,x+1,13,216)
    if(x%20===1 || x%20===-9) g.lamp(x,14,215)
    if (x===1 || x===31) continue
    g.thread("bronze",[x,13,215],[x+4,12,216],[x+10,13,215])
  }
  for(const x of [-37,28,70]) {
    for(let u=-3;u<=3;u++) for(let v=215;v<=231;v++) {
      const y=11-Math.min(5,Math.floor((v-215)/2))
      g.set(x+u,y,v,u%2?"pear":"oak")
      if(Math.abs(u)===3 && v%7===0) g.box("walnut",x+u,0,v,x+u,y+2,v)
    }
  }
  // 印刷所门前的缓坡与原来的码头同高。离开横街八格才开始起坡。
  for(const [x0,start,end] of [[15,52,103],[-46,49,103]]) {
    const width=x0<0?4:8
    for(let x=x0-width;x<=x0+width;x++) for(let z=start;z<=end;z++) {
      const edge=Math.abs(x-x0)===width
      const height=7+clamp(Math.floor((z-65)/2),0,10)*.5
      const h=Math.ceil(height)-1
      g.set(x,h,z,height%1?"half":edge?"cream":x===x0?"gold":x%3?"sand":"cream")
      g.set(x,h-1,z,edge?"brass":"ash")
      if(!edge || z<62 || z>end-3) continue
      g.set(x,h+2,z,"bronze")
      if(z%2===0) g.set(x,h+1,z,"oak")
      if(z%13===0) {
        g.box("ash",x-1,0,z-1,x+1,h-1,z+1)
        g.lamp(x,h+1,z)
      }
    }
  }
  return g.finish("print-quay","印版出海的地方")
}

// 投球的小岬。保留脚下的平地，在岩侧做出面海的弧形看台和石阶。
export function promontory() {
  const g=new Mason()
  const south=offshore[2]
  for(let x=-160;x<=-58;x++) for(let z=108+south;z<=195+south;z++) {
    const dx=x+108,dz=z-147-south,r=Math.hypot(dx/46,dz/36)
    const noise=wave(x/6,z/7,240)
    if(r>1+.067*noise) continue
    const flat=r<.6
    const y=Math.round(16*(1-clamp((r-.65-.09*noise)*2.7)))
    const a=grain(x,z,345)
    for(let h=Math.max(0,y-(flat?1:4));h<y;h++) {
      const top=h===y-1
      let dye:Dye=h<2?"blue":noise<.32?"shade":noise>.71?"sand":"ash"
      if(top && r<.91) dye=a>.55?"fern":a>.17?"moss":"jadeLight"
      if(top && flat && (Math.abs(dx)<4 || Math.abs(dz)<2 || Math.hypot(dx,dz)<10)) dye=a>.6?"cream":"sand"
      g.set(x,h,z,dye)
    }
    if(r>.49 && r<.94 && a<.49) {
      g.set(x,y,z,a>.23?"fern":"jadeLight")
      if(a>.32) g.set(x,y+1,z,a>.46?"lilac":a>.4?"petal":"ivory")
    }
  }
  for(let v=0;v<30;v++) {
    const h=16-Math.max(0,(v-2)*.5),y=Math.ceil(h)-1
    for(let u=-6;u<=6;u++) {
      const x=-108+u,z=south+163+v
      g.box(null,x,y+1,z,x,19,z)
      g.box(Math.abs(u)===6?"sand":"ash",x,Math.max(0,y-3),z,x,y,z)
      g.set(x,y,z,h%1?"half":u%2?"sand":"cream")
      if(Math.abs(u)===6) g.set(x,y+1,z,"brass")
    }
    if(v%8===3) g.lamp(-114,y+1,south+163+v)
  }
  // 这里给接球的人留一小块平地。
  g.box("sand",-104,15,south+159,-97,15,south+164)
  g.box(null,-104,16,south+159,-97,19,south+164)
  return g.finish("ball-island","接球的台阶")
}
