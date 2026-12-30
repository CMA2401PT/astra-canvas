import { defineBuilding, type Point, type Sample } from "astra-canvas"
import { camera, clamp, pi, Workshop } from "../joinery.ts"
import { enamels } from "../lacquer.ts"

function bridge({local:[X,Y,Z],params:{length,half,rise,red}}:Sample){
  const x=Math.floor(X),z=Math.floor(Z),y=Math.floor(Y)
  // 在对角桥上，横、纵坐标投影到相邻两条格线上。所有桥面每格高差至多半砖。
  const w=Math.abs(z), edge=half-w
  if(x<0||x>length)return
  const t=clamp((x-3)/(length-6))
  const step=Math.round(2*rise*Math.sin(pi*t))
  const h=Math.floor(step/2),cap=step%2,top=h+cap,down=h-y
  const p=Math.min(x,length-x), spine=Math.abs(x-length*.5)
  const d=Math.abs(Math.round((x-2)/((length-4)/6))*(length-4)/6 + 2-x)
  const post=d<=.54
  const rim=red?"cinnabar":"frost",foot=red?"wine":"teal"
  if(edge<1){
    if(y>top){
      if(y===top+1)return post?rim:red?"rail":"wall"
      if(y===top+2)return post?"brass":red?"ledge":"step"
      if(y===top+3&&post)return "lantern"
      return
    }
    if(y===top)return post?"brass":rim
    if(y===top-1)return red?"wine":"flint"
    if(y===top-2&&post)return "lamp"
  }
  if(y>h){
    if(y===h+1&&cap)return red?"slat":edge===1?"step":"curb"
    return
  }
  if(!down){
    if(edge<=1)return rim
    if(edge<=2)return post?"lamp":"brass"
    if(edge===3)return foot
    if(w<=1&&spine<3)return (w+spine)<=1?"candle":"brass"
    if((w===0&&p%6===1)||(p<2&&w%5===0))return "candle"
    return red?"board":(w===0||w===half-4)?"flint":"silver"
  }
  // 椭圆券底，券口两道包边和倒挂月牙。
  const archX=spine/(length*.43), curve=Math.sqrt(Math.max(0,1-archX*archX))
  const underside=archX>=1?-5:Math.min(h-2,Math.floor(-5+(rise+2.55)*curve))
  const k=y-underside
  if(k<0 || y< -5)return
  if(edge===0&&p>3)return k===0&&spine<1?"brass":undefined
  if(k===0)return spine<1||post?"candle":red?"lacquer":"pearl"
  if(k===1)return red?"brass":"ash"
  if(edge===1||p<4)return k===2?rim:foot
  if(archX>=1||down<3)return red?"wood":"mortar"
}

export interface Crossing {
  id:string; from:[number,number]; to:[number,number]; half:number; rise:number; red?:boolean
}
// (x,z) 是起、终落脚的格号，以 +X 为局部前向。对角桥只旋转几何，不旋转告示文字。
export const crossings: Crossing[] = [
  {id:"sky", from:[0,-9], to:[0,-51], half:11, rise:4},
  {id:"market", from:[0,85], to:[0,113], half:10, rise:3},
  {id:"west", from:[-47,38], to:[-77,38], half:8, rise:3},
  {id:"east", from:[47,38], to:[77,38], half:8, rise:3},
  ...[-1,1].flatMap(x=>[-1,1].map(z=>({
    id:(z>0?"south-":"north-")+(x>0?"east":"west"),from:[33*x,38+33*z] as [number,number],
    to:[76*x,38+76*z] as [number,number],half:5,rise:5,red:true
  }))),
]

export function span(s:Workshop,{id,from:[x,z],to:[X,Z],half,rise,red}:Crossing,y=64){
  const length=Math.round(Math.hypot(X-x,Z-z)), angle=-Math.atan2(Z-z,X-x)*180/pi
  const end=red?1:0
  const local=new Workshop()
  local.box("vault","arc",[0,-5,-half],[length,Math.max(rise+3,4),half],{length,half,rise,red:end})
  if(half>6){
    for(const side of [-1,1])for(const offset of [5,length-5]){
      const t=clamp((offset-3)/(length-6))
      const top=Math.ceil(Math.round(2*rise*Math.sin(pi*t))/2)
      const j=side+"-"+offset
      const w=side*half
      local.box("base"+j,"frost",[offset-1,top-1,w-side],[offset+1,top,w+side])
      local.box("hub"+j,"bronze",[offset,top+1,w],[offset,top+2,w])
      local.box("post"+j,"lacquer",[offset,top+3,w],[offset,top+7,w])
      local.box("spar"+j,"wood",[offset-1,top+7,w-side*2],[offset+1,top+7,w])
      local.box("roof"+j,"hip",[offset-1,top+8,w-side*2],[offset+1,top+8,w])
      local.box("tip"+j,"brass",[offset,top+8,w])
      local.box("topknot"+j,"knot",[offset,top+9,w])
      local.box("tassel"+j,"rail",[offset,top+3,w-2*side])
      local.box("shade"+j,"red",[offset,top+4,w-2*side],[offset,top+6,w-2*side])
      local.box("wick"+j,"lamp",[offset,top+5,w-2*side])
    }
  }
  const p:Point=[x,y,z]
  s.add(id,p,local.parts,angle)
}
export const archPalette=enamels("frost brass rail wall ledge step lantern wine flint lamp slat curb candle board silver lacquer wood mortar pearl ash cinnabar teal hip bronze knot red")
export const archFills={arc:{name:"半砖缓坡、月拱和临水石栏",preview:"pearl",apply:bridge}}
export default defineBuilding({
  name:"八座月桥",namespace:"eight-arches",environment:"ink",palette:archPalette,fills:archFills,
  build(){
    const s=new Workshop()
    for(const b of crossings)span(s,b)
    return s.parts
  },
  cameras:[camera("row","桥侧",[39,72,-3],[2,65,-32],44),camera("span","月桥",[75,166,165],[0,64,38],46)],
})
