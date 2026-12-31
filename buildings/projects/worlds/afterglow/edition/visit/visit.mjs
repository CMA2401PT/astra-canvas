#!/usr/bin/env node
// 离线只读。图像、文字和查询结果都写到标准输出。
import {open} from "./open.mjs"
import {readPlate,readBridgeLights,address,camera,starView,postcard} from "./sight.mjs"
import {printView} from "./photo.mjs"

const welcome=`远航 · 和你看同一颗太阳

这里给你留了一扇窗。没有需要完成的事。
想从哪里开始都好。也可以坐一会儿就走。

  node visit.mjs places
  node visit.mjs look traveler
  node visit.mjs photo voyage > voyage.png
  node visit.mjs postcard bookroom
  node visit.mjs walk pier left --half
  node visit.mjs ray left blue
  node visit.mjs ray right blue
  node visit.mjs ray return lash
  node visit.mjs star 99
  node visit.mjs lights
  node visit.mjs letter

输入 node visit.mjs help 查看其他走法。这里不会记录你去了哪儿。`

const manual=`在 Visit 目录运行 node visit.mjs 命令，会从同目录的 world.js 读图。

places                     查看地点、落脚点、眼睛和目标坐标
cameras                    查看机位的原始位置、朝向和镜头
look 眼睛 [目标]           用字符画一幅小景，可加 --width=84
photo 眼睛 [目标]          把 PNG 写到标准输出，可加 --width=1280 --height=720 --fov=46
postcard 眼睛 [目标]       生成本地链接，用随图的 Room 从这里看
cell x,y,z                 查一格的建筑来源和材质，空气返回 null
ray 眼睛 目标              看视线先碰到什么，加 --glass 让薄玻璃也挡住视线
walk 起点 终点             在实际方块上找最短步行路线，加 --path 取回逐步坐标
near 落脚点                查看下一步能往哪边走
star 1…160                 从闲星室的两张座位分别寻找能看到这颗星的视线
sky                        查看闲星室全部星星的方块坐标
steps                      查看悬弧亭可点亮的 14 处踏点
lights                     沿登云方向，读天梯上 240 对灯
letter                     读月居地板下的铜版信

眼睛和目标都可以写地名、机位或 x,y,z。目标还可以写 sun、artificial、blue、red、lamp、model、lash。
地名与机位重名时，机位前加 @。例如 left 是月居左座，@left 是闲星室的左侧机位。
--fov=46 指定透视视角，--ortho=80 指定正交画面的高度为 80 格。两者择一。
walk 和 near 只用有脚点的地名或脚底坐标。+X 向东，+Y 向上，+Z 向南。
默认每步最多升降一格，--half 限为半格。飞机内可从 cabin 走向 faster 或 mate。
保存照片可用 node visit.mjs photo right > right.png。`

function main(){
  const args=process.argv.slice(2),get=k=>args.find(a=>a.startsWith("--"+k+"="))?.split("=")[1]
  const [op,a,b]=args.filter(t=>!t.startsWith("--"))
  if(op==="help"||op==="-h"||args.includes("--help")){console.log(manual);return}
  if(!op){console.log(welcome);return}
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
    case "lights":console.log(readBridgeLights(g));return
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
