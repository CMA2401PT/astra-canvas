import { clamp, grain, mix, tau, wave } from "@/shared/lib/joinery.ts"
import { portWalk } from "../ascent/path.ts"
import { mist } from "@/shared/lib/sparse-grid.ts"
import { arch, Mason, type Dye } from "./stone.ts"
import { cypress, flowers, tree } from "./trees.ts"

// 从海螺东门到印务所的弯桥。两边的拱脚各自沿桥面的切线走，
// 在花园支路处断开栏杆，给推车留出整个路口。
export function esplanade() {
  const g=new Mason()
  const spans=[43,65,89,114,141,171,201,228,255,279,297]
  for(let i=1;i<spans.length;i++) {
    const a=spans[i-1],b=spans[i]
    const [x,y,z]=portWalk.at(b)
    for(let u=-5;u<=5;u++) for(let v=-5;v<=5;v++) {
      const d=Math.hypot(u,v)
      if(d>=4.9) continue
      for(let h=0;h<y-2;h++) {
        if(d>3.35 && h>=2 && h<y-5) continue
        g.set(x+u,h,z+v,h<2?"deep":h===2?"brass":h<y-5?"ash":"sand")
      }
    }
    const steps=(b-a)*3
    for(const s of [-1,1]) {
      for(let j=0;j<=steps;j++) {
        const t=j/steps
        const [px,py,pz]=portWalk.at(mix(a,b,t),4.11*s)
        const u=2*t-1
        const top=Math.ceil(py)-1
        const h0=top-3-Math.round((1-Math.sqrt(1-u*u))*(top-1))
        for(let h=Math.max(0,h0);h<=top;h++) {
          const key:Dye=h<2?"blue":h===top?"brass":h===h0?"cream":h===h0+1?"saffron":"sand"
          g.set(px,h,pz,key)
        }
        if((s===1 && Math.abs(pz-187)<6.6) || j===steps) continue
        const post=j%6===0
        if(post) g.set(px,top+1,pz,"oak")
        g.set(px,top+2,pz,post?"brass":"bronze")
      }
      const [u,h,v]=portWalk.at(b,4.7*s)
      if(s>0 && Math.abs(v-187)<7) continue
      g.lamp(u,Math.ceil(h),v)
      if(b>80 && b<253) {
        const [fromX,,fromZ]=portWalk.at(b,6.2*s)
        for(let k=0;k<=4;k++) {
          const [fx,,fz]=portWalk.at(b+.5*(k-2),5.4*s)
          flowers(g,Math.round(fx),Math.ceil(h)-1,Math.round(fz),wave(fromX,fromZ,k),true)
        }
      }
    }
  }
  for(const z of [183,191]) arch(g,[-158,0,z],[-123,0,z],11,1,"sand",true)
  for(let x=-164;x<=-123;x++) for(let z=182;z<=192;z++){
    const side=z===182 || z===192
    g.set(x,15,z,side?"cream":z===187?"gold":"sand")
    if(side && x< -128 && x> -154) {
      if(x%2) g.set(x,16,z,"oak")
      g.set(x,17,z,"brass")
      if(x%10===0) g.lamp(x,16,z)
    }
  }
  return g.finish("esplanade","被海风吹弯的引桥")
}

// 低崖由三片向海的坡构成。朝北的一面接一个淡水池，南面的浅槽越过石唇坠入海里。
function track(x:number) {
  const n=-123-x
  return {
    z:187+9*Math.sin(tau*clamp((n-25)/58)),
    h:16+.5*Math.round(40*clamp((n-32)/48)),
  }
}
function pool(x:number,z:number):number {
  return Math.hypot((x+201)/13.5,(z-163)/10.2)+.13*mist(x/6,19,z/6)
}
function watercourse(x:number,z:number):number {
  return Math.abs(x+229+6*Math.sin((z-207)/16)+2.5*Math.sin(z/5.2))
}
function altitude(x:number,z:number):number {
  const rise=(u:number,v:number,a:number,b:number)=>1-Math.hypot((x-u)/a,(z-v)/b)
  const k=Math.max(rise(-196,187,58,62),rise(-211,218,42,43),rise(-172,153,34,28))
  const d=k+.12*mist(x/24,15,z/17)+.064*mist(x/9,55,z/8)+.036*mist(x/3,12,z/3)
  const t=track(x), e=Math.abs(z-t.z)
  const blend=x<=-149 && x>=-222?clamp((16-e)/10)*clamp((x+222)/6)*clamp((-x-149)/4):0
  if(d<=0 && blend<.1) return 0
  const relief=36*clamp(d*2.18)**.68+2.7*mist(x/10,z/12,5)+1.5*mist(x/4,z/4,12)
  let h=mix(Math.max(1,relief),Math.ceil(t.h),blend)
  if(z>184 && x< -212) {
    const bed=clamp((z-184)/8)*clamp((8-watercourse(x,z))/3)
    h=mix(h,Math.min(h,35-Math.max(0,z-211)*.5),bed)
  }
  if(z<=180 && z>=144) h=mix(h,35.5,clamp((1.49-pool(x,z))/.5))
  return Math.floor(h)
}

