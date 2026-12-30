import {defineBuilding} from "astra-canvas"
import { camera } from "./joinery.ts"
import citrus from "./citrus/scene.ts"
import welcome from "./welcome/scene.ts"
import plumGarden from "./meihua/scene.ts"
import orchard from "./orchard/scene.ts"
import barge from "./barge/scene.ts"
import bazaar from "./bazaar/scene.ts"
import cliffs from "./cliffs/scene.ts"
import isle from "./isle/scene.ts"
import tower from "./terrace/scene.ts"
import drum from "./drum/scene.ts"
import slipway from "./slipway/scene.ts"
import sky from "./sky/scene.ts"
import ram from "./ram/scene.ts"
import gate from "./gate/scene.ts"
import shore from "./shore/scene.ts"
import plaza from "./plaza/scene.ts"
import arches from "./arches/scene.ts"

export default defineBuilding({
  name:"花火云津 · 2027 丁未", namespace:"year-of-the-ram", environment:"ink", seed:20270206,
  params:{blooms:1,lanterns:72},
  build({place,params}){
    return [
      place("river",shore),
      place("grove",orchard),
      place("cliffs",cliffs),
      place("plaza",plaza,{transform:{translate:[0,64,38]}}),
      place("bridges",arches),
      place("gate",gate),
      place("drum",drum,{transform:{translate:[145,64,-88]}}),
      place("pond",isle),
      place("tower",tower,{transform:{translate:[-142,72,-86]}}),
      place("bazaar",bazaar),
      place("pier",slipway),
      place("tea",plumGarden,{transform:{translate:[142,64,166]}}),
      place("barge",barge,{transform:{translate:[-156,60,206]}}),
      place("tree",citrus),
      place("welcome",welcome),
      place("sky",sky,{params:{blooms:params.blooms,lanterns:params.lanterns}}),
      place("ram",ram,{transform:{translate:[0,200,-141]}}),
    ]
  },
  cameras:[camera("skyline","金羊开泰",[0,162,472],[0,128,-51],37),
    camera("plan","云津总图",[.5,600,.501],[.5,60,.5],40,515),
    camera("slope","倚栏望",[225,296,454],[0,70,0],49),
    camera("south","长桥望北",[0,99,195],[0,129,-67],47),
    camera("bridge","上元桥",[57,88,105],[0,66,26],53),
    camera("koi","锦鲤游街",[61,96,140],[142,87,30],47),
    camera("leap","逐鲤",[94.5,66.62,38.5],[145,91,41],73),
    camera("landing","船会",[-74,146,273],[-135,77,166],49),
    camera("tea","梅坞",[84,113,235],[137,78,165],49),
    camera("wish","年桔灯树",[-168,74,53],[-203,79,38],54),
    camera("chimes","聆钟",[195,69,36],[213,74,38],74),
    camera("mountain","山水",[-96,160,24],[-174,102,-138],53),
    camera("west-stair","迴廊西上",[-154,95,-157],[-162,110,-188],63),
    camera("west-bank","西岸",[-100,108,-92],[-116,66,-42],53),
    camera("east-bank","东岸",[97,125,-46],[140,68,-49],57),
    camera("terrace","额上观焰",[44.5,115.62,188.5],[0,135,-60],58),
    camera("lane","新市",[.5,66.65,193.5],[.5,82,123],64),
    camera("spawn","落脚·灯下",[.5,66.62,58.5],[0,120,-103],71)
  ],
})
