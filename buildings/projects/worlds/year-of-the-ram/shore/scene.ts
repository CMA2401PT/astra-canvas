import { defineBuilding, type Sample } from "astra-canvas"
import { camera, clamp, Workshop } from "../joinery.ts"
import { enamels } from "../lacquer.ts"
import { R, base, idx, kind, height, prepare, rockField, terrain, wet } from "./relief.ts"

const shallows=["river1","river2","river3","river4","river5","river6"]
const bed=["reef","reef","deep","deep","indigo","night"]
const vein=["coal","crag","basalt","dusk","rock","ash","flint","mist"]
function stratum({local:[X,Y,Z],random}:Sample){
  const x=Math.floor(X),y=Math.floor(Y),z=Math.floor(Z),i=idx(x,z)
  const h=height[i],c=terrain[i],rock=rockField[i]/255
  if(y>h)return
  if(y<=60){
    if(h>60)return y<60?"dusk":c===kind.flat?"mortar":"rock"
    const depth=Math.floor(wet[i]*.0234)
    if(y===57)return bed[depth]
    if(Math.abs(x)===R||Math.abs(z)===R)return "rim"
    if(y===58&&depth<2&&random()<.105)return random(5)<.05?"light":"mint"
    return shallows[depth]
  }
  if(y<base[i])return
  if(c===kind.flat)return y>=64?"ash":"mortar"
  if(c===kind.quay||c===kind.route){
    if(y<64)return y===63?"tile":y===62?"flint":"dusk"
    if(c===kind.route)return random()>.82?"flint":"silver"
    if(Math.abs(x)%6===0&&Math.abs(z)%6===0)return "pearl"
    return random()>.5?"ash":"silver"
  }
  if(y===h&&h>61&&h-base[i]<9){
    const t=rock*.66+random()*.34
    return t<.36?"fern":t<.53?"grass":t<.8?"meadow":"grass"
  }
  // 陡壁上青黑的竖劈，时而穿过岩层的浅色脉络。
  const arg=Math.sin(y*.19+z*.05+x*.12+rock*3)
  const m=clamp(.54*rock+.24*random(4)+.052*arg+.18*(h-y<2?1:0)+.21*(y-84)/100)
  return vein[Math.floor(m*7.999)]
}
export default defineBuilding({
  name:"霁川 · 石笋峰林和青碧水道",namespace:"jin-river",environment:"ink",seed:3885,
  palette:{
    ...enamels("mortar mint indigo night ash grass fern meadow silver flint tile pearl coal dusk light"),
    river1:{name:"砂洲",color:"#269d9e",pattern:"water",opacity:.88},
    river2:{name:"水榭",color:"#1a838e",pattern:"water",opacity:.9},
    river3:{name:"桂舟",color:"#17647e",pattern:"water",opacity:.9},
    river4:{name:"摇金",color:"#134d6b",pattern:"water",opacity:.94},
    river5:{name:"月波",color:"#133f5c",pattern:"water",opacity:.94},
    river6:{name:"深蓝",color:"#173354",pattern:"water",opacity:.94},
    deep:{name:"石青",color:"#183858",pattern:"tile"},
    reef:{name:"礁岩",color:"#2f6978",pattern:"brick"},
    rim:{name:"池沿",color:"#1b506d",pattern:"glass",opacity:.85},
    rock:{name:"灰岩",color:"#626679",pattern:"grain"},
    crag:{name:"峰岩",color:"#3b4256",pattern:"grain"},
    basalt:{name:"石髓",color:"#404753",pattern:"grain"},
    mist:{name:"白霜",color:"#acb7b3",pattern:"grain"},
  },
  fills:{shore:{name:"山水叠色",preview:"river4",apply:stratum}},
  build(){
    prepare()
    const s=new Workshop()
    // 小块只采样到本地最高点，山峰底部留出一层封闭的岩壳。
    for(let x=-R;x<=R;x+=28)for(let z=-R;z<=R;z+=28){
      const a=Math.min(R,x+27),b=Math.min(R,z+27)
      let y=60
      for(let u=x;u<=a;u++)for(let v=z;v<=b;v++)y=Math.max(y,height[idx(u,v)])
      s.box("bank-"+x+"."+z,"shore",[x,57,z],[a,y,b])
    }
    return s.parts
  },
  cameras:[
    camera("north","总平",[.5,600,.51],[.5,60,.5],45,529),
    camera("ridge","山外",[255,285,493],[0,67,-5],49),
  ],
})
