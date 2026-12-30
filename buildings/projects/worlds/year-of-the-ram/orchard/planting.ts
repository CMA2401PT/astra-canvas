import {type Sample} from "astra-canvas"
import {Workshop,cloud,noise} from "../joinery.ts"
import {ground,land,kind,rect} from "../shore/relief.ts"
import {rests} from "../cliffs/scene.ts"
import willow from "../willow/scene.ts"

// 第一批树按岸线和人行视线挑位置。类型为灯梅、垂柳、山松。
const banks=[
  [-175,-77,22,25],[-172,-64,16,17,1],[-177,-103,15,22,2],
  [-157,-53,16,20],[-133,-55,12,14,2],[-143,-116,20,22],[-130,-118,14,17,1],
  [-108,-62,20,23],[-98,-51,13,15,1],[-107,-43,14,16],
  [-96,-97,17,18],[-116,-103,16,20,2],[-100,-137,18,20,1],
  [-115,-148,19,22],[-138,-144,16,16,1],[-156,-138,24,26],
  [107,-146,17,20],[118,-176,14,15,2],[120,-141,20,24,1],[158,-143,24,23],
  [95,-113,16,18],[103,-92,17,20],[98,-68,11,14,1],[106,-57,20,20],
  [106,-39,16,18,1],[130,-41,14,15],[153,-39,20,22],[169,-36,15,17,1],
  [181,-60,17,18],[181,-52,13,15,2],[180,-77,18,19,2],[154,-122,14,17],
  [-183,5,22,21,1],[-181,23,17,18],[-183,59,21,24],[-181,86,18,22,1],
  [196,21,16,15],[196,57,18,18,1],[203,79,18,21],[198,94,13,13,2],
  [119,115,16,18],[135,114,16,19,1],[165,113,13,15],[184,115,17,21,1],
  [-149,108,14,17],[-132,111,16,19,1],[-98,108,17,20],
  [-128,128,17,18],[-190,150,19,22],[-186,163,12,15,1],[-105,136,17,19,1],
  [-97,164,16,17],[-119,185,16,24,1],[-137,190,12,13],
  [126,195,15,16,1],[148,193,16,19],[170,197,16,17,1],[191,158,18,20],[188,172,14,16],
  [27,214,15,17],[-27,214,16,18],
  [-75,5,14,12,1],[-76,65,12,12],[76,2,14,16],[77,72,15,13,1],
  [-39,-46,14,16,1],[44,-46,15,15,1],[-54,109,14,14],[42,109,13,15],
]
const reserves=[
  [-92,-51,93,114],[-186,117,-79,195],[79,136,191,194],[-193,194,-118,219],
  [-221,22,-184,55],[191,18,222,59],[-92,-211,92,-51],[-190,-121,-94,-33],
  [93,-132,186,-30],[78,-36,193,114],[-178,-38,-72,108],[-79,110,78,209],
  [-73,210,70,226],[85,-171,168,-153],[-171,-171,-85,-153],
  [151,-211,177,-160],[-177,-211,-150,-160],[-198,-215,-171,-163],
  [120,-213,144,-174],[-216,-79,-185,-61],[188,-95,218,-60],
  [178,-150,193,-128],[-237,66,-206,108],[194,108,213,137]
]
function reserved(x:number,z:number,d:number){
  if(rests.some(([u,,v,r])=>Math.hypot(x-u,z-v)<r+d+2))return true
  return reserves.some(([a,b,c,e])=>rect(x,z,a,b,c,e)<d)
}
function rough(x:number,z:number,r:number) {
  const h=ground(x,z)
  return Math.max(...[[0,r],[0,-r],[r,0],[-r,0]].map(([i,j])=>Math.abs(h-ground(x+i,z+j))))
}
export function plant(s:Workshop){
  const planted:number[][]=[]
  const tree=(x:number,z:number,h:number,w:number,t=0,lit=1)=>{
    const key="bough-"+x+"."+z
    planted.push([x,z,Math.max(4,w*.38)])
    s.put(key,willow,[x,ground(x,z)+1,z],{type:t,height:h,width:w,lights:lit},0,Math.round(noise(x,z)*100000))
  }
  for(const [u,v,h,w,t] of banks){
    let best=1e6,X=0,Z=0
    for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++){
      const x=u+a,z=v+b
      if(land(x,z)!==kind.wild||ground(x,z)<62)continue
      const k=Math.hypot(a,b)+rough(x,z,2)*.92
      if(k<best){best=k;X=x;Z=z}
    }
    if(best<1e5)tree(X,Z,h,w,t)
  }
  // 同片山的松林共用湿度场。低处有垂柳，山头留瘦松，背坡点几树浅色山樱。
  const candidates:number[][]=[]
  for(let z=-238;z<239;z++)for(let x=-238;x<239;x++){
    const n=noise(x,z,309),h=ground(x,z)
    if(n>.085||h<63||land(x,z)!==kind.cliff||reserved(x,z,3.5))continue
    const wind=cloud(x,z,28,668),slope=rough(x,z,2)
    if(slope>5)continue
    candidates.push([n+.016*slope-.041*wind,x,z,wind])
  }
  candidates.sort(([a],[b])=>a-b)
  let count=0
  for(const [,x,z,wind] of candidates){
    if(count>=160)break
    if(planted.some(([u,v,r])=>(u-x)**2+(v-z)**2<(r+4.6)**2))continue
    const pink=noise(x,z,96)<.115&&ground(x,z)<134
    const height=Math.floor(10+9*noise(x,z,69)+3*wind),width=Math.max(9,Math.min(17,Math.round(height*(pink?1.14:.74))))
    tree(x,z,height,width,pink?0:2,+pink)
    count++
  }
  // 灌丛和露石在同一地形上逐格扎根，绝不以平底椭球压到水上。
  for(let z=-248;z<249;z+=20)for(let x=-248;x<249;x+=20){
    const a=Math.min(x+19,248),b=Math.min(z+19,248)
    let y=200,Y=0
    for(let u=x;u<=a;u++)for(let v=z;v<=b;v++){
      if(land(u,v)!==kind.cliff&&land(u,v)!==kind.wild)continue
      const h=ground(u,v);if(h<62)continue
      y=Math.min(h,y);Y=Math.max(h,Y)
    }
    if(Y)s.box("thicket-"+x+"."+z,"tufts",[x,y+1,z],[a,Y+4,b])
  }
}

export function tufts({local:[X,Y,Z]}:Sample){
  const x=Math.floor(X),z=Math.floor(Z),h=ground(x,z)
  const dy=Math.floor(Y)-h
  if(dy<1||dy>4||h<62)return
  const c=land(x,z)
  if(c!==kind.cliff&&c!==kind.wild)return
  const m=cloud(x,z,3.9,145)*.67+.21*cloud(x,z,18,88)+.12*noise(x,z,45)
  if(m<.535||reserved(x,z,.5))return
  const k=noise(x,z,200)
  if(m>.661){
    if(dy>1+Math.floor((m-.661)*10+noise(x,z,7)))return
    const fern=h>85||cloud(x,z,9,972)<.5
    return fern?(k<.73?"leaves":"leaf"):k<.34?"orchard":k<.53?"spring":"leaf"
  }
  if(dy>1||k<.61||rough(x,z,1)>3)return
  if(k<.67)return "orchard"
  if(k>.987&&h<80)return "lamp"
  return k>.91?"leaf":k>.84?"leaves":"moss"
}
