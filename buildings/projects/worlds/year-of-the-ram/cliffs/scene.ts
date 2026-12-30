import {defineBuilding,type Point} from "astra-canvas"
import {Workshop,block,camera,steps,mix} from "../joinery.ts"
import {enamels} from "../lacquer.ts"
import bower from "../bower/scene.ts"
import lantern from "../lantern/scene.ts"
import tree from "../willow/scene.ts"
import {stringLights} from "../festoon/scene.ts"
import {climb,plinth} from "./trail.ts"

export const rests:[number,number,number,number][]=[
  [-163,119,-201,9], [164,109,-201,8],
  [-189,155,-220,9], [128,140,-216,9], [208,128,-102,9],
  [-222,114,-73,8],[-221,106,65,7],[225,108,144,8],[-223,111,229,9],
]
export const floating:[number,number,number,number][]=[
  [-203,121,-5,14],[201,131,111,12],[187,143,-145,11],[-123,119,190,9],
]

function ledge(s:Workshop,id:string,p:Point,r:number,depth:number,kind:number) {
  s.add(id,p,[block("foot","shelf",[-r-3,-depth,-r-3],[r+3,kind===2?12:0,r+3],{r,depth,kind})])
}
function ensign(s:Workshop,id:string,[x,y,z]:Point,short=false) {
  const flag=new Workshop(),n=short?12:19
  flag.box("beam","wood",[-5,1,0],[5,1,0])
  flag.box("cloth","red",[-3,-n,0],[3,0,0])
  for(const side of [-1,1]){
    flag.box("tie"+side,"brass",[side*4,0,0],[side*4,2,0])
    flag.box("edge"+side,"brass",[side*3,0,0],[side*3,-n,0])
    flag.box("tail"+side,"knot",[side*3,-n,0],[side*3,-n-3,0])
    flag.box("pip"+side,"lamp",[side*4,-1,0])
  }
  for(let i=-2;i<=2;i++){
    const j=Math.abs(i)-3
    flag.box("crest"+i,"candle",[i,j-3,0])
    flag.box("skirt"+i,"brass",[i,-n-Math.abs(i),0],[i,-n,0])
    flag.box("gem"+i,"brass",[i,-3-Math.abs(i)+1,0])
  }
  flag.box("braid","brass",[0,-7,0],[0,-n+2,0])
  flag.box("dot","lamp",[0,-4,0])
  s.add(id,[x,y,z],flag.parts)
}

