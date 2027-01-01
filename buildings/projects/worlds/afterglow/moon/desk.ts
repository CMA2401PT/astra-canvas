import type { Point } from "astra-canvas"
import { grain, Joinery, seq, tau } from "@/shared/lib/joinery.ts"
import { Mason, type Dye } from "../harbor/stone.ts"
import { lamp, lantern, blue } from "./seats.ts"

// 桌面正对晨昏线。杯沿只厚一格，杯底的一圈细金线在光线低的时候才看得清。
function cup(g:Mason,x:number,z:number,s:number,r:number) {
  const glaze:Dye=s<0?"ivory":"sea"
  for(let u=-6;u<=6;u++) for(let v=-6;v<=6;v++) {
    const rad=Math.hypot(u,v)
    if(rad<r+1.28) g.set(x+u,897,z+v,rad<r+.52?"cream":"saffron")
    for(let h=0;h<=4;h++) {
      const a=r-.9+.207*h
      if(rad>a+.5) continue
      const color:Dye=h===4?"saffron":h===0?"brass":glaze
      if(rad>a-.63 || h<1) g.set(x+u,898+h,z+v,color)
      else if(h===3) g.set(x+u,898+h,z+v,grain(u,v,s)>.87?"pear":"walnut")
    }
  }
  g.thread(glaze,[x,901,z+r*s],[x,902,z+(r+1.87)*s],[x,901,z+(r+2.76)*s],
    [x,899,z+(r+2.61)*s],[x,898,z+(r+.92)*s],[x,899,z+(r-.46)*s])
  g.set(x,900,z+(r+2.46)*s,"brass")
}

export function writingDesk() {
  const g=new Mason()
  for(let x=-56;x<=-20;x++) for(let z=-55;z<=5;z++) {
    const rim=x===-56 || z===-55 || z===5
    const border=x===-53 || x===-22 || z===-53 || z===3
    const broad=grain(Math.floor((z+56)/5),0,71)
    g.set(x,896,z,border?"brass":rim?"walnut":broad>.61?"oak":"pear")
    if(rim || z%10===0) g.set(x,895,z,"walnut")
    if(x>=-47 && x<=-31 && z>=-48 && z<=-28) {
      const shade=z===-45 || z===-43 || z===-31
      g.set(x,896,z,shade?"rose":"cream")
    }
    if(x>=-52 && x<=-48 && z>=-48 && z<=-28 && grain(x,z,24)>.57) {
      g.set(x,896,z,"saffron")
    }
  }
  for(const x of [-54,-23]) for(const z of [-52,2]) g.box("walnut",x-1,892,z-1,x+1,895,z+1)
  cup(g,-35,-41,-1,3.5)
  cup(g,-39,-32,1,3.03)

  // 风铃在远星与左座的连线上。铜片两边都不放玻璃，以免多一层折射。
  g.box("brass",-32,918,-14,-32,924,-14)
  g.box("brass",-34,918,-16,-30,918,-12)
  g.box("bronze",-33,919,-15,-31,919,-13)
  g.set(-32,920,-14,"gold")
  for(const [dx,dz,end] of [[-1,-2,913],[1,-1,915],[1,1,913],[0,2,912]]) {
    g.box("brass",-32+dx,end,-14+dz,-32+dx,917,-14+dz)
    g.set(-32+dx,end,-14+dz,"gold")
  }
  g.box("bronze",-32,912,-14,-32,917,-14)
  g.box("teal",-32,910,-14,-32,911,-14)
  g.set(-32,912,-14,"gold")
  g.box("scarlet",-32,906,-14,-32,909,-14)
  g.set(-32,905,-14,"brass")

  // 靠在书柜上的帘子下宽上窄，金绳压出一道腰线。
  for(const sign of [-1,1]) {
    for(let h=895;h<=924;h++) {
      const u=Math.abs(h-906)/17
      for(let k=0;k<=28;k++) {
        const z=-25+sign*(31-k*(.26+.16*u**1.96))
        const x=-24.7+2.4*Math.sin(k*.83+u*u)
        const tie=h>=905 && h<=907
        g.set(x,h,z,tie?k%2?"brass":"gold":k%6<=1?"wine":k%6<=3?"rose":"scarlet")
        if(k<24) g.set(x+.9,h,z,tie?"copper":"wine")
      }
    }
    const z=-25+sign*31
    g.box("oak",-48,895,z-1,-26,896,z+1)
    for(let i=0;i<10;i++) {
      const x=-26-2*i
      const h=900+Math.floor(8*grain(i,sign,144))
      g.box((["deep","wine","teal","book","indigo"] as Dye[])[i%5],x-1,897,z-1,x,h,z+1)
      for(const y of [h-1,899]) g.set(x,y,z-sign,"brass")
    }
    g.lamp(-32,910,z-sign*2,true)
  }
  return g.finish("desk","给你留的杯子")
}

export function lampwork(j:Joinery){
  const gold=j.group("sun",{translate:lamp})
  gold.cylinder("base","walnut",[0,-5.12,0],4.7,1.36)
  gold.cylinder("shoe","brass",[0,-4.4,0],3.2,1.18,2.5)
  gold.oval("flame","honey",[0,0,0],[3.56,3.56,3.56])
  gold.oval("heart","beam",[-1.12,1.23,-1.11],[2.47,2.13,2.19])
  for(const [i,phase] of [0,.31,1.79].entries()) {
    const ring=seq(48,t=>{
      const theta=t*tau
      const u=5.69*Math.cos(theta),v=5.69*Math.sin(theta)
      return [-u*Math.sin(phase),v*.929+u*.33,u*Math.cos(phase)-v*.13] as Point
    })
    gold.line("circle-"+i,i===1?"copper":"brass",ring,i?0:.82)
  }
  gold.line("ecliptic","bronze",seq(48,t=>[5*Math.cos(tau*t),1.6*Math.cos(tau*t)-1.81*Math.sin(tau*t),5*Math.sin(tau*t)]))
  gold.oval("tip","gold",[0,5.96,-.6],[1.27,1.28,1.25])
  for(const [i,x] of [-35,-39].entries()) {
    const a=i===0?-41:-32
    j.line("steam-"+i,"wisp",seq(24,t=>[x+Math.sin(t*6.51),903+t*8.5,a+1.46*Math.sin(t*6.7)+1.3*t]))
  }
  const light=j.group("lantern",{translate:lantern})
  light.line("arm","walnut",[[-21,17,-9],[-1.5,17.2,0],[2,15.6,0]],1.36)
  light.line("arm-rest","brass",[[-15,11,-7],[-1,17,0]],.88)
  light.line("chain","bronze",[[0,16,0],[0,4,0]])
  light.cylinder("roof","bronze",[0,5.75,0],4.83,4.58,1.58)
  light.cylinder("rim","brass",[0,3.94,0],4.8,1.73)
  light.cylinder("heart","beam",[0,0,0],3.63,6.52)
  light.cylinder("base","bronze",[0,-4.15,0],3.1,2.1,4.5)
  light.oval("bead","gold",[0,-5.94,0],[1.72,1.97,1.72])
  for(let i=0;i<6;i++) {
    const t=tau*i/6+.51, r=3.9
    light.line("bronze-"+i,"brass",[[r*Math.sin(t),4,r*Math.cos(t)],[r*Math.sin(t),-4,r*Math.cos(t)]],.77)
  }
  const star=j.group("star",{translate:blue})
  star.box("vertical","starlight",[0,0,0],[1,4.42,1])
  star.box("cross","starlight",[0,0,0],[1,1,2.25])
  star.oval("heart","star",[0,0,0],[.83,.83,.83])
}
