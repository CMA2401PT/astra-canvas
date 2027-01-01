import type { Point } from "astra-canvas"
import { Joinery, grain, seq } from "@/shared/lib/joinery.ts"
import { Mason, type Dye } from "../harbor/stone.ts"

function radius(x:number):number {
  const d=Math.max(0,Math.abs(x+64)-38)
  return Math.round(41-38*(d/20)**2)
}

export function hull(){
  const g=new Mason()
  for(let x=-121;x<=-7;x++) {
    const w=radius(x), foot=875+11*((x+64)/58)**2
    for(let v=-w;v<=w;v++) {
      const t=Math.abs(v/w), z=v-25
      const h=Math.round(foot+(891-foot)*Math.pow(t,2.73))
      g.set(x,891,z,Math.abs(v)%8?"oak":"pear")
      const rib=(x+120)%7===0 || Math.abs(v)<2
      g.set(x,h,z,rib?"bronze":t<.41?"night":t<.67?"deep":t<.74?"brass":"oak")
      if(rib) g.set(x,h-1,z,Math.abs(v)%6===2?"brass":"walnut")
      if(t>.7 || x<-116 || x>-11) g.set(x,h+1,z,"walnut")
      if(Math.abs(v)>=w-1) {
        g.set(x,892,z,"copper")
        g.set(x,893,z,"walnut")
        g.set(x,894,z,"gold")
      }
    }
    for(const s of [-1,1]) {
      const z=-25+s*(w-1)
      if(x%5===0) g.box("walnut",x,894,z,x,897,z)
      if(x%17===0) g.set(x,897,z,"honey")
      g.set(x,896,z,"brass")
      if(x%4===0) {
        g.thread("bronze",[x,891,z],[x,886,z-2*s],[x,881,-25+(w-10)*s],[x,878,-25+(w-17)*s])
        g.set(x,887,z-s,"brass")
      }
    }
  }
  // 船尾和天梯在同一层。穿过两排书柜之后，十六块半阶抵达窗前的双人座。
  for(let x=-150;x<=-68;x++) {
    const rise=Math.min(8,Math.max(0,(x+89)*.5))
    const h=898+rise
    const w=x< -116?8:x< -90?13:x< -72?6:11
    for(let u=-w;u<=w;u++) {
      const top=Math.ceil(h)-1
      const z=u-25
      const rail=Math.abs(u)===w
      const rug=x> -107 && Math.abs(u)<4
      const col:Dye=rail?"brass":rug?u===-3 || u===3?"brass":"wine":u%3?"oak":"pear"
      g.set(x,top,z,h%1?"woodHalf":col)
      g.set(x,top-1,z,rail?"bronze":"walnut")
      if(rail && x< -76) {
        if(x%3===0) g.box("oak",x,top,z,x,top+3,z)
        g.set(x,top+2,z,"brass")
      }
    }
    if(x%10===0) g.box("bronze",x-1,893,-30,x+1,h-2,-29)
  }
  g.box("deep",-73,905,-33,-68,905,-17)
  g.box("wine",-72,905,-27,-69,905,-21)
  g.set(-70,905,-25,"gold")
  g.set(-70,905,-24,"frost")
  g.box("brass",-68,905,-34,-68,905,-16)
  g.box("oak",-68,895,-33,-68,904,-17)
  for(const s of [-1,1]) {
    g.box("pear",-115,892,-25+15*s,-91,897,-24+15*s)
    const z=-25+15*s
    for(let a=0;a<=11;a++) {
      const h=897-Math.floor((a+1)/2)
      g.box(a%2?"woodHalf":"pear",-111,h,z+a*s,-106,h,z+a*s)
    }
  }
  // 书柜兼作前甲板承重梁，侧廊下可走到装订板的背面。
  for(const s of [-1,1]){
    const z=-25+16*s
    g.box("book",-104,893,z,-81,904,z+1)
    for(let x=-106;x<=-80;x+=6) g.box("walnut",x,892,z-1,x,905,z+2)
    for(let h=892;h<907;h+=4) g.box("oak",-106,h,z-1,-80,h,z+2)
    for(const x of [-104,-86]) g.lamp(x,905,z)
  }
  return g.finish("deck","杯底下的另一片海")
}

