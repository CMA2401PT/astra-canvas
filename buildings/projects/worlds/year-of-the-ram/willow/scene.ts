import {defineBuilding,type Point,type Sample} from "astra-canvas"
import {Workshop,clamp,camera,tau} from "../joinery.ts"
import {enamels} from "../lacquer.ts"

function cloudlet({uvw:[u,v,w],random,params:{type,lit}}:Sample){
  const d=(2*u-1)**2+(2*v-1)**2+(2*w-1)**2
  const edge=d>.76
  if(edge&&random(2)<.21)return
  const c=random(3)+.6*(v-.5)
  if(type===2)return c<.68?"leaves":c<.96?"leaf":"spring"
  if(type===1)return c<.22?"leaf":c<.86?"spring":"orchard"
  if(lit&&v<.43&&random(4)<.057)return random()<.87?"glow":"lamp"
  if(c<.078)return "rose"
  if(c<.68)return "flowers"
  if(c<.79)return "pink"
  return edge?"flowers":"blush"
}
const tip=(a:number,r:number,y:number): Point=>[Math.cos(a)*r,y,Math.sin(a)*r]
const grid=([x,y,z]:Point):Point=>[Math.round(x),Math.round(y),Math.round(z)]
export default defineBuilding({
  name:"一树灯花 · 红梅、垂柳与山松",namespace:"riverside-boughs",environment:"ink",seed:2299,
  params:{height:18,width:22,type:0,lights:1},
  normalize:({height,width,type,lights})=>({height:clamp(Math.round(height),8,36),width:clamp(Math.round(width),9,40),
    type:clamp(Math.floor(type),0,2),lights:+!!lights}),
  palette:enamels("leaves leaf spring orchard pine bark glow lamp rose flowers pink blush brass cord rail red velvet knot"),
  fills:{canopy:{name:"疏密花云",preview:"flowers",apply:cloudlet}},
  build({params:{height:h,width:w,type,lights:lit},random}){
    const s=new Workshop()
    const lean=tau*random("lean"),layer=type===2
    const grain=layer?"pine":"bark"
    const t0:Point=[0,0,0],t1=tip(lean,.056*w,.23*h),t2=tip(lean+1.5,.094*w,.4*h),tipTop=tip(lean+2.2,.109*w,.86*h)
    s.wire("bole",grain,[[0,-1,0],t0,t1,t2],Math.max(.92,w*.062),true)
    s.wire("leader",grain,[t2,tip(lean+3,.17*w,.62*h),tipTop],Math.max(.81,w*.042),true)
    if(h>=15)for(let i=0;i<3;i++){
      const a=lean+i*tau/3
      s.wire("root"+i,grain,[t1,tip(a,.071*w,1.36),tip(a,.145*w,-.5)],.83)
    }
    const n=layer?6:h>21?7:5
    for(let i=0;i<n;i++){
      const id="arm-"+i
      const a=lean+2.39996*i+.36*(random(id)-.5)
      const u=i/n, branch=i===0?t1:i<3?t2:tip(lean+3,.14*w,.58*h)
      const y=(.49+.42*u+.09*(random(id+"lift")-.5))*h
      const D=(.394+.086*random(id+"reach")-.216*u**2)*w
      const p=tip(a,D,y),knuckle=tip(a+.2,D*.71,y-.11*h)
      s.wire(id,grain,[branch,knuckle,p],Math.max(.78,.036*w),false)
      const r=(.151+.047*random(id+"width"))*w*(layer?1.05:1)
      const b=Math.max(1.24,(layer?.32:.58)*r)
      s.bulb(id+"-flowers","canopy",p,[r,b,.85*r],{type,lit})
      if(!layer){
        const a2=a+.46,r2=.76*r
        const side=tip(a2,D*.89,y-.035*h)
        s.wire(id+"-fork",grain,[knuckle,side],.77)
        s.bulb(id+"-shade","canopy",side,[r2,b*.83,r2],{type,lit})
      }
      if(type===1){
        for(let j=-1;j<=1;j++){
          const [x,Y,z]=grid(tip(a+.34*j,D+.54*r,y))
          s.box(id+"-fall"+j,j===0?"spring":"leaf",[x,Y,z],[x,Math.round(Math.max(3,y-h*(.23+.27*random(id+"s"+j)))),z])
        }
      }
      if(type===0&&i%2===1){
        const bud=tip(a-.12,D+.12*w,y-1.7)
        s.wire(id+"-spur",grain,[p,bud],.76)
        s.bulb(id+"-bud","canopy",bud,[.5*r,.63*b,.57*r],{type,lit})
      }
      if(lit&&(i%2===1||i===0)&&y>8&&type!==1){
        const [x,Y,z]=grid(tip(a,D+.23*r,y))
        const low=Math.floor(Math.max(5,y-b-1-.1*h*random(id+"swing")))
        s.box(id+"-chain","cord",[x,Y,z],[x,low,z])
        s.box(id+"-red","velvet",[x,low-2,z],[x,low,z])
        s.box(id+"-lamp","lamp",[x,low-1,z])
        s.box(id+"-tail","knot",[x,low-3,z])
      }
    }
    s.bulb("last","canopy",tipTop,[w*.162,Math.max(1.5,.122*h),w*.183],{type,lit})
    return s.parts
  },
  cameras:[camera("main","映水梅花",[30,15,33],[0,8,0],39)],
})
