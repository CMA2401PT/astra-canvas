import {defineBuilding, type Point, type Sample} from "astra-canvas"
import {camera, clamp, pi, steps, tau, Workshop} from "../../joinery.ts"
import {enamels} from "../../lacquer.ts"

const blooms=[
  ["red","velvet","coral","peach","soft"],
  ["orange","yellow","ember","sun","spark"],
  ["teal","turquoise","lagoon","dew","mintFire"],
  ["rose","pink","lotus","plasma","soft"],
  ["ochre","brass","sun","spark","spark"],
]
// 每朵的亮丝有连续段和断珠段，尾部按行程下垂。外层花瓣是一圈有纵深的双弧。
function powder({params:{colour,kind,span},random,along,distance}: Sample) {
  const tint=blooms[colour],f=along/span
  if(kind===1){
    if(f>.5 && random(3)<.13+.61*(f-.5))return
    if(f<.28)return random(2)<.28?"spark":tint[3]
    return random(4)<.66?tint[2]:tint[4]
  }
  if(kind===2){
    if(random()>.66-(f-.4)*.36)return
    return random(9)<.53?"ember":random(7)<.6?"sun":tint[4]
  }
  if(kind===3){
    if(f>.6&&random()<.12)return
    if(f<.21)return random()<.52?"sun":"spark"
    return distance<1.03?tint[2]:random()<.55?tint[0]:tint[1]
  }
  return random()>.42?tint[4]:tint[3]
}
export default defineBuilding({
  name:"花火 · 千瓣菊、金柳与海棠",namespace:"festival-burst",seed:2027,environment:"ink",
  params:{radius:42,colour:0,form:0},
  normalize:({radius,colour,form})=>({radius:clamp(Math.round(radius),11,54),colour:clamp(Math.round(colour),0,4),form:clamp(Math.round(form),0,2)}),
  palette:{
    ...enamels("red velvet orange yellow teal turquoise rose pink ochre brass"),
    coral:{name:"朱火",color:"#ff352d",glow:.99},peach:{name:"玫红火星",color:"#ff656b",glow:.97},
    soft:{name:"花蕊",color:"#ffe2ca",glow:1},ember:{name:"火树",color:"#ff7734",glow:1},
    sun:{name:"碎金",color:"#ffbb4c",glow:.96},spark:{name:"银星",color:"#fff5b8",glow:1},
    lagoon:{name:"竹青",color:"#12f3cc",glow:.94},dew:{name:"青霜",color:"#84ebff",glow:.99},
    mintFire:{name:"碧火",color:"#d8fffa",glow:1},lotus:{name:"蔷薇",color:"#ff3485",glow:.94},
    plasma:{name:"蕊粉",color:"#ff99c1",glow:.96},
  },
  fills:{powder:{name:"焰芯、断珠和垂尾",preview:"sun",apply:powder}},
  build({params:{radius:r,form,colour},random}){
    const s=new Workshop(),tint=blooms[colour]
    const point=(p:Point):Point=>p.map(Math.round) as unknown as Point
    const curve=(id:string,pts:Point[],w:number,kind:number,ink=colour)=>{
      let span=0
      for(let i=1;i<pts.length;i++){
        const [x,y,z]=pts[i-1],[X,Y,Z]=pts[i]
        span+=Math.hypot(X-x,Y-y,Z-z)
      }
      s.wire(id,"powder",pts,w,false,{kind,span,colour:ink})
    }
    const n=form===0?Math.round(r*.64):form===1?Math.round(r*1.26):Math.round(r*1.03)
    for(let i=0;i<n;i++){
      const id="trail"+i
      const a=tau*i/n+.05*random(id+"arc"),depth=(random(id+"depth")-.5)*1.24
      const radius=r*(.72+.36*random(id+"run"))*Math.sqrt(1-.61*depth*depth)
      const dx=radius*Math.cos(a),dy=radius*Math.sin(a),dz=r*depth
      const fall=form===2?.58:form===0?.19:.135
      const pts=steps(5).map((t):Point=>[dx*t,dy*t*(1+.18*(1-t))-r*fall*t*t,dz*t])
      curve(id,pts,r>34?.81:.72,form===2?2:1)
      const end=point(pts.at(-1)!)
      s.bulb(id+"-pearl",i%4===2?"spark":tint[i%4===0?4:2],end,i%5===0&&r>31?[1.2,1.2,1.2]:[.76,.76,.76])
      if(i%3===1&&r>=24)for(let j=0;j<3;j++){
        const f=1.08+.073*j
        s.bulb(id+"-glitter"+j,j===1?tint[3]:"sun",point([dx*f,dy*f-r*fall*f*f-.36*j*j,dz*f]),[.75,.75,.75])
      }
    }
    if(form===0){
      for(let j=0;j<2;j++){
        const count=j===0?7:5
        for(let i=0;i<count;i++){
          const a=tau*(i+(j===0?.5:.075))/count
          const D=(j?.49:.84)*r*(.9+.1*random("leaf"+j+i))
          for(const sign of [-1,1]){
            const arc=steps(9).map((u):Point=>{
              const t=u*.93+.07,v=Math.sin(t*pi), tip=D*Math.sin(t*1.48)
              const w=sign*(v**.87)*D*(j?.25:.22),z=(j?.44:-.18)*r*t+r*.14*Math.sin(tau*t)
              return [Math.cos(a)*tip-Math.sin(a)*w,Math.sin(a)*tip+Math.cos(a)*w-D*.117*t*t,z]
            })
            curve("petal"+j+"."+i+"."+sign,arc,Math.max(1.13,D*.048),3)
          }
        }
      }
    }
    for(let i=0;i<18;i++){
      const a=2.39996323*i,D=(.16+.11*random("c"+i))*r,w=2*i/18-1
      const v=Math.sqrt(1-w*w)
      curve("core"+i,[[0,0,0],[Math.cos(a)*D*v,Math.sin(a)*D*v,D*w]],.82,1,4)
    }
    if(r>23){
      for(let j=0;j<(form===2?8:5);j++){
        const dx=(random("tail"+j)-.5)*r*1.7,dz=(random("z"+j)-.5)*r*1.23
        curve("willow"+j,steps(7).map((t):Point=>[dx*t,-r*(.32*t+(.6+.46*random("drop"+j))*t*t),dz*t]),.68,2)
      }
    }
    s.bulb("ignition","spark",[0,0,0],[r*.075,r*.075,r*.075])
    return s.parts
  },
  cameras:[camera("fire","繁花",[0,-12,153],[0,-7,0],46),camera("dive","倾泻",[56,14,135],[0,-9,0],52)],
})