// 两扇侧窗沿船舷排开，右边整扇朝海，左半的灯光透过十字格。
export function walls(){
  const g=new Mason()
  for(const s of [-1,1]) {
    const z=-25+34*s
    for(let x=-108;x<=-18;x++) {
      for(let y=892;y<=925;y++) {
        const k=(x+108)%15
        const mullion=k===0 || k===1
        const rim=mullion || y<898 || y>=922
        if(!rim && x>-61) continue
        let dye:Dye=mullion || y===896 || y>=922?"walnut":"oak"
        if(!rim) dye=k===8 || y===913 || y===918?"bronze":y<900?"pear":y>=919 || y===901?"honey":"dusk"
        g.set(x,y,z,dye)
        if(mullion) g.set(x,y,z+s,y===899 || y===920?"brass":"oak")
      }
      if(x%5===1) g.box("copper",x,892,z,x,897,z+1)
      for(const y of [897,921,925]) g.set(x,y,z+s,y===921?"brass":"copper")
      g.set(x,898,z+2*s,"brass")
    }
    for(let x=-108;x<=-18;x+=15) {
      g.box("bronze",x-1,892,z-1,x+1,925,z+1)
      g.box("brass",x-1,898,z-1,x+1,899,z+1)
      g.box("copper",x-1,919,z-1,x+1,920,z+1)
      g.thread("brass",[x,913,z+2*s],[x+4,918,z+2*s],[x+10,921,z+2*s],[x+14,920,z+2*s])
      g.thread("walnut",[x,913,z+s],[x,926,z+9*s])
    }
    for(let y=892;y<=925;y++) for(let v=0;v<=34;v++) {
      const z=-25+s*v
      if(v>5 || y>912) {
        const lit=Math.abs(v-20)<=8 && y>901 && y<918
        g.set(-108,y,z,lit?y===911 || v===20?"bronze":"dusk":v%6===0?"walnut":"oak")
      }
      if(y<=896 || y>=924 || v>=33) g.set(-18,y,z,y===896 || y===924?"brass":"walnut")
    }
    for(const u of [6,32]) g.box("bronze",-110,892,-26+s*u,-107,925,-24+s*u)
    g.lamp(-110,904,-25+s*7)
    for(let v=10;v<=32;v+=5) {
      for(let k=0;k<5;k++) g.set(-109,914+k,-25+s*v,k===4?"brass":"honey")
    }
  }
  for(const x of [-106,-92,-79,-63,-48,-34,-19]) {
    g.box("walnut",x-1,923,-60,x+1,925,10)
    g.box("brass",x,922,-60,x,922,10)
    if(x< -44) for(const z of [-48,-3]) {
      g.box("bronze",x,915,z,x,923,z)
      g.lamp(x,909,z,true)
    }
  }
  // 靠船舷的红帘挽成两束。海港一侧能望见船舱里的灯。
  for(const edge of [-62,-18]) {
    for(let i=0;i<13;i++) for(let y=898;y<=922;y++) {
      const t=(y-906)/16, v=(i*.46+.021*i*(y-905)*t)*Math.sign(-39-edge)
      const x=edge+v
      g.set(x,y,10+1.33*Math.sin(i*1.9),Math.abs(y-905)<1.8?"brass":i%3===0?"scarlet":i%3===1?"rose":"wine")
    }
  }
  return g.finish("cabin","帘子是收起的帆")
}

export function roof(){
  const g=new Mason()
  // 低处稍稍反翘的铜瓦，屋脊和排水槽都向船头延伸。
  for(let x=-116;x<=-11;x++) for(let v=-43;v<=43;v++) {
    const a=Math.abs(v)/43
    const h=Math.round(943-23*a+6*a**4+3*Math.pow((x+63)/53,6))
    const z=-25+v
    const verge=x===-116 || x===-11 || Math.abs(v)===43
    const rib=x%12===0 || verge
    const tile=grain(x,v,56)
    let color:Dye=tile>.63?"deep":tile>.26?"indigo":"blue"
    if(v===0 || Math.abs(v)===1) color="brass"
    else if(rib) color="copper"
    else if(v%9===0) color="teal"
    g.set(x,h,z,color)
    g.set(x,h-1,z,rib?"brass":"walnut")
    if(rib) g.set(x,h+1,z,"brass")
    if(x===-108 || x===-18) {
      for(let y=924;y<h;y++) {
        const dist=Math.hypot(v,y-931)
        g.set(x,y,z,dist<5?Math.abs(v)<1 || y===931?"walnut":"honey":dist<6.4?"brass":v%6===0?"bronze":"oak")
      }
    }
  }
  for(const x of [-97,-72,-46,-24]) {
    for(let u=-6;u<=6;u++) for(let z=0;z<=12;z++) {
      const h=939-Math.abs(u)
      g.set(x+u,h,z,z===12?"brass":u===0?"gold":"copper")
      if(z<10) continue
      for(let y=928;y<h;y++) g.set(x+u,y,z,Math.abs(u)<4 && u!==0 && y>929 && y<935?"honey":"walnut")
    }
  }
  return g.finish("roof","顶上有四扇听雨的窗")
}

export function sails(j:Joinery){
  // 四片风帆离开屋面；夕阳下每副帆骨都有一根镶金的下弦。
  for(const side of [-1,1]) {
    const z=-25+side*20
    j.line("mast-"+side,"walnut",[[-60,925,z],[-64,982,z]],1.69)
    j.line("high-"+side,"brass",[[-99,924,z],[-64,981,z],[-24,936,z]],.8)
    j.line("shore-"+side,"copper",[[-115,921,z],[-85,958,z],[-64,933,z]],1.15)
    j.oval("light-"+side,"honey",[-64,983,z],[1.66,2.04,1.95])
  }
  for(let k=0;k<3;k++) {
    const g=j.group("sheet-"+k)
    const point=(u:number,v:number):Point=>[
      -68-8.1*k+u*42+3*Math.sin(v*Math.PI),940.7+13.2*k+10.4*(1-u)+Math.sin(v*Math.PI)*1.83,-25+(v-.5)*(61-7*k),
    ]
    for(let n=0;n<12;n++) {
      const curve=(v:number)=>seq(15,t=>point(v,t))
      g.strip("silk-"+n,n%6===0?"saffron":"ivory",curve(n/12),curve((n+1)/12))
      if(n%4===0) g.line("rib-"+n,"copper",curve(n/12))
    }
    for(const v of [0,1]) {
      g.line("edge-"+v,"brass",[point(0,v),point(1,v)],1.14)
      g.line("rope-"+v,"bronze",[point(.05,v),[-64,982,-25+20*(2*v-1)],point(.94,v)])
    }
  }
}
