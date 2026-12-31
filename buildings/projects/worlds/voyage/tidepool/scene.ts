import { defineBuilding, type Fill, type Palette } from "astra-canvas"
import { Joinery, lens, swatch, clamp, wave, grain, tau, paints } from "../craft.ts"

// The tips do not repeat at the circumference. A visitor can return to an exact crest by seed.
const ocean = ["#071331","#0d2246","#0b2c55","#123863","#1e4478","#205591","#2d6bad","#4288bd","#75b7d3","#acdbe9"]
const water:Palette = Object.fromEntries(ocean.map((c,i)=>["indigo"+i,swatch("蓝潮 "+i,c,.16,"water")]))
const paint:Fill = {
  name:"随机之海 · 港口倒影",preview:"indigo4",
  apply({local:[x,y,z],seed,random}){
    const r = Math.hypot(x/267,z/244)
    if(r>1.07) return
    const rim = clamp((r-.894)/.12)
    const disintegrate = r+.025*(wave(.09*x,.09*z,seed)-.5)+.035*(random(2)-.5)
    if(disintegrate>1.001) return
    if (y < -1) {
      if(y < -1.45-1.8*rim && r<.972) return
      if(y < -3-rim*7*random(6)) return
      return rim>.95 && random(3)>.88?"azure":"indigo"+Math.floor(3*random())
    }
    const t=wave(x/31,z/5,seed)
    const ripple=wave(x/9,z*1.12,seed+327)
    const mark=wave(x/17+2*t,z*.56,seed+19)
    const distance = Math.hypot((x-9)/185,(z+33)/113)
    const wake=clamp(1-(distance-1.16)*2.2)
    const nearShell=clamp(1-(Math.hypot(x+187,z-98)-39)*.07)
    const quay=clamp(1-Math.abs(x-127)/97)*clamp(1-(z-47)/141)
    const streak=Math.sin(x*.23+2*t)+Math.cos(x*.14+t*2)
    if (z>37 && ((x>0 && (quay>.1 || wake>.5)) || nearShell>.1)
       && mark + .23*ripple + .35*quay + .27*nearShell + .05*streak > 1.22) {
      return random(8)>.88?"flame":random(9)>.42?"gold":"honey"
    }
    if (rim>.14 && random(7)<rim**3*.36) return random(11)>.6?"azure":"spark"
    if (ripple>.88 && t>.69 && random(9)>.75) return "azure"
    const k=Math.floor(.15 + 2.3*t + 2.2*ripple + mark*1.1 + rim*3 + wake*1.2 + nearShell*1.8 + (ripple>.72?1:0))
    return "indigo"+clamp(k,0,9)
  }
}
export default defineBuilding({
 name:"随机之海 · 未取名的浪",namespace:"voyage-water",environment:"ink",seed:240,
 palette:{...water,...paints("gold","flame","azure"),honey:swatch("灯影","#b67451",.14,"water"),spark:swatch("夜光藻","#3295ed",.07,undefined,.5)},
 fills:{tides:paint},
 build({seed,random}){
   const j=new Joinery()
   j.box("sea","tides",[0,-5,0],[556,10,504])
   for(let i=0;i<870;i++){
     const t=tau*random("az-"+i),e=random("out-"+i),c=random("color-"+i)
     const r=.962+e*.095
     const pos=[Math.cos(t)*267*r,(random("up-"+i)-.36)*((1-e)*16+43*e**2),Math.sin(t)*244*r] as const
     const k=grain(i,3,seed), side=k>.937?3:k>.59?1.85:1.05
     j.box("salt-"+i,c>.78?"azure":c>.44?"spark":"indigo"+(1+i%7),pos,[side,side,side])
   }
   return j.parts
 },
 cameras:[lens("water","海床",[120,210,497],[0,0,0],40,400)]
})
