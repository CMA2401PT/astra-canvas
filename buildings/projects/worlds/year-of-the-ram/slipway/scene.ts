import {defineBuilding} from "astra-canvas"
import hall from "@/shared/architecture/chinese/jin-veranda"
import sail from "@/shared/props/decor/sampan"
import {Workshop,camera} from "../joinery.ts"
import {enamels} from "../lacquer.ts"
import bower from "../bower/scene.ts"
import lantern from "../lantern/scene.ts"
import {archFills,span} from "../arches/scene.ts"
import {stringLights} from "../festoon/scene.ts"
import {yardFills,pave,dock,landing,stack} from "./yard.ts"

export default defineBuilding({
  name:"南浦 · 迎春渡与观焰台",namespace:"spring-ferry",seed:6687,environment:"ink",
  palette:enamels("frost brass rail wall ledge step lantern wine flint lamp slat curb candle board silver lacquer wood mortar pearl ash cinnabar teal hip bronze knot red pine tile oak straw barrel blush velvet goldPad book grass work ender yellow sand glass ink"),
  fills:{...archFills,...yardFills},
  build(){
    const s=new Workshop()
    landing(s)
    s.put("sampan-west",sail,[-49,60,218],{canopy:1})
    s.put("sampan-east",sail,[47,60,216],{canopy:0},180)
    s.put("arrival-sampan",sail,[-1,60,235],{canopy:2},180)
    s.put("pavilion-east",bower,[68,64,206],{a:5,b:4,h:9,rise:6})
    s.put("pavilion-west",bower,[-68,64,206],{a:5,b:4,h:9,rise:6})

    // 沿广场外圈也能绕回各个街区。端头最后铺，避免两条路的栏杆在路口相撞。
    span(s,{id:"west-arch",from:[-115,103],to:[-115,137],half:5,rise:3})
    span(s,{id:"east-arch",from:[145,111],to:[145,144],half:5,rise:3,red:true})
    span(s,{id:"plum",from:[79,155],to:[102,155],half:4,rise:2})
    span(s,{id:"orchard",from:[79,176],to:[102,176],half:4,rise:2,red:true})
    span(s,{id:"cove",from:[-79,173],to:[-114,173],half:5,rise:3,red:true})
    pave(s,"orchard-path",-79,148,-115,148,4,1)
    pave(s,"fishers",-115,136,-115,174,5)
    pave(s,"fishers-lane",-115,173,-155,173,5)
    dock(s,"sailors",-183,161,-136,183)
    dock(s,"launch",-166,183,-146,190)
    dock(s,"boarding",-160,190,-152,197)
    dock(s,"post-office",-178,121,-135,161)
    s.put("guild",hall,[-157,64,137],{form:1,width:33,depth:23,reach:9,wing:17,rise:9,upper:1})
    s.put("gazebo",bower,[-118,64,173],{a:7,b:6,h:10,rise:7})
    s.put("boathouse",bower,[-175,64,173],{a:5,b:6,h:10,rise:6})
    s.put("beacon",lantern,[-128,65,138],{form:1,colour:1})
    for(const [x,z] of [[-177,161],[-143,164],[-161,184],[-151,184],[-121,140],[-109,154]]){
      s.put("dock-light"+x+"."+z,lantern,[x,65,z],{form:0})
    }
    for(const [i,x,z] of [[0,-164,164],[1,-137,178],[2,-141,177],[3,-174,178],[4,-148,184],[5,-165,188],[6,-124,158]]){
      stack(s,"box"+i,[x,65,z],i%2)
    }
    for(const x of [-165,-147]){
      const id="crane"+x
      s.box(id+"-post","pine",[x,60,189],[x,79,189])
      s.box(id+"-brace","lacquer",[x-2,78,189],[x+2,78,189])
      s.box(id+"-head","brass",[x,80,189])
      s.box(id+"-bell","lamp",[x,81,189])
      s.box(id+"-crown","hip",[x-1,82,188],[x+1,82,190])
      s.box(id+"-knot","brass",[x,83,189])
    }
    stringLights(s,"arrival-lamps",[-165,78,189],[-147,78,189],3,4)
    stringLights(s,"hawsers",[-165,79,189],[-176,76,174],3,5)
    stringLights(s,"hauling",[-147,79,189],[-118,74,173],4,5)
    // 票案、储物和补给。小船会馆楼心保留原有爬梯。
    for(const j of [-1,1]){
      s.box("desk"+j,"oak",[-157+7*j,65,140],[-157+4*j,65,140])
      s.box("desk-light"+j,"lantern",[-157+7*j,66,140])
      s.box("station"+j,j===1?"work":"ender",[-157+4*j,65,140])
      s.box("seat"+j,"slat",[-157+5*j,65,138],[-157+6*j,65,138])
      s.box("map"+j,"book",[-157+5*j,66,140])
      s.put("welcoming"+j,lantern,[-157+8*j,65,159],{form:1})
    }
    return s.parts
  },
  cameras:[camera("harbour","一湾渔火",[-69,143,286],[-135,75,164],45),
    camera("late","迎春港",[-120,82,281],[-77,79,177],56),
    camera("high","登高望焰",[44.5,115.62,188.5],[0,135,-60],61)],
})
