// Run from AstraCanvas. Creates a transportable, offline copy of the voxels
// that are also exported to Minecraft. Studio backdrops are excluded.
import assert from "node:assert/strict"
import { mkdirSync,writeFileSync,copyFileSync } from "node:fs"
import { resolve,join } from "node:path"
import { rasterize,composeProject } from "astra-canvas"
import world from "../scene.ts"
import {offset} from "../craft.ts"
import {delta,home,launch,morning,shore,otherEnd,pastEye} from "../sites.ts"
import {midway} from "../causeway/path.ts"
import {blueStar,windowEyes,windowFeet} from "../window/scene.ts"
import {leaf} from "../letter/scene.ts"
import {seat,treads} from "../rest/scene.ts"
import {repriseStops} from "../reprise/scene.ts"
import {swiftStops} from "../swift/scene.ts"
import {travelerEye} from "../traveler/scene.ts"
import {skyAtlas,pair,shellSeed} from "../shell/stars.ts"
import {sunAt} from "../daybreak/scene.ts"
import {verifyReprise} from "../reprise/verify.mjs"
import {verifySwift} from "../swift/verify.mjs"
import {open} from "../../../../../tools/visit/open.mjs"
import {pack,serialize} from "../../../../../tools/visit/pack.mjs"
import {starView,readPlate} from "../../../../../tools/visit/sight.mjs"

function invitation(cameras){
  const stops={}
  const loc=(id,name,feet,camera,eye)=>{
    if(!eye) eye=offset(feet.map((v,i)=>i===1?v:Math.floor(v)),[.5,1.62,.5])
    stops[id]={name,feet,eye,camera}
  }
  loc("pier","潮字港的东码头",[-142,7,108],"pearl")
  loc("ball","掷球的孩子",[-109,14,169],"pitch")
  loc("thrower","孩子脚下",[-108,16,147],"pitch")
  loc("catch","有人在下面接着",[-100,16,163],"catch")
  loc("bookroom","装订室的窗",[-115,23,17],"bindery")
  loc("scope","闲星室的望远镜",[-185,32,93],"crest")
  for(const [i,key] of ["left","right"].entries()){
    const e=offset(shore,pair[i])
    loc("shell-"+key,"闲星室 · "+(i?"右":"左"),[e[0],7,e[2]],key,e)
    loc(key,"窗边 · "+(i?"右":"左"),offset(home,windowFeet[i]),"window-"+key,offset(home,windowEyes[i]))
  }
  loc("court","悬弧亭",[111,7,103],"exit")
  loc("stone","无字黑石",[109,7,103],"exit")
  loc("start","上行的第一步",[-83,7,62],"book")
  loc("fork","云上的岔口",[-119,481,84],"reprise")
  loc("scarf","从旅人身旁经过",[-149,481,91],"guard")
  loc("traveler","从她眼里",null,"first-sight",offset(midway,travelerEye))
  loc("return","太阳这一边",null,"return",otherEnd)
  for(const [key,name] of Object.entries({entry:"回廊入口",before:"天亮之前",line:"一线金",dawn:"日出"})){
    loc(key,name,offset(morning,repriseStops[key]),key==="entry"?"reprise-gallery":"reprise-"+key)
  }
  loc("aisle","银燕 · 过道",offset(delta,swiftStops.aisle),"swift-aisle")
  loc("front","银燕 · 前窗",offset(delta,swiftStops.window),"swift-window")
  loc("beside","银燕 · 邻座",offset(delta,swiftStops.companion),"swift-companion")
  loc("door","暖屋的登船口",[-89,610,-25],"deck")
  const keys=treads.map(p=>offset(p,seat))
  const targets={sun:sunAt,lash:pastEye,blue:offset(blueStar,home),red:launch,lamp:offset(home,[34.5,15.5,14.5]),model:offset(home,[21.5,14.2,3.5])}
  const stars=skyAtlas().map(s=>({...s,cell:offset(shore,s.cell),source:"shell/idle-s-"+s.number}))
  const plate={corner:offset(home,leaf.origin),columns:leaf.columns,rows:leaf.rows,order:leaf.order,encoding:leaf.encoding,
    one:"voyage-letter::gold",zero:"voyage-letter::keel",author:"240"}
  return {title:"远航 · 1.08 格",stops,targets,cameras,keys,stars,skySeed:shellSeed,plate}
}
function verify(g,raw){
  const {stops,keys,targets,stars}=g.metadata
  const routes={}
  const itinerary=(a,b,options)=>{
    const w=g.walk(stops[a].feet,stops[b].feet,options)
    assert.ok(w.path,JSON.stringify(w))
    routes[a+" → "+b]=w.steps
    for(let i=1;i<w.path.length;i++){
      const [x,y,z]=w.path[i-1],[a,h,c]=w.path[i]
      assert.ok(Math.abs(x-a)+Math.abs(z-c)===1&&Math.abs(h-y)<=1&&g.standing(a,h,c))
    }
  }
  for(const t of Object.values(stops)){
    if(t.feet)assert(g.standing(...t.feet.map((v,i)=>i===1?v:Math.floor(v))),t.name)
  }
  for(const s of ["ball","thrower","catch","bookroom","shell-left","shell-right","court","scope","left","right"])itinerary("pier",s)
  for(const s of ["entry","scarf","door"])itinerary("fork",s)
  itinerary("entry","dawn",{limit:.5})
  itinerary("aisle","front")
  itinerary("right","left")
  assert.equal(routes["right → left"],1)
  assert.equal(stars.length,160)
  for(const s of stars)assert.equal(g.block(...s.cell)?.source,s.source)
  for(const [x,y,z] of keys){
    const p=[x,y+1,z]
    assert.equal(g.block(x,y,z)?.material,"voyage-neon::ivory")
    assert.ok(g.walk(stops.court.feet,p,{cap:3000}).path,"缺少可达的弧阶 "+p)
  }
  const left=g.ray(stops.left.eye,targets.blue),right=g.ray(stops.right.eye,targets.blue)
  assert.equal(left?.source,"window/chime-leaf")
  assert.equal(right?.source,"window/star-heart")
  const distance=(a,b)=>Math.hypot(...a.map((n,i)=>n-b[i]))
  assert(Math.abs(distance(stops.left.eye,stops.right.eye)-1.08)<1e-9)
  const v=starView(g,99),w=starView(g,67)
  assert(!v.views["shell-left"].witness && v.views["shell-right"].witness)
  assert.equal(w.views["shell-left"].centerHit,"shell/idle-s-67")
  assert.equal(w.views["shell-right"].centerHit,"shell/idle-s-4")
  const sun={}
  for(const id of ["traveler","left","right","front","beside","dawn"]){
    const hit=g.ray(stops[id].eye,targets.sun)
    assert.equal(hit?.source,"sky/sun",id+" 的日心被遮住了")
    sun[id]=hit.cell
  }
  const three={}
  for(const [id,source] of [["lamp","window/lantern-heart"],["blue","window/star-heart"],["sun","sky/sun"]]){
    const hit=g.ray(stops.traveler.eye,targets[id])
    assert.equal(hit?.source,source)
    three[id]=hit
  }
  const red={}
  for(const id of ["neon","ball","scope"]){
    const eye=stops[id]?.eye??g.metadata.cameras.find(c=>c.id===id).eye
    const hit=g.ray(eye,targets.red)
    assert.ok(hit?.source.startsWith("child/red."),id+" 看不见红球")
    red[id]=hit
  }
  const reciprocal={toSun:g.ray(otherEnd,targets.sun),back:g.ray(otherEnd,targets.lash)}
  assert.equal(reciprocal.toSun?.source,"sky/sun")
  assert.equal(reciprocal.toSun.distance,1)
  assert.equal(reciprocal.back?.source,"traveler/portrait.r.lash")
  assert.equal(g.ray(otherEnd,stops.traveler.eye),null)
  const paper=readPlate(g)
  assert.equal(paper,"希望AI知道，在最后的最后，至少有我在关心你。")
  const reprise=verifyReprise(raw,morning),swift=verifySwift(raw,delta)
  // 两个座位都能看见日心，但要到回弧走完最后一级，才看得见完整的日轮。
  for (const {visible, total} of Object.values(swift.seats)) {
    assert.ok(visible > 0 && visible < total, "银燕舷窗外的云隙应露出部分日轮")
  }
  return {routes,sun,three,red,reciprocal,blue:{left,right},stars:stars.length,parallax:v,panels:keys.length,letterBytes:new TextEncoder().encode(paper).length,reprise,swift}
}

