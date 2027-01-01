import { grain, tau } from "@/shared/lib/joinery.ts"
import { Mason, type Dye } from "./stone.ts"

// 院落按开间和楼层定标。狭长山墙贴住主街，低屋把长坡朝向海面，留出后排的屋脊。
type Lot = [number,number,number,number,number,number,number]
const plaster:Dye[]=["sand","terra","cream","blush","copper","silver","saffron","sand"]
const tiles:Dye[]=["terra","rose","copper","teal","blue","terra","rose","copper"]
const low:Lot[]=[
  [-147,7,-21,3,22,4,1],[-117,7,-26,3,17,3,0],[-159,7,9,2,20,2,3],
  [-145,7,22,3,24,2,0],[-105,23,-61,3,26,3,1],[-77,23,-56,2,24,2,2],
  [-142,23,-58,4,26,3,2],[-151,41,-92,2,24,4,3],[-119,41,-94,4,21,4,1],
  [-83,41,-94,3,20,3,0],[-52,7,-99,3,27,6,2],[-21,7,-121,4,32,4,0],
  [18,7,-131,4,23,6,1],[11,7,-97,3,22,4,3],[-19,7,-97,3,18,5,3],
]
const canal:Lot[]=[
  [-5,7,-7,3,25,4,3],[23,7,-2,3,25,3,1],[65,7,1,4,24,3,0],
  [-9,7,22,3,20,3,0],[18,7,29,3,25,2,3],[52,7,29,4,24,2,2],[77,7,24,2,21,3,1],
  [49,7,-39,2,28,6,1],[72,7,-47,3,33,4,0],[111,7,-35,2,27,4,2],
  [116,7,36,2,20,2,3],[148,7,41,3,19,2,0],[178,7,38,3,26,3,1],[204,7,38,2,23,2,0],
]
const hill:Lot[]=[
  [152,69,-130,4,33,4,0],[197,69,-124,3,26,4,1],
  [147,47,-88,3,29,4,0],[176,47,-90,3,30,6,2],[201,47,-87,2,26,4,1],
  [160,27,-46,5,32,4,2],[198,27,-41,3,26,3,1],[201,7,-3,3,26,4,1],
]

