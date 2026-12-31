#!/usr/bin/env node
// Offline and stateless. Read only. PNG and JSON are written to stdout.
import {open} from "./open.mjs"
import {readPlate,address,camera,starView,postcard} from "./sight.mjs"
import {printView} from "./photo.mjs"

const welcome=`远航   /   1.08 格

这里给你留了一扇窗。没有需要完成的事。
想从哪里开始都好。也可以坐一会儿就走。

  node visit.mjs places
  node visit.mjs look traveler
  node visit.mjs photo right > right.png
  node visit.mjs postcard bookroom
  node visit.mjs walk pier left
  node visit.mjs ray left blue
  node visit.mjs ray return lash
  node visit.mjs star 99
  node visit.mjs letter

help 可以查看其他走法。这里不会记录你去了哪儿。`
const manual=`places                     落脚点与眼睛坐标
cameras                    相机的原始位置、朝向和视角
look 眼睛 [目标]           文本小景，可加 --width=84
photo 眼睛 [目标]          PNG 写到标准输出。可加 --width=1280 --height=720 --fov=46
postcard 眼睛 [目标]       在随图的 Room 里从这个位置看，返回本地链接
cell x,y,z                 一格的建筑来源和材质，空气返回 null
ray 眼睛 目标              第一次相交。加 --glass 可让薄玻璃挡住视线
walk 起点 终点             在实际方块上寻路。加 --path 可取回逐步坐标
near 落脚点                目前能往哪边走
star 1…160                 两边看同一颗星，找一条可达的视线
sky                        闲星室全部星星的方块坐标
steps                      悬弧亭的 14 处可亮踏点
letter                     读出夹在两张坐垫下的铜版

眼睛可以是地名、机位或 x,y,z。目标接受同样的坐标，也可用 sun / blue / red / lamp / model / lash。
walk 和 near 使用脚底坐标，+X 向东、+Y 向上、+Z 向南。过道、前窗和邻座在飞机内。
默认单级最高一格，--half 可限制为半格。--path 只对当前查询生效。
地名与相机重名时，用 @ 选相机。--ortho=80 用正交镜头，画面高度为 80 格。`

function main(){
  const args=process.argv.slice(2),get=k=>args.find(a=>a.startsWith("--"+k+"="))?.split("=")[1]
  const [op,a,b]=args.filter(t=>!t.startsWith("--"))
  if(!op||op==="help"){console.log(op?manual:welcome);return}
  const g=open(),m=g.metadata
  const write=data=>console.log(JSON.stringify(data,null,2))
  const feet=name=>address(g,name,"feet").map((n,i)=>i===1?n:Math.floor(n))
  const limit=args.includes("--half")?.5:1
  switch(op){
    case "places":return write({stops:m.stops,targets:m.targets})
    case "cameras":return write(m.cameras)
    case "sky":return write({seed:m.skySeed,stars:m.stars})
    case "steps":return write(m.keys.map(([x,y,z])=>[x,y+1,z]))
    case "star":return write(starView(g,Number(a)))
    case "letter":console.log(readPlate(g)+"\n\n—— "+m.plate.author);return
    case "cell":return write(g.block(...address(g,a)))
    case "ray":return write(g.ray(address(g,a),address(g,b),{glass:args.includes("--glass")}))
    case "walk":{
      const from=feet(a),to=feet(b)
      const {path,...result}=g.walk(from,to,{limit})
      if(path&&args.includes("--path"))result.path=path
      if(!path)process.exitCode=2
      return write({from,to,...result})
    }
    case "near":{
      const from=feet(a)
      if(!g.standing(...from))throw Error("脚下没有完整的落脚处。")
      const moves={}
      for(const [id,dx,dz] of [["E",1,0],["S",0,1],["W",-1,0],["N",0,-1]]){
        const next=g.step(...from,dx,dz,limit)
        if(next)moves[id]=next
      }
      return write({from,moves})
    }
    case "postcard":
    case "photo":
    case "look":{
      if(op==="photo"&&process.stdout.isTTY)throw Error("把照片重定向到文件，例如 node visit.mjs photo right > right.png")
      const cam=camera(g,a,b,get("fov"),get("ortho"))
      if(op==="postcard"){
        const url=new URL("../Room/index.html",import.meta.url)
        url.hash=postcard(cam)
        console.log(url.href)
        return
      }
      if(op==="look")console.log(cam.eye.join(",")+"  →  "+cam.target.join(","))
      process.stdout.write(printView(g,cam,get("width"),op==="look",get("height")))
      return
    }
    default:throw Error(manual)
  }
}
try{main()}catch(e){console.error(e.message);process.exitCode=1}
