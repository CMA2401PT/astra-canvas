// 从 AstraCanvas 的实际体素表构造离线相机。访客只需要解压成品，重建时才需要 Node 和打包工具。
import { cpSync, mkdirSync, writeFileSync, copyFileSync } from "node:fs"
import { resolve, join } from "node:path"
import { build } from "esbuild"
import { composeProject, evaluateProject as rasterize } from "astra-canvas/engine"
import scene from "../scene.ts"
import { offset } from "../../voyage/craft.ts"
import { pastEye, otherEnd } from "../../voyage/sites.ts"
import { shore, offshore, mast, launch, lift, gallery, walker, sun } from "../stations.ts"
import { travelerEye } from "../../voyage/traveler/scene.ts"
import { leaf } from "../../voyage/letter/scene.ts"
import { eyes, feet, blue, lantern, lamp, plate as plateAnchor } from "../moon/seats.ts"
import { seat, treads } from "../../voyage/rest/scene.ts"
import { pair, shellSeed, skyAtlas } from "../../voyage/shell/stars.ts"
import { repriseStops } from "../../voyage/reprise/plan.ts"
import { bridgeLights } from "../ascent/lights.ts"
import { island, leftSeat, rightSeat } from "../valley/site.ts"
import { clockDeck, lightDeck } from "../valley/towers.ts"
import { pack, serialize } from "../../../../../tools/visit/pack.mjs"
import { verifyReprise } from "../../voyage/reprise/verify.mjs"

function invitation(cameras) {
  const stops = {}
  function add(id,name,feet,camera,eye) {
    const [x,y,z]=feet??[0,0,0]
    stops[id]={name,feet,eye:eye??[Math.floor(x)+.5,y+1.62,Math.floor(z)+.5],camera}
  }
  add("mast","桅楼 · 初见",mast,"nest")
  add("pier","海螺东码头",offset(offshore,[-142,7,108]),"pearl")
  add("ball","掷球的孩子",offset(offshore,[-109,14,169]),"pitch")
  add("catch","接球的地方",offset(offshore,[-100,16,163]),"pitch")
  add("bookroom","第一座书廊",[-77,61,-16],"bindery")
  add("second","赶在昨天以前",[-2,133,-76],"yesterday")
  add("third","在纸上读过的太阳",[84,187,-89],"text")
  add("printer","印务所门前",[15,12,205],"press-door")
  add("paper","窗上的曙光",[15,15,162],"press-glass")
  add("garden","临海花园",[-211,36,173],"flowers")
  add("clock","午夜钟表厂",[160,7,16],"clock-hall")
  add("alley","白石巷上端",[-219,506.5,77],"wind-stair")
  add("cabin","协和客机 · 过道",[11,492.5,237],"swift-aisle")
  add("faster","协和客机 · 舷窗",[79,512.5,256],"swift-window")
  add("mate","协和客机 · 邻窗",[77,511.5,257],"swift-companion")
  add("skylight","两颗太阳 · 金色地钉",[457.5,32,24.5],"library-skylight")
  add("twin","两颗太阳 · 蓝色地钉",[456.42,32,24.5],"library-skylight",[456.42,33.62,24.5])
  add("wharf","鲜花码头",[-583,5,259],"valley-jetty")
  add("bell","雪谷钟楼",offset(island,clockDeck),"valley-midnight")
  add("beacon","海灯",offset(island,lightDeck),"valley-watch")
  add("scope","望远镜",offset(offshore,[-185,32,93]),"crest")
  add("court","悬弧亭",[111,7,103],"exit")
  add("stone","弧阶",[109,7,103],"exit")
  add("start","登云",[-83,7,62],"book")
  add("fork","云上的岔口",[-119,769,84],"reprise")
  add("scarf","旅人身旁",[-149,769,91],"guard")
  add("traveler","从她的眼睛",null,"first-sight",offset(walker,travelerEye))
  add("return","从太阳那边",null,"return",offset(otherEnd,lift))
  add("door","暖屋登船口",[-112,898,-25],"deck")
  add("west","雪谷桥头",[-265,12,92],"valley-foot")
  add("east","书城桥头",[255,12,85],"library-hour")
  add("reading","一万册书",[455,32,26],"library-desks")
  for (const [i,id] of ["left","right"].entries()) {
    const at=offset(shore,pair[i]), p=offset(island,[leftSeat,rightSeat][i])
    const which=i?"右座":"左座"
    add("shell-"+id,"闲星室 · "+which,[at[0],7,at[2]],id,at)
    add("snow-"+id,"雪谷 · "+which,p,"valley-"+id,offset(p,[0,1.62,0]))
    add(id,"日出 · "+which,feet[i],"window-"+id,eyes[i])
  }
  for(const [key,name] of Object.entries({entry:"回廊入口",before:"天亮之前",line:"一线金",dawn:"天亮了"})){
    add(key,name,offset(gallery,repriseStops[key]),key==="entry"?"reprise-gallery":"reprise-"+key)
  }
  const stars=skyAtlas().map(s=>({...s,cell:offset(shore,s.cell),source:"shell/idle-s-"+s.number}))
  const targets={sun,red:launch,blue,lash:offset(lift,pastEye),lamp:lantern,
    model:lamp,artificial:[455.5,83.5,-7.5]}
  const plate={...leaf,corner:offset(plateAnchor,leaf.origin),one:"voyage-letter::gold",zero:"voyage-letter::keel",author:"240"}
  return {title:scene.name,stops,targets,cameras,plate,bridgeLights,keys:treads.map(p=>offset(seat,p)),stars,skySeed:shellSeed}
}

const out=resolve(process.argv[2]??"out/daybreak/gift")
const visit=join(out,"Visit")
mkdirSync(visit,{recursive:true})
cpSync(new URL("./Book/",import.meta.url),out,{recursive:true})
const {project,warnings}=composeProject(scene)
const raw=rasterize(project)
console.log("已落格",raw.cells.length/5,raw.sources.length,warnings,raw.warnings.slice(0,5))
const world=pack(raw,project.palette,invitation(project.scene.cameras))
const {materials,sources,...book}=world.metadata
console.log("范围",book.size,book.origin)
const bytes=serialize(world,join(visit,"world.js"))
console.log("二进制地图",bytes)
writeFileSync(join(visit,"atlas.json"),JSON.stringify(book,null,2)+"\n")
for(const file of ["grid","sight","open","visit","photo","bricks","trace"])
  copyFileSync(new URL("../../../../../tools/visit/"+file+".mjs",import.meta.url),join(visit,file+".mjs"))
cpSync(new URL("./Room/",import.meta.url),join(out,"Room"),{recursive:true})
await build({entryPoints:[new URL("../../../../../tools/visit/browser.mjs",import.meta.url).pathname],outfile:join(out,"Room/reader.js"),
  bundle:true,format:"iife",globalName:"Voyage",target:"es2022",charset:"utf8"})
const dawn=verifyReprise(raw,gallery)
console.log("回弧",dawn)
writeFileSync(join(visit,"sunrise.json"),JSON.stringify(dawn,null,2)+"\n")