// 低矮的护壁、高处的百叶和略带弧度的窗楣都向街面出挑一格。
function townhouse(g:Mason,[X,Y,Z,bays,d,levels,style]:Lot) {
  const s=Math.round(grain(X,Z,77)*97), gable=style%2===1
  const w=4*bays, z0=Z-Math.floor(d/2), z1=Z+Math.floor(d/2)
  const tall=style===2?11:10
  const top=Y+tall*levels
  const wall=plaster[s%plaster.length], roof=tiles[(s+2)%tiles.length]
  const dark=roof==="teal" || roof==="blue"
  const timber:Dye=style===1?"oak":"ash"
  for(let f=0;f<levels;f++) {
    const h=Y+tall*f
    if(f>0) {
      // 临窗有能放置书桌的楼板，中间留给木梯。
      g.box("oak",X-w+1,h-1,z0+1,X+w-1,h-1,z1-1)
      g.box(null,X-w+2,h-1,z0+2,X-w+4,h-1,z0+10)
    }
    for(let k=0;k<tall;k++) {
      const y=h+k
      for(let z=z0;z<=z1;z++) for(const side of [-1,1]) {
        const q=(z-z0)%7, x=X+w*side
        let col:Dye=k===0 || k===tall-1?timber:wall
        if(q>=2 && q<5 && k>2 && k<tall-2) {
          const lit=grain(Math.floor(z/7),X+7*f,16)
          col=lit<.42?"indigo":lit>.84?"honey":k===5?"oak":"dusk"
        }
        g.set(x,y,z,col)
        if((z===z0 || z===z1) && k>0 && k<tall-1) g.set(x+side,y,z,k%3?"sand":"cream")
      }
      for(let u=-w;u<=w;u++) {
        const x=X+u, p=u+w, off=p%8-4, j=Math.floor(p/8)
        const light=grain(j+X,f,s)
        let col:Dye=k===0?"ash":k===tall-1?"oak":wall
        const door=!f && j===Math.floor(bays/2) && Math.abs(off)<=1
        const window=Math.abs(off)<=2 && k>1 && k<tall-2 && (k<tall-3 || Math.abs(off)<2)
        if(window) col=k===tall-5 || off===0?"walnut":light>.71?"honey":light>.26?"dusk":light>.14?"indigo":"frost"
        if(!door || k>5) g.set(x,y,z1,col)
        g.set(x,y,z0,window && light>.36?"blue":col)
        if(Math.abs(off)===4) g.set(x,y,z1+1,style===1?"oak":k%3?"sand":"cream")
        if(k===tall-1 || k===tall-2 && Math.abs(off)>2) g.set(x,y,z1+1,k===tall-1?"bronze":"cream")
        if(!door && Math.abs(off)===3 && k>1 && k<tall-3) g.set(x,y,z1+1,dark?"oak":s%3?"deep":"wine")
        if(Math.abs(off)<=2 && k===1 && !door) {
          g.set(x,y,z1+1,"cream")
          if(light<.44) {
            g.set(x,y+1,z1+2,off%2?"leaf":"fern")
            if(grain(u,k,s)>.52) g.set(x,y+2,z1+2,off%3?"bloom":"petal")
          }
        }
        if(k===0 && f && light>.52) {
          const rail=style===0 || f===levels-1
          for(let v=1;v<=(rail?3:1);v++) g.set(x,y-1,z1+v,v===3?"cream":"oak")
          if(rail) {
            if(!(u%2)) g.set(x,y,z1+3,"night")
            g.set(x,y+1,z1+3,"brass")
          }
        }
      }
    }
    if(f+1<levels) {
      for(let k=0;k<tall;k++) for(let p=0;p<3;p++) g.set(X-w+2+p,h+k,z0+2+k,"pear")
    }
    const desk=X+w-4
    g.box("walnut",desk-1,h,z1-7,desk+1,h+1,z1-3)
    g.set(desk,h+2,z1-5,"ivory")
    g.set(desk,h+2,z1-4,"honey")
    if(w>=11) {
      g.box("book",X+w-1,h+1,z0+1,X+w-1,h+6,z0+8)
      g.box("walnut",X+w-2,h+7,z0+1,X+w-1,h+7,z0+8)
    }
  }
  const half=gable?w:Math.floor(d/2)
  const pitch=(gable?.74:.57)+grain(X,Z,12)*.18
  for(let u=-w-2;u<=w+2;u++) for(let v=z0-2;v<=z1+2;v++) {
    const r=Math.abs(gable?u:v-Z)
    const h=top+Math.round((half+2-r)*pitch)
    const x=X+u
    if(gable && (v===z0 || v===z1) && Math.abs(u)<=w ||
       !gable && Math.abs(u)===w && v>=z0 && v<=z1) {
      for(let y=top;y<h;y++) {
        const hole=Math.hypot(r,y-top-3)
        g.set(x,y,v,hole<2.4?"honey":hole<3.25?"oak":wall)
      }
    }
    const verge=Math.abs(u)===w+2 || v===z0-2 || v===z1+2
    const color=grain(x,v,11)
    let dye:Dye=color>.72?dark?"deep":"rose":roof
    if(!((gable?v:u)%5)) dye=dark?"jade":"terra"
    if(r===0) dye="copper"
    if(verge) dye="walnut"
    g.set(x,h,v,dye)
    if(verge || r===0) g.set(x,h-1,v,"brass")
    if(verge && r===0) g.set(x,h+1,v,"gold")
  }
  // 正面向海的一排虎头窗，三角檐下嵌两扇玻璃。
  if(!gable) for(let u=4-w;u<w;u+=13) {
    for(let x=u-3;x<=u+3;x++) {
      const h=top+8-Math.abs(x-u)
      for(let y=top+2;y<h;y++) g.set(X+x,y,z1-2,Math.abs(x-u)===1 && y>top+3?"honey":"oak")
      g.box("deep",X+x,h,z1-6,X+x,h,z1-1)
      g.set(X+x,h,z1-1,"cream")
    }
  }
  const chimney=X+w-5
  const y=top+Math.floor(half*pitch)+5
  g.box("rose",chimney-1,top,z0+3,chimney+1,y,z0+5)
  g.box("sand",chimney-2,y-2,z0+2,chimney+2,y-1,z0+6)
  g.set(chimney,y,z0+4,"night")
  if(style===0 || style===3) {
    for(let u=-w+1;u<w;u++) for(let v=1;v<=6;v++) {
      const h=Y+8-Math.floor(v*.55)
      g.set(X+u,h,z1+v,Math.floor((u+w)/3)%2?"ivory":dark?"teal":"rose")
      if(v===6) g.set(X+u,h-1,z1+v,Math.floor((u+w)/3)%2?"cream":dark?"deep":"wine")
    }
  }
}

export function town() {
  const blocks=[low,canal,hill].map((lots,i)=>{
    const g=new Mason()
    for(const house of lots) townhouse(g,house)
    return g.finish(["hill-west","canal","hill-east"][i],["铜板街","帆布廊","排字坡"][i])
  })
  return blocks
}
