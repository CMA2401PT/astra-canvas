import {defineBuilding, patch, type Point, type Sample} from "astra-canvas"
import { Workshop, camera, cell, pi, steps } from "../joinery.ts"
import { enamels } from "../lacquer.ts"

function spine(x:number) {
  const t=(x+4.5)/21.6
  const scale=Math.sqrt(Math.max(0,1-t*t))*(1-.34*t)*(1-.1*Math.sin((t+1)*pi))
  return {y:3.3-.25*x-.0072*x*x,z:2.2*Math.sin(.143*x+1.4),a:10.35*scale,b:8.4*scale}
}
function brocade({local:[X,Y,Z],random,params:{tone}}:Sample){
  const x=X-.5,{a,b,y,z}=spine(x)
  if(!a)return
  const v=(Y-.5-y)/a,w=(Z-.5-z)/b,r=Math.hypot(v,w)
  if(r>1)return
  if(r<.69)return r>.47?"lamp":undefined
  const s=12*Math.atan2(v,Math.abs(w))
  const u=x+Math.sin(.53*s)*1.6
  // 鳃边一圈金线，腹部留白。每排鳞的后沿是一段弧，鳞心埋小灯。
  if(v<-.51+.16*Math.sin(.32*x))return r<.87?"candle":v<-.8?"frost":random()<.37?"candle":"pearl"
  if(x< -13){
    const h=x+13+.04*(s+1)**2
    if(Math.abs(h)<1.15)return "brass"
    if(h<0){
      if(v>.4&&x< -18)return "velvet"
      if(x< -23&&v<.06)return "candle"
      return r<.86?"lamp":tone?"turquoise":v<-.06?"orange":"tangerine"
    }
  }
  const k=Math.floor((s+2)/4)
  const dx=(u+55+Math.abs(k%2)*2.5)%5
  const dz=(s+46)%4-2
  const arc=dx+.51*dz*dz
  const pale=x<8&&x> -15&&Math.sin(.37*x-.21*s)+Math.cos(.47*s)>.87
  if(arc>4.12&&arc<5.6)return Math.abs(dz)<1?"candle":"brass"
  if(r<.83)return "lamp"
  if(pale)return v>.46?"candle":"frost"
  if(tone)return v<.32?"turquoise":v<.72?"teal":"mint"
  if(dx<1.24&&Math.abs(dz)<1.3)return v>.18?"lamp":"orange"
  return v>.55?"velvet":v>.15?"red":v>-.12?"tangerine":"orange"
}

function fin(s:Workshop,id:string,control:Point[][],silk:string,vein:string,n:number) {
  const surf=patch(control.map(row=>row.map(cell)),{steps:[n,13]})
  s.parts.push({id,fill:silk,...surf})
  for(let j=0;j<=n;j+=2){
    const border=j===0 || j===n
    s.parts.push({
      id:id+"-rib-"+j,kind:"line",fill:border?"candle":j%4?"brass":vein,
      points:surf.points.slice(j*14,j*14+14),radius:border?.83:.69
    })
  }
  const tip=Array.from({length:n+1},(_,i)=>surf.points[i*14+13])
  s.parts.push({id:id+"-edge",kind:"line",points:tip,fill:"brass",radius:.81})
}

