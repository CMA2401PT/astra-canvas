import {defineBuilding, type Sample} from "astra-canvas"
import promenade from "@/shared/parts/chinese/jin-walk"
import {Workshop,block,camera} from "../joinery.ts"
import {enamels} from "../lacquer.ts"
import bower from "../bower/scene.ts"
import lantern from "../lantern/scene.ts"
import koi from "../koi/scene.ts"
import {lanternStep,steps} from "./course.ts"

function bank({local:[X,Y,Z],params:{length,side}}:Sample) {
  const x=Math.floor(X),z=Math.floor(Z),y=Math.floor(Y)
  const r=Math.abs(z),edge=5-r,gate=Math.abs(x-length/2)<5||x<7||x>length-7
  const post=x%7===0
  if(y>0){
    if((z!==5*side)||gate)return
    if(y===1)return post?"lacquer":"rail"
    if(y===2)return post?"brass":"ledge"
    if(y===3&&post)return "lantern"
    return
  }
  if(y<0){
    if(y===-1)return edge===0?"cinnabar":"board"
    if((r===4||r===0)&&post)return y===-4?"teal":"wood"
    if(y===-2&&edge<3)return !edge?"brass":"tile"
    return
  }
  if(!edge)return "wood"
  if(edge===1)return post?"lamp":"oak"
  if(edge===2)return x%7===0?"brass":"board"
  if((x%14===7)&&!z)return "candle"
  return x%14===0?"oak":"board"
}

export default defineBuilding({
  name:"逐鲤池 · 二十七盏步步高",namespace:"koi-arena",environment:"ink",seed:721,
  palette:{
    ...enamels("brass lamp glow candle velvet rail light teal tile wood lacquer red knot board wine cinnabar oak lantern ledge frost step silver wall pearl hip"),
    shore0:{name:"西岸木阶",color:"#ac6440",pattern:"plank"},
    shore1:{name:"东岸木阶",color:"#ac6440",pattern:"plank"},
    shore2:{name:"南岸木阶",color:"#ac6440",pattern:"plank"},
    shore3:{name:"北岸木阶",color:"#ac6440",pattern:"plank"},
  },
  fills:{stepLamp:{name:"流苏钱灯",preview:"red",apply:lanternStep},bank:{name:"望鱼栈道",preview:"board",apply:bank}},
  build(){
    const s=new Workshop()
    const causeway=(id:string,x:number,z:number,length:number,angle:number,side:number)=>{
      s.add(id,[x,64,z],[block("jetty","bank",[0,-5,-5],[length,3,5],{length,side})],angle)
    }
    causeway("west",91,-23,128,-90,-1)
    causeway("east",188,-23,128,-90,1)
    causeway("north",91,-23,97,0,1)
    causeway("south",91,105,97,0,-1)
    s.box("threshold","silver",[76,62,33],[91,64,43])
    s.box("start","board",[88,63,33],[101,64,43])
    for(const z of [34,42]){
      s.box("welcome-"+z,"brass",[91,64,z],[101,64,z])
      s.box("guide-"+z,"rail",[97,65,z],[101,65,z])
      s.put("oil-"+z,lantern,[99,65,z],{form:0})
    }
    s.put("fan",bower,[91,64,38],{a:5,b:6,h:11,rise:7})
    s.put("watch",bower,[141,64,-23],{a:10,b:6,double:1,h:11,rise:8})
    s.put("deck",bower,[188,64,90],{a:7,b:7,rise:8})
    s.put("east-gallery",promenade,[188,64,38],{length:57,kind:1,gate:1},90)
    s.put("south-gallery",promenade,[126,64,105],{length:39,kind:3,gate:1})
    s.put("red-light",lantern,[163,65,105],{form:1})
    s.put("jade-light",lantern,[181,65,-23],{form:1,colour:1})
    for(const [i,x,z,dx,dz,n] of [[0,96,13,1,0,12],[1,183,-5,-1,0,11],[2,171,100,0,-1,12],[3,101,-18,0,1,17]]){
      // 水线随岸起伏，先铺到深水上空，再向下接四级台阶。拆开对应的栈道围栏。
      for(let j=0;j<=n;j++){
        const u=x+j*dx,v=z+j*dz,w=2*Math.abs(dz),q=2*Math.abs(dx),id="shore"+i+"."+j
        const tread=j>=n-4&&j<n,h=64-Math.max(0,j-n+4)
        s.box(id+"-foot","wood",[u-w,59,v-q],[u+w,h-1,v+q])
        s.box(id+"-plank",tread?"shore"+i:!j?"brass":"oak",[u-w,h,v-q],[u+w,h,v+q])
        s.box(id+"-open","air",[u-w,h+1,v-q],[u+w,68,v+q])
        if(j===n-5)for(const k of [-3,3]){
          s.box(id+"-pier"+k,"lacquer",[u+k*dz,60,v-k*dx],[u+k*dz,65,v-k*dx])
          s.box(id+"-head"+k,"lamp",[u+k*dz,66,v-k*dx])
          s.box(id+"-cap"+k,"hip",[u+k*dz,67,v-k*dx])
        }
      }
    }
    steps(s)
    s.put("fortune",koi,[150,120,31],{tone:0},-35)
    for(const [j,x,z] of [[1,108,-3],[2,120,4],[3,169,3],[4,168,82],[5,113,77],[6,155,46],[7,128,9],[8,150,83],[9,107,26]]){
      s.put("petal"+j,lantern,[x,61,z],{form:4,colour:j%2})
    }
    return s.parts
  },
  cameras:[camera("sky","荷塘",[65,147,127],[136,86,42],56),
           camera("level","初跃",[94.5,66.62,38.5],[145,91,41],73),
           camera("overlook","流灯",[128,84,105],[135,90,39],64)],
})
