import { defineBuilding, type Palette, type Point, type Sample } from "astra-canvas"
import { Joinery, clamp, grain, lens, mix, swatch, wave } from "../craft.ts"

export const sunAt: Point = [185,615,-70]
export const slope = .225
const sky: Palette = {}
const colors = [
  "#050e1e", "#081937", "#0e2e57", "#144776", "#2e689d", "#5b91ad", "#85abc1",
  "#a6b9cd", "#cbcbcf", "#f1d5bc", "#ffd8a1", "#ffcf78", "#ffebaf","#fff9d8"
]
const earth = ["#07132e","#102247","#263c71","#3d6195","#7896bf","#a9becd","#f3d9c4","#ffcf96"]
function ramp(id:string, title:string, colors:string[], glow:number) {
  for(let j=0;j<(colors.length-1)*5;j++){
    const n=Math.floor(j/5), f=(j%5)/5
    const value=(i:number,k:number)=>parseInt(colors[i].slice(k,k+2),16)
    const hex=[1,3,5].map(k=>Math.round(mix(value(n,k),value(n+1,k),f)).toString(16).padStart(2,"0")).join("")
    sky[id+j]=swatch(title+j,"#"+hex,0,undefined,glow)
  }
  return (v:number,t:number) => id+clamp(Math.floor(v*5+t),0,5*(colors.length-1)-1)
}
const air=ramp("air","曙色 ",colors,.38)
const blue=ramp("earth","弧面 ",earth,.39)
const norm=Math.sqrt(1+slope**2)
const h0 = sunAt[1]-slope*sunAt[2]

