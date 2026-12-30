import type {Sample} from "astra-canvas"
import {Workshop,block} from "../joinery.ts"
import lantern from "../lantern/scene.ts"

// 悬钟分大小两排，钮、篆和钟乳用三种金属区别。地面八枚金键从北到南依次升音。
export const pitches=[6,8,10,13,15,18,20,22]

export function bell({local:[X,Y,Z],params:{big,num}}:Sample){
  const x=Math.abs(Math.floor(X)),z=Math.abs(Math.floor(Z)),d=x+z,r=Math.max(x,z),y=-Math.floor(Y)
  const h=big?6:3,dark=num%2?"bronze":"ochre",face=num%2?"amber":"brass"
  if(!y)return !r?"knot":undefined
  if(y===1)return !big?(!r?"brass":undefined):d<=1?"brass":undefined
  if(!big&&y===2&&r)return d===1?"bronze":undefined
  if(!big&&y===4&&r)return d===2?"brass":"lamp"
  if(r>1&&(!big||y<4||y<h&&d>2))return
  if(y===h+1)return !r?"lamp":d>2?"bronze":d===1?"ochre":"brass"
  if(y===h+2)return !x&&z===2?"brass":!r?"knot":undefined
  if(y>h)return
  if(r>1&&!(big&&y>=3&&d<4))return
  if(!x&&!z)return "candle"
  if(y===2)return d===2?dark:face
  if(y===h)return d===2?"brass":"bronze"
  if(x===0||z===0)return y===4?"lamp":dark
  if(y===3||y===5)return d===2?dark:"brass"
  return dark
}

export function bells(s:Workshop) {
  const t=new Workshop()
  // 钟架嵌入东麓。先退山留空，再以青瓦花窗垫出暗底。
  t.box("void","air",[-11,1,-17],[9,26,17])
  t.box("recess","tile",[8,-1,-16],[10,18,16])
  t.box("back","wine",[8,2,-11],[8,17,11])
  for(let z=-16;z<=16;z+=4){
    t.box("bars"+z,"teal",[7,1,z],[7,17,z])
    t.box("bars-cap"+z,"brass",[7,18,z])
    t.box("bars-light"+z,"lamp",[7,2,z])
  }
  for(let y=4;y<=16;y+=4)t.box("lattice"+y,"wood",[7,y,-16],[7,y,16])
  t.box("sill","mortar",[-10,-5,-14],[10,-1,14])
  t.box("slate","tile",[-10,0,-14],[10,0,14])
  t.box("yellow","brass",[-9,0,-13],[9,0,13])
  t.box("deck","board",[-8,0,-12],[8,0,12])
  t.box("runner","wine",[-7,0,-11],[1,0,11])
  t.box("carpet","red",[-6,0,-10],[0,0,10])
  for(const side of [-1,1]){
    const n=side*12
    t.box("post"+n,"lacquer",[4,0,n-1],[6,19,n+1])
    t.box("shoe"+n,"mortar",[3,0,n-2],[7,1,n+2])
    for(const y of [2,8,13,18,20]){
      t.box("ring"+n+"-"+y,y===8?"tile":"brass",[4,y,n-1],[6,y,n+1])
      t.box("glint"+n+"-"+y,"lamp",[3,y,n])
    }
    t.box("cap"+n,"tile",[2,19,n-1],[8,19,n+1])
    t.box("rail"+n,"rail",[-9,1,n+2*side],[2,1,n+2*side])
    t.box("rest"+n,"ledge",[-9,2,n+2*side],[2,2,n+2*side])
    t.box("horn"+n,"lacquer",[4,19,n+2*side],[6,20,n+4*side])
    t.box("horn-tip"+n,"brass",[4,21,n+3*side],[6,21,n+4*side])
    t.box("horn-rim"+n,"hip",[3,22,n+3*side],[7,22,n+4*side])
    t.box("eye"+n,"lamp",[3,20,n+3*side])
    t.box("string"+n,"knot",[5,16,n+4*side],[5,18,n+4*side])
    t.put("light"+n,lantern,[5,7,n+4*side],{form:2})
    t.put("desk-light"+n,lantern,[-8,1,n],{form:0})
    t.box("corner"+n,"brass",[-4,0,10*side],[-2,0,10*side])
  }
  for(const y of [8,18]){
    t.box("support"+y,"wood",[4,y-1,-11],[6,y+1,11])
    t.box("lintel"+y,"lacquer",[3,y,-11],[7,y,11])
    t.box("gold"+y,"brass",[4,y+1,-11],[4,y+1,11])
    t.box("cap-line"+y,"tile",[3,y+2,-13],[7,y+2,13])
    for(let z=-10;z<=10;z+=2)t.box("inlay"+y+"-"+z,z%4?"candle":"brass",[3,y,z])
  }
  t.box("crown","teal",[4,21,-13],[6,21,13])
  t.box("ridge","brass",[5,22,-13],[5,22,13])
  for(let i=0;i<3;i++)t.add("lower"+i,[5,17,7*i-7],[block("chime","bellForm",[-2,-8,-2],[2,0,2],{num:i,big:1})])
  for(let i=0;i<6;i++)t.add("higher"+i,[5,7,4*i-10],[block("chime","bellForm",[-1,-5,-1],[1,0,1],{num:i,big:0})])
  for(const [i,n] of pitches.entries()){
    const z=-7+i*2
    t.box("ice"+n,"ice",[1,-1,z])
    t.box("reed"+n,"tune"+n,[1,0,z])
    t.box("key"+n,"pearl",[0,0,z])
    t.box("tread"+n,"goldPad",[0,1,z])
    t.box("centre"+n,"brass",[-2,0,z])
    t.box("pin"+n,"lamp",[-6,0,z])
  }
  s.add("carillon",[208,64,38],t.parts)
}
