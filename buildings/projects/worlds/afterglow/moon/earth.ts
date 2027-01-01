import { grain, wave } from "@/shared/lib/joinery.ts"
import { Mason, type Dye } from "../harbor/stone.ts"

// 弯曲的星图嵌在船首伸出的铜框里。地平线贴着太阳下缘，舷窗和上方屋檐会遮去两头的支架。
export function horizon() {
  const g=new Mason()
  for(let i=0; i<=344; i++) {
    const v=i/344, phi=(v-.5)*1.68-.16
    const x=-69.5+95*Math.cos(phi), z=-24.5+95*Math.sin(phi)
    const u=(z+41.5)
    const top=904.8-u*.128-.00194*u*u
    const base=885.5+.0034*(z+27)**2
    if(base>top) continue
    for(let y=Math.ceil(base);y<top;y++) {
      const below=top-y
      const curl=wave(z*.032,y*.12,71)*5.6
      const eddy=wave(z*.083+curl*.53,y*.247,57)
      const land=wave((z+curl)*.031,y*.073,43)+eddy*.46
      const cloud=wave(z*.079,y*.169+curl*.47,17)+wave(z*.187,y*.337,26)*.45
      const city=grain(Math.floor(z),y,64)
      let col:Dye=land>.92?"deep":land>.69?"indigo":"night"
      if(eddy>.77) col=land>.96?"teal":"blue"
      if(cloud>.92) col=cloud>1.16?"silver":"shadow"
      if(land>.81 && land<1.08 && cloud<.86 && city>.57) col=city>.88?"honey":"dusk"
      if(below<3.68) col=cloud>.87?"silver":"blue"
      if(below<1.87) col="frost"
      if(below<1.06) col=Math.abs(u)<16?"gold":"star"
      g.set(x,y,z,col)
    }
    g.set(x,Math.ceil(base)-1,z,"bronze")
    g.set(x,Math.ceil(base)-2,z,"brass")
    g.set(x+1,Math.ceil(base)-1,z,"brass")
    if(i%28===0) g.set(x+1,Math.ceil(base)-1,z,"beam")
  }
  for(const z of [-48,-27,-12]) {
    const dx=Math.sqrt(95**2-(z+24.5)**2)
    const x=-69.5+dx, h=884+.0034*(z+27)**2
    g.thread("bronze",[-33,878,z],[-13,881,z],[x-2,h,z],[x,h+1,z])
    g.thread("brass",[-20,888,z],[-8,883,z],[x,h,z])
  }
  return g.finish("limb","舷窗外的晨昏线")
}