export default defineBuilding({
  name:"岁岁有余 · 飞鳞长尾灯",namespace:"cloud-koi",environment:"ink",seed:311,
  params:{tone:0,tassels:1},
  palette:enamels("lamp candle frost pearl brass velvet wine turquoise teal mint tangerine orange red pink blush redGlass teaGlass seaGlass ink pen rail knot berry glow"),
  fills:{scales:{name:"贴金鱼鳞",preview:"orange",apply:brocade}},
  build({params:{tone,tassels}}){
    const s=new Workshop(),silk=tone?"seaGlass":"redGlass",red=tone?"turquoise":"velvet"
    // 尾巴的两片纱绢绕轴分开，再拖出分岔的鱼尾尖。
    fin(s,"upper",[
      [[9,0,1],[14,0,-1],[12,-1,-4]],
      [[24,-9,-3],[19,3,-1],[29,-5,3]],
      [[28,12,6],[37,1,7],[35,-4,9]],
      [[45,13,0],[34,-2,4],[29,-6,10]],
    ],silk,red,8)
    fin(s,"lower",[
      [[11,1,-3],[13,-1,-3],[10,-3,-1]],
      [[24,-7,0],[22,-11,-1],[16,-12,-7]],
      [[33,-5,7],[30,-15,1],[23,-23,8]],
      [[32,-4,8],[32,-15,2],[41,-17,-5]],
    ],tone?silk:"teaGlass",red,8)
    fin(s,"dorsal",[
      [[-14,12,-1],[-10,11,1],[10,4,0]],
      [[-5,20,-1],[3,11,0],[14,2,0]],
      [[-2,18,1],[7,14,1],[17,1,-1]],
      [[4,18,5],[6,11,5],[19,5,0]],
    ],silk,red,10)
    for(const a of [-1,1]){
      fin(s,"fin"+a,[
        [[-13,3,5*a],[-7,3,6*a],[-3,0,5*a]],
        [[-11,1,14*a],[-4,-1,13*a],[3,2,11*a]],
        [[-5,-8,18*a],[4,-9,18*a],[9,3,14*a]],
        [[9,-11,22*a],[2,-4,17*a],[11,0,13*a]],
      ],tone?silk:"teaGlass",red,8)
      fin(s,"pelvic"+a,[
        [[2,-3,5*a],[3,-4,5*a],[6,-1,3*a]],
        [[6,-5,12*a],[8,-7,10*a],[11,0,8*a]],
        [[16,-10,14*a],[12,-7,11*a],[15,-2,10*a]],
      ],silk,red,6)
    }
    s.box("body","scales",[-26,-11,-12],[17,18,12],{tone})
    for(const a of [-1,1]){
      const e=spine(-19)
      const z=e.z+a*e.b
      s.bulb("rim"+a,"brass",[-19,e.y+2,z-.66*a],[3.89,3.96,1.78])
      s.bulb("sclera"+a,"candle",[-19,e.y+2,z],[3.18,3.22,1.7])
      s.bulb("eye"+a,"pen",[-19.64,e.y+2,z+1.06*a],[2.18,2.24,1.62])
      s.bulb("catch"+a,"frost",[-20.48,e.y+3,z+2.21*a],[.99,.93,.87])
      s.wire("brow"+a,"brass",[[-23,9,-2+4.4*a],[-20,12,-2+4.7*a],[-16,12,-1+5*a],[-13,14,-1+5*a]],.72,true)
      s.wire("whisker"+a,"brass",[[-25,5,-1+2*a],[-28,6,-1+5*a],[-30,3,9*a],[-28,-1,11*a],[-25,-2,15*a],[-24,0,17*a]],.77,true)
      s.bulb("dewdrop"+a,"candle",[-24,0,17*a],[1.42,1.4,1.4])
    }
    for(const j of [-1,1]){
      s.wire("lip"+j,red,steps(12).map((t):Point=>[-27+1.28*(2*t-1)**2,5.05+j*1.63*Math.sin(t*pi)+.63*(2*t-1)**2,6.4*t-4.8]),.94)
    }
    s.bulb("kiss","ink",[-26.47,5,-1.6],[.8,1.2,2.5])
    if(tassels){
      for(const [i,x,y,z] of [[1,-9,-5,0],[2,14,-4,-1]]){
        const n=i===1?6:3
        s.wire("string"+i,"knot",[[x,y,z],[x,y-n,z]],.82)
        s.bulb("purse"+i,"brass",[x,y-n,z],[1.94,1.92,1.94])
        s.bulb("spark"+i,"lamp",[x,y-n-2,z],[2.3,2.26,2.3])
        s.box("seal"+i,"brass",[x-1,y-n-4,z-1],[x+1,y-n-4,z+1])
        for(const q of [-1,0,1])s.wire("braid"+i+"."+q,"rail",[[x+q,y-n-5,z],[x+q,y-n-10+Math.abs(q)*2,z]],.74)
      }
    }
    return s.parts
  },
  cameras:[camera("side","风中",[10,1,123],[6,0,0],34),camera("jump","追光",[-62,-31,86],[8,0,0],41),
    camera("nose","照水",[-79,-2,34],[-3,0,0],46)],
})
