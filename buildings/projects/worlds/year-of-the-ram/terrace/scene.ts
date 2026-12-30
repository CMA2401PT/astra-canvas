import {defineBuilding} from "astra-canvas"
import {Workshop,block,camera,clamp} from "../joinery.ts"
import {enamels} from "../lacquer.ts"
import {corkscrew,flight} from "./flight.ts"
import {balcony,roof,finial,podium} from "./gilding.ts"
import lantern from "../lantern/scene.ts"

export default defineBuilding({
  name:"揽月 · 七层琉璃灯塔",namespace:"golden-watchtower",environment:"ink",seed:100,
  params:{floors:7},
  normalize:({floors})=>({floors:clamp(Math.round(floors),3,7)}),
  palette:{
    ...enamels("frost pearl flint silver mortar ash dusk tile teal brass yellow red wine bronze ochre lamp candle ink lacquer cinnabar oak wood board slat rail knot ledge wall step lantern curb"),
    thatch:{name:"薄金瓦",color:"#ffbc40",pattern:"tile",glow:.11,shape:"slab"},
  },
  fills:{
    stairs:{name:"回字上行梯",preview:"oak",apply:corkscrew},
    gallery:{name:"灯廊与窗棂",preview:"cinnabar",apply:balcony},
    shell:{name:"琉璃攒尖",preview:"brass",apply:roof},
    spire:{name:"九相轮",preview:"brass",apply:finial},
    altar:{name:"八角台基",preview:"silver",apply:podium},
    flight:{name:"复道",preview:"pearl",apply:flight},
  },
  build({params:{floors}}){
    const s=new Workshop()
    s.box("terrace","altar",[-23,-12,-23],[23,3,23])
    for(const [id,x,z,a] of [["east",41,0,90],["south",0,41,0]] as const) {
      s.add(id,[x,-8,z],[block("ramp","flight",[-6,-4,-18],[6,11,0],{half:6,rise:8})],a)
    }
    const yTop=(floors-1)*12
    for(let n=0;n<floors;n++){
      const R=21-n,top=+(n===floors-1)
      s.add("storey-"+n,[0,n*12,0],[
        block("chamber","gallery",[-R,-1,-R],[R,7,R],{R,n,top}),
      ])
      s.add("eaves-"+n,[0,n*12+7,0],[
        block("canopy","shell",[-R,top?-1:0,-R],[R,top?13:9,R],{R,top}),
      ])
    }
    s.box("winding-stairs","stairs",[-6,0,-6],[6,yTop+6,6],{floors})
    s.add("spire",[0,yTop+18,0],[block("jewel","spire",[-4,0,-4],[4,18,4])])
    for(const side of [-1,1]){
      for(const dir of [0,1]){
        s.put("beacon"+side+"."+dir,lantern,[dir?side*11:21,1,dir?21:side*11],{form:1,colour:0})
      }
    }
    return s.parts
  },
  cameras:[
    camera("lunar","揽月塔",[57,71,152],[0,45,0],47),
    camera("spiral","拾级",[.5,6.5,8.5],[-4,4,4],76),
    camera("moon","七层临风",[12,80,18],[0,75,6],66),
    camera("altar","台下",[50,22,70],[0,11,0],47),
  ],
})