// Two perpendicular cycloramas. In the visitor's plane, the transit of the Sun is
// seen above a near limb; in the large elevation, the same ball sits in the amber sky.
function lightCone(x:number, h:number, seed:number, t:number,front:boolean) {
  const q=x/(front?1.08:1.5)
  const r=Math.sqrt(q*q+h*h)
  const a=Math.atan2(h,q)
  const streak=.42*Math.pow(Math.abs(Math.sin(a*23.2+.58*Math.cos(a*51))),8)
    +.25*Math.pow(Math.abs(Math.cos(a*61)),20)
  const aureole=clamp(1-r/205)
  const star=grain(Math.floor(x*2),Math.floor(h*3),seed)
  if (h>28 && r>95 && t>.989 && star>.87) return star>.985?"spark":"star"
  let luminance=1.2 + 5.7*Math.exp(-Math.abs(h)/77) + 4.1*aureole**1.6 + 2.55*streak*aureole
  if(h<0 && front){
    // Long discontinuous atmospheric shelves. The arc of light is brightest over the sun.
    luminance+=clamp(-h/95)*2.7
    const cover=wave(x*.024,h*.15,84)+.56*wave(x*.064,h*.42,9)+.21*wave(x*.22,h*.6,34)
    const shelf=clamp(1-(Math.abs(h+16))/53)
    if(cover>.92) luminance+=shelf*(cover>.99?.97:-.65)
    const under=clamp((-h-178)/136)
    const haze=clamp((-h-391)/283)
    // Sunlight filtered through the rain. The low harbour keeps a blue hour.
    luminance+=under*(1.42+1.2*clamp((x+424)/474))-haze*4.26
    if (h < -527 && star>.996 && t>.84) return "star"
    if (h < -647) luminance-=.85*clamp((-h-647)/86)
  } else if (!front) {
    luminance+=.45+2.7*Math.exp(-Math.abs(h)/28)
  }
  return air(luminance,t*.68)
}
function backdrop({local:[x,y,z],seed,random}:Sample) {
  const h=(y-slope*z-h0)/norm+.00013*(x-168)**2
  const t=random(1)
  // Ease the two outer wings into the dark Studio environment on a wide display.
  if(Math.abs(x)>292 && (Math.abs(x)-292)/64>t) return
  return lightCone(x-185,h,seed,t,true)
}
function distant(sample:Sample){
  const {local:[,y,z],seed,random}=sample
  // The two sides of this fold share the same tangent and the same horizon.
  // Folding it close behind the solar sphere keeps the glare at the sun from
  // both the instrument deck and the low gallery.
  if(y<493 && z>45)return
  if(y<530 && z>135)return
  if(z>191)return backdrop(sample)
  const dy=(y-608.0)/norm+.00013*(z+53)**2
  return lightCone(z+70,dy,seed,random(9),true)
}
function planet(z:number,d:number,seed:number,t:number) {
  const a=Math.exp(-d/6)
  const v=wave(z*.055,d*.23,seed)+wave(z*.131,d*.33,9753)*.38
  const b=wave(z*.117+.6*v,d*.59+v,483)+wave(z*.35,1.5*d,10)*.4
  if (d<1.3) return air(10.5+1.7*Math.cos(.039*(z+43)),t)
  if(d<2.6) return "horizon"
  if(v<.8 && v>.4 && b>.74 && d>9 && (t>.54 || b>1.06))
    return t>.95?"torch":"lights"
  const contour=clamp((b-.67)*2)*clamp((v-.62)*4)
  return blue(1.06+1.6*v+contour*2.45+3.4*a+1.32*Math.exp(-d/34),t)
}
function limb({local:[,y,z],seed,random}:Sample) {
  // Edge-on to the portrait camera. The shorter throw keeps all three sunrise
  // rays below the limb and both cabin seats well above it.
  const scale=50/108
  const u=(z+24)/scale+23
  const depth= (619.62-y)/scale-2.52-.168*u-.0021*u*u
  if(depth<0) return
  if((z+34)**2/40**2 + (y-616)**2/18**2>1.07) return
  return planet(u-47,depth,seed,random(1))
}
export default defineBuilding({
  name:"比日落更快 · 晨昏线",namespace:"voyage-light",environment:"ink",
  params:{sky:1, limb:1},
  palette:{...sky,brass:swatch("黄铜托臂","#ce8946",.22,"metal"),spark:swatch("一点白","#ffefdd",0,undefined,.88),star:swatch("远星","#91c7ea",0,undefined,.55),
    torch:swatch("地上万灯","#ffce6e",0,undefined,.9), lights:swatch("城郭","#e49f58",0,undefined,.67),
    white:swatch("日面","#fffcd5",0,undefined,1), edge:swatch("光球层","#ffdd77",0,undefined,1),
    horizon:swatch("大气边界","#97e7ff",0,undefined,.78)
  },
  fills:{
    west:{name:"海平线",preview:"air3",apply:backdrop},
    east:{name:"地平线",preview:"air4",apply:distant},
    lower:{name:"舷窗外的地球弧面",preview:"earth10",apply:limb},
    sphere:{name:"第一次日出",preview:"white",apply:({local:[x,y,z]})=>{
      const r=Math.hypot(x-sunAt[0],y-sunAt[1],z-sunAt[2])
      return r>25.97?"edge":"white"
    }}
  },
  build({params}){
    const j=new Joinery()
    if(params.sky){
      j.box("morning","west",[0,201,-300.5],[712,818,1])
      j.box("skylight","west",[0,700,-101.5],[712,414,1])
      j.box("rainband","west",[0,454,-101.5],[712,78,1])
      if (params.sky<1.5) j.box("sky-east","east",[216.5,658,47],[1,498,296])
    }
    // The small planetary model is part of the cabin, even without the backdrops.
    if (params.limb) {
        j.box("globe","lower",[8.5,611,-34],[1,28,84])
        j.line("bracket","brass",[[-28,612,-39],[-18,607,-42],[8.5,602,-39]],.91)
        j.line("mast","brass",[[8.5,601,-33],[8.5,596,-33],[8.5,597,-14],[8.5,602,-6]],.93)
        j.line("bow","brass",Array.from({length:53},(_,i):Point=>{
          const a=(i/52)*Math.PI
          return [8.5,616-18.1*Math.sin(a),-34-40*Math.cos(a)]
        }),1.05)
    }
    j.oval("sun","sphere",sunAt,[26,26,26])
    return j.parts
  },
  cameras:[
    lens("earth","窗外的晨线",[-41.5,619.62,-24.5], [185,586,-18],52),
    lens("dawn","大气边缘",[22,508,67],sunAt,36),
  ]
})