// 海岸下方用饱和的蓝绿色压暗。台阶、岩层、溪水和花丛都以同一张地表为准。
export function orchard() {
  const g=new Mason()
  const width=158, z0=102, x0=-272
  const table=new Int16Array(width*185)
  const index=(x:number,z:number)=>x-x0+(z-z0)*width
  for(let z=z0;z<z0+185;z++) for(let x=x0;x<x0+width;x++) table[index(x,z)]=altitude(x,z)
  const level=(x:number,z:number)=>table[index(x,z)]
  for(let z=z0+1;z<z0+184;z++) for(let x=x0+1;x<x0+width-1;x++){
    const y=level(x,z)
    const grit=grain(x,z,159)
    const t=track(x), dist=Math.abs(z-t.z)
    const onPath=x>=-219 && x<=-155 && dist<=5.5
    if(!y && !onPath) continue
    const edge=Math.min(level(x+1,z),level(x-1,z),level(x,z-1),level(x,z+1))
    const stream=z>188 && watercourse(x,z)<3.6*clamp((z-188)/9)
    const pond=pool(x,z)<.97
    const meadow=y>9 && edge>y-4
    for(let h=Math.min(y-2,edge);h<y;h++) {
      const vein=mist((x+.28*h)/8,h/6,z/11)+.19*grit
      let dye:Dye=h<2?"deep":h<5?"blue":vein<-.12?"shade":vein<.29?"ash":vein<.55?"shadow":"sand"
      if(meadow && h===y-2) dye="leaf"
      if(meadow && h===y-1) dye=grit<.26?"fern":grit<.93?"moss":"jadeLight"
      if(stream && (h===y-1 || z>209)) dye=h<y-1?grit>.43?"blue":"teal":y-edge>=2?"frost":"pool"
      if(pond && h===y-1) dye=grit<.22?"jade":"pool"
      g.set(x,h,z,dye)
    }
    if(onPath) {
      const h=Math.ceil(t.h)-1
      g.box(null,x,h+1,z,x,41,z)
      g.box("sand",x,Math.min(edge,h),z,x,h-1,z)
      g.set(x,h,z,t.h%1?"half":dist>4.45?"cream":dist<=.5?"brass":grit>.38?"sand":"cream")
    } else if(pond && grit>.93) g.set(x,y,z,grit>.99?"petal":"leaf")
    else if(meadow && !stream && !pond && x< -150 && (x< -162 || Math.abs(z-187)>6)){
      const bed=wave(x/9,z/12,104)+.14*mist(x/5,z,41)
      if(bed<.7 || grit>.37) flowers(g,x,y,z,bed,dist<8)
    }
  }
  // 溪岸在桥头贴住栏杆，石阶的第一格与引桥齐平。
  for(let x=-154;x<=-149;x++) {
    g.box(null,x,16,184,x,28,190)
    g.box("sand",x,15,184,x,15,190)
    g.set(x,15,187,"gold")
  }
  // 一小截木台探向池塘。不让高过眼睛的花挡住水面和对岸的树。
  for(let x=-217;x<=-191;x++) for(let z=153;z<=183;z++){
    if((z>165 && x> -201) || (z<171 && x< -211)) continue
    const h=level(x,z)
    if(h>=31 && pool(x,z)>.96) {
      g.box(null,x,36,z,x,44,z)
      if(h>36) g.set(x,35,z,"moss")
    }
    if(x>=-215 && x<=-207 && z>=171 && z<182){
      g.set(x,35,z,(x===-215 || x===-207)?"brass":z%2?"pear":"oak")
      if(x===-215 || x===-207) {
        if(z%5===1) g.box("walnut",x,32,z,x,36,z)
        g.set(x,37,z,"brass")
      }
    }
  }
  for(const [x,z,h] of [[-171,166,35],[-167,174,26],[-161,206,27],[-189,140,23],
    [-234,175,31],[-237,168,22],[-239,199,28],[-218,224,23],[-203,209,24],[-199,214,31],
    [-224,233,17],[-220,241,15],[-175,221,20],[-213,138,26]]){
    cypress(g,x,level(x,z),z,h)
  }
  for(const [x,z,h,rose] of [[-220,199,39,1],[-185,202,21,0],[-209,146,28,1],
    [-170,144,26,0],[-183,149,21,1],[-212,232,26,1],[-241,187,19,0],[-189,216,18,0]]){
    tree(g,x,level(x,z),z,h,!!rose)
  }
  // 两张带铜扶手的长椅，一张看池塘，一张望向港口。
  for(const x0 of [-213,-195]) {
    const z=Math.round(track(x0).z)+5,h=Math.ceil(track(x0).h)
    for(let u=-4;u<=4;u++){
      const x=x0+u
      g.box("ash",x,h-6,z-1,x,h-1,z+2)
      g.box(null,x,h,z-2,x,h+5,z+1)
      g.box("pear",x,h+1,z-1,x,h+1,z+1)
      g.box("oak",x,h+2,z+1,x,h+3,z+1)
      if(Math.abs(u)===4) {
        g.box("night",x,h,z-1,x,h+2,z-1)
        g.box("night",x,h,z+1,x,h+2,z+1)
        g.box("brass",x,h+2,z-1,x,h+2,z+1)
      }
    }
    g.lamp(x0-6,h,z)
  }
  return g.finish("garden","一座能听见潮声的园子")
}
