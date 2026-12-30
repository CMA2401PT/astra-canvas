import {defineBuilding, type Palette} from "astra-canvas"
import {Workshop,camera} from "../joinery.ts"
import {enamels} from "../lacquer.ts"
import lantern from "../lantern/scene.ts"
import {pave,yardFills} from "../slipway/yard.ts"
import {bells,bell,pitches} from "./bells.ts"
import {plant,tufts} from "./planting.ts"
import {stringLights} from "../festoon/scene.ts"

const choir:Palette=Object.fromEntries(pitches.map(n=>["tune"+n,{name:"编钟 "+n,color:"#915036",pattern:"plank"}]))
export default defineBuilding({
  name:"赠春 · 云松夹岸与东山编钟",namespace:"forest-and-bells",seed:8277,environment:"ink",
  palette:{
    ...enamels("leaves leaf spring orchard lamp brass bronze candle oak ash silver flint tile wood pearl cinnabar slat curb step rail wall ledge hip lantern board mortar wine red teal lacquer knot goldPad ochre pine"),
    ...choir,
    moss:{name:"苔衣",color:"#70934d",pattern:"grain"},
    amber:{name:"古铜",color:"#e4a642",pattern:"metal"},
    ice:{name:"编钟垫冰",color:"#adccff",pattern:"glass"},
  },
  fills:{
    ...yardFills,
    bellForm:{name:"甬钟",preview:"brass",apply:bell},
    tufts:{name:"山涧植被",preview:"spring",apply:tufts},
  },
  build(){
    const s=new Workshop()
    plant(s)
    for(const [name,x,z,u,v,w] of [
      ["west", -121,-32,-121,-80,5],["west-cut",-121,-40,-142,-40,4],
      ["steps",-142,-40,-142,-45,5],["pagoda",-88,-80,-96,-80,5],
      ["plinth",-96,-80,-96,-86,5],["door",-96,-86,-101,-86,5],
      ["gong",88,-80,111,-80,5],["gong-walk",120,-30,120,-56,5],
      ["perch",120,-41,145,-41,4],["chorus",145,-41,145,-51,4],
      ["koi",76,38,90,38,5],["wishes",-176,38,-188,38,4],
      ["bells",190,38,206,38,4],["colonnade",81,-40,81,108,3],
      ["brook",-81,-44,-81,-32,4],["brook-cross",-81,-44,-81,-52,4],
      ["pool",81,-40,81,-52,4],["wing",82,-41,120,-41,4],
      ["rising",88,-162,98,-162,4],["setting",-88,-162,-98,-162,4],
    ] as const)pave(s,name,x,z,u,v,w)
    bells(s)
    // 朱柱引灯穿过桥头，不横压主门的中轴。
    for(const [i,x,z,u,v] of [[1,96,-47,113,-47],[2,-114,-49,-114,-69],
      [3,88,6,88,26],[4,88,51,88,81],[5,174,-16,152,-16],
      [6,-151,-39,-128,-34],[7,132,-35,155,-35],[8,-103,-156,-127,-156],
      [9,103,-156,127,-156]]){
      for(const [a,b] of [[x,z],[u,v]]){
        const id="lamp-"+i+"-"+a+"-"+b
        s.box(id+"-post","lacquer",[a,60,b],[a,77,b])
        s.box(id+"-foot","mortar",[a-1,63,b-1],[a+1,65,b+1])
        s.box(id+"-ring","brass",[a,66,b])
        s.box(id+"-top","brass",[a,78,b])
        s.box(id+"-light","lantern",[a,79,b])
        s.box(id+"-shoe","brass",[a,76,b])
      }
      stringLights(s,"silk"+i,[x,77,z],[u,77,v],2.5,5)
    }
    for(const [i,x,z] of [[1,-128,-52],[2,-97,-71],[3,113,-50],[4,152,-43],
        [5,-180,45],[6,197,32],[7,81,23],[8,81,54],[9,81,92]]){
      s.put("kerb-"+i,lantern,[x,65,z],{form:i<=4?1:0,colour:i===3?1:0})
    }
    // 四个水湾的烛花有意错疏错密，给桥影留出空处。
    for(const [i,[x,z]] of [[-21,-17],[-27,-21],[31,-30],[47,-20],[56,-9],[61,23],
      [-59,11],[-65,19],[-54,73],[-66,58],[63,57],[54,71],[29,91],[22,102],
      [-24,95],[-47,100],[-89,184],[-91,193],[-198,116],[-196,127],
      [88,132],[77,201],[102,210],[120,217],[-65,230],[-36,228],[30,229],[28,235],
      [-97,-123],[-112,-131],[121,-128]].entries()){
      s.put("lotus-"+i,lantern,[x,61,z],{form:4,colour:i%3?0:1})
    }
    return s.parts
  },
  cameras:[camera("bells","东山编钟",[175,72,40],[215,73,38],46),camera("row","翠岸",[0,230,477],[0,93,-22],52)],
})