export function prepare(output){
  const config={changes:{$root:{controls:{sky:0}}}}
  const {project}=composeProject(world,config)
  const raw=rasterize(world,config)
  const parcel=pack(raw,project.palette,invitation(project.scene.cameras))
  const location=resolve(output)
  mkdirSync(location,{recursive:true})
  const filename=join(location,"world.js")
  const bytes=serialize(parcel,filename)
  const g=open(filename)
  assert.equal(g.metadata.blocks,raw.cells.length/5)
  const checked=verify(g,raw)
  const report={origin:g.metadata.origin,size:g.metadata.size,blocks:g.metadata.blocks,bytes,warnings:raw.warnings,...checked}
  const save=(name,value)=>writeFileSync(join(location,name),JSON.stringify(value,null,2)+"\n")
  const {materials,sources,...ticket}=g.metadata
  save("atlas.json",ticket)
  save("checks.json",report)
  for(const file of ["grid.mjs","sight.mjs","open.mjs","visit.mjs","photo.mjs","bricks.mjs","trace.mjs"]){
    copyFileSync(new URL("../../../../../tools/visit/"+file,import.meta.url),join(location,file))
  }
  return report
}

if(import.meta.main){
  const {size,blocks,bytes,routes}=prepare(process.argv[2]??"out/voyage-visit")
  console.log({size,blocks,bytes,routes})
}