export default defineBuilding({
  name:"云栈 · 山路、悬峰与流光瀑布",namespace:"hanging-hills",environment:"ink",seed:9902,
  palette:{
    ...enamels("lacquer rail brass ledge lantern cinnabar slat lamp wood oak board mortar grass flint pearl silver teal ash leaves dusk red knot candle tile light frost seaGlass mint"),
    up:{name:"山阶",color:"#96949c",pattern:"brick"},
    fall:{name:"飞瀑",color:"#64c4e2",pattern:"glass",opacity:.76},
    deep:{name:"长练",color:"#398ac0",pattern:"glass",opacity:.86},
    foam:{name:"水珠",color:"#e1ffff",pattern:"glass",glow:.15},
  },
  fills:{
    climb:{name:"循崖而上",preview:"board",apply:climb},
    shelf:{name:"崖台和流云岛",preview:"mortar",apply:plinth},
    torrent:{name:"飞流",preview:"fall",apply({random,params:{base},distance}){
      if(random(58)<.025)return "light"
      if(distance<.55)return base?"deep":"mint"
      return random()>.26?"fall":"foam"
    }},
  },
  build({random,seedFor}){
    const s=new Workshop()
    // 先凿观景台再穿石刻梯，保证坡道在两座亭子的收口处仍是连续的半级。
    for(const [i,[x,y,z,r]] of rests.entries()){
      ledge(s,"cliff"+i,[x,y,z],r,10,2)
      s.put("hut"+i,bower,[x,y,z],{h:i<2?11:9,a:i<4?5:4,b:4,double:0,rise:i%2?6:7})
    }
    for(const sign of [-1,1]){
      const id=sign===1?"sunrise":"sunset",x=sign===1?164:-163,foot=sign===1?85:86
      const l=Math.abs(x)-98
      ledge(s,id+"-corner",[x,foot,-162],8,11,0)
      s.add(id+"-walk",[98*sign,64,-162],[block("stair","climb",[0,-4,-4],[l*sign,foot-56,4],{L:l,H:foot-64,side:sign,steep:0})])
      const H=sign===1?24:33
      s.add(id+"-up",[x,foot,-162],[block("ramp","climb",[-5,-6,-39],[5,H+14,0],{L:39,H,steep:1,side:sign})])
      s.box(id+"-turn","board",[x-4,foot,-166],[x+4,foot,-158])
      s.put(id+"-turn-light",lantern,[x+5*sign,foot+1,-160],{form:1,colour:sign===1?1:0})
      for(const i of [-1,1]){
        s.box(id+"-leg"+i,"wood",[x+5*i,60,-157],[x+5*i,foot-1,-157])
      }
    }
    for(const [i,[x,y,z,r]] of floating.entries()){
      ledge(s,"suspended"+i,[x,y,z],r,r+6,1)
      for(let j=0;j<11;j++){
        const a=j*Math.PI*2/11,X=Math.round(x+Math.cos(a)*(r-1)),Z=Math.round(z+Math.sin(a)*(r-1))
        const Y=y-4-Math.floor(8*random(i+"fall"+j))
        s.box("vines"+i+"-"+j,"leaves",[X,y-1,Z],[X,Y,Z])
        if(j%3===0){
          s.box("chain"+i+"-"+j,"knot",[X,Y,Z],[X,Y-3,Z])
          s.box("tail"+i+"-"+j,"lamp",[X,Y-4,Z])
        }
      }
      if(i!==3)s.put("sky-hut"+i,bower,[x-2,y,z],{a:5,b:5,h:9,rise:7})
      s.put("sky-tree"+i,tree,[x+(i===3?0:r-4),y+1,z-1],{height:i===3?18:14,width:i===3?20:12,type:0},0,seedFor("t"+i))
      ensign(s,"flag"+i,[x,y,z+r-1],i>0)
    }
    // 一端钉在山头，另一端系入鱼廊两侧的挑檐。
    for(const [x,y,z,base] of [[-124,103,-208,98],[189,78,11,64],[188,78,62,64]]){
      s.box("beacon"+z,"lacquer",[x,base,z],[x,y,z])
      s.box("cap"+z,"brass",[x-1,y,z],[x+1,y,z])
      s.box("bolt"+z,"lamp",[x,y+1,z])
      s.box("lintel"+z,"tile",[x-1,y+2,z],[x+1,y+2,z])
    }
    const drapes:[Point,Point,number,number][]=[
      [[-188,166,-218],[-164,129,-199],5,5],
      [[-167,130,-201],[-220,124,-73],22,7],
      [[-222,123,-70],[-204,131,-5],15,6],
      [[-202,129,-2],[-220,116,65],14,7],
      [[-184,161,-223],[-124,103,-208],14,6],
      [[129,150,-217],[164,118,-201],9,5],
      [[164,118,-201],[185,152,-144],12,6],
      [[185,153,-145],[207,137,-102],10,5],
      [[206,136,-100],[189,78,11],14,7],
      [[188,78,62],[199,141,109],11,6],
      [[201,141,112],[225,116,144],9,5],
    ]
    for(const [i,[p,q,sag,step]] of drapes.entries())stringLights(s,"pearls"+i,p,q,sag,step)
    // 干式琉璃瀑。飞溅的水雾和明暗交替的冰棱可见于低视点，复制入别的存档也不漫水。
    const streams:[Point,Point,number][]=[
      [[-187,151,-207],[-181,61,-166],7],
      [[-211,112,-66],[-194,61,-76],6],
      [[-197,122,-3],[-194,62,9],4],
      [[130,135,-208],[136,62,-179],6],
      [[184,143,-140],[185,61,-135],5],
      [[208,122,-89],[197,61,-70],6],
      [[203,131,117],[198,61,130],4],
      [[-228,99,78],[-214,61,102],7],
    ]
    for(const [i,[[x,y,z],[u,v,w],width]] of streams.entries()){
      const dx=u-x,dz=w-z,d=Math.hypot(dx,dz)
      for(let q=0;q<width;q++){
        const j=i+"-"+q, c=q-(width-1)/2
        const arc=steps(8).map((t):Point=>{
          const f=t**.77
          return [mix(x,u,f)+c*dz/d+.72*Math.sin(t*5+q),mix(y,v,t**1.44),mix(z,w,f)-c*dx/d+.84*Math.cos(t*6+q)]
        })
        s.wire("torrent"+j,"torrent",arc,.95,false,{base:q%2})
        s.bulb("splash"+j,q%2?"foam":"light",arc.at(-1)!,[1.62,1.3,1.74])
      }
    }
    return s.parts
  },
  cameras:[camera("crests","高山流水",[0,182,421],[0,106,-44],48),camera("walk","栈道",[127,98,-70],[155,101,-173],50)],
})
