import {defineBuilding} from "astra-canvas"
import {Workshop,camera} from "../joinery.ts"
import {enamels} from "../lacquer.ts"
import {markers,offset,answers,entrance} from "./guide.ts"

export default defineBuilding({
  name:"灯会帖 · 迎宾与街牌", namespace:"new-year-host",environment:"ink",
  palette:{
    ...enamels("brass lamp candle wood mortar lacquer teal tile hip redPad goldPad jadePad book"),
    south:{name:"南向路引",color:"#66302a",pattern:"plank"},
    north:{name:"北向路引",color:"#66302a",pattern:"plank"},
    west:{name:"西向路引",color:"#66302a",pattern:"plank"},
    east:{name:"东向路引",color:"#66302a",pattern:"plank"},
  },
  build(){
    const s=new Workshop()
    s.box("invitation","book",entrance)
    s.box("book-light","candle",[entrance[0],64,entrance[2]])
    for(const [i,[x,y,z,face,,attached]] of markers.entries()){
      const id="way-"+i
      if(!attached){
        const [dx,,dz]=offset[face]
        const x0=x-dx,z0=z-dz
        s.box(id+"-foot","mortar",[x0,y-1,z0])
        s.box(id+"-body","lacquer",[x0,y,z0])
        s.box(id+"-glow","lamp",[x0,y+1,z0])
        s.box(id+"-tile","hip",[x0-dz,y+2,z0-dx],[x0+dz,y+2,z0+dx])
        s.box(id+"-top","brass",[x0,y+2,z0])
      }
      s.box(id+"-legend",face,[x,y,z])
    }
    for(const [i,p] of answers.entries())s.box("answer-"+i,["redPad","goldPad","jadePad"][i],p)
    return s.parts
  },
  cameras:[camera("spawn","八方来春",[.5,66.62,58.5],[0,76,-89],72)],
})
