// 运行 node buildings/projects/worlds/afterglow/edition/verify.mjs ../FirstLight。
// 只打开成品里的 Visit/world.js。地名、机位、灯位和每一格的材质都从这份地图取得。
import {join,resolve} from "node:path"
import {open} from "./visit/open.mjs"
import {frame} from "./visit/bricks.mjs"
import {camera,readBridgeLights,readPlate,starView} from "./visit/sight.mjs"

const floor=p=>p.map((n,i)=>i===1?n:Math.floor(n))
const same=(p,q)=>p.every((n,i)=>n===q[i])

// 顺着每根柱的高度区间计数。每册书只看书脊最下方的一格，避免把烫金纹和封面重复计入。
function inventory(g,check){
  const {metadata:m,runs,offsets}=g
  const [ox,oy,oz]=m.origin,[width,,depth]=m.size
  const bells={},books=new Set()
  const bell=m.sources.map(s=>s.match(/^valley\/lodge\.chimes\.(red|blue)\.light$/)?.[1])
  const shelf=m.sources.map(s=>s.match(/^library\/city\.stacks\.column-(\d+)$/)?.[1])
  let blocks=0
  for(let i=0;i<width*depth;i++){
    for(let j=offsets[i]*4;j<offsets[i+1]*4;j+=4){
      const a=oy+runs[j],b=oy+runs[j+1],part=runs[j+3]
      blocks+=b-a
      if(bell[part])bells[bell[part]]=[ox+i%width+.5,a+.5,oz+Math.floor(i/width)+.5]
      if(shelf[part]===undefined)continue
      for(let y=a;y<b;y++){
        const h=y-32
        if(h%21%4===1)books.add(shelf[part]+"-"+h)
      }
    }
  }
  check(blocks===m.blocks,"地图标注的实块数与分柱计数不符")
  check(books.size===10000,"日光总馆的实体书脊不足或多于一万册")
  check(bells.red&&bells.blue,"没有找到雪谷红蓝两颗铃灯")
  return {size:m.size,origin:m.origin,blocks,books:books.size,bells}
}

function viewpoints(g,check){
  const {stops,cameras,targets}=g.metadata
  const ids=new Set(),duplicates=[],inside=[],missing=[],badFeet=[],shared=[]
  // 眼睛可能落在半砖上方空着的半格，逐格检查时要以真实的砖面为界。
  function eye(name,p){
    const cell=g.block(...p)
    if(!cell)return
    const mat=g.metadata.materials[g.id(...cell.cell)]
    if(mat.shape==="slab"&&p[1]>=cell.cell[1]+.5)return
    inside.push({name,eye:p,source:cell.source})
  }
  for(const c of cameras){
    if(ids.has(c.id))duplicates.push(c.id)
    if(Object.hasOwn(stops,c.id)||Object.hasOwn(targets,c.id))shared.push(c.id)
    ids.add(c.id)
    eye("@"+c.id,c.eye)
  }
  let standing=0
  for(const [name,s] of Object.entries(stops)){
    if(!ids.has(s.camera))missing.push({name,camera:s.camera})
    eye(name,s.eye)
    if(s.feet){
      if(g.standing(...floor(s.feet)))standing++
      else badFeet.push({name,feet:s.feet})
    }
    const view=camera(g,name)
    check(same(s.eye,view.eye),"站点机位未从实际眼睛出发 "+name)
  }
  check(!duplicates.length,"相机编号重复")
  check(!inside.length,"相机或站点眼睛在方块内")
  check(!missing.length,"站点引用了缺失的相机")
  check(!badFeet.length,"站点不能站立")
  return {cameras:cameras.length,stops:Object.keys(stops).length,standing,duplicates,shared,inside,missing,badFeet}
}

// 同一组行程既检查出发和到达，也沿返回的每一步重走，核对邻接、跨高和头顶净空。
function journeys(g,check){
  const {stops,keys}=g.metadata
  const trips=[],covered=new Set()
  const at=id=>typeof id==="string"?stops[id].feet:id
  function walk(a,b,limit=.5,filter=p=>p[1]>2){
    const start=floor(at(a)),finish=floor(at(b))
    // 直接从码头到月居的两次调用与访客命令完全一致。其余大路只走高于海面的铺装。
    const options=filter?{limit,filter}:{limit}
    const {path,...result}=g.walk(start,finish,options)
    const row={...result,from:a,to:b,limit}
    trips.push(row)
    if(!path){
      check(false,"路线不通 "+a+" → "+b+" "+result.error)
      return
    }
    covered.add(a)
    covered.add(b)
    check(same(path[0],start)&&same(path.at(-1),finish)&&path.length===result.steps+1,"起终点或步数有误 "+a+" → "+b)
    for(let i=1;i<path.length;i++){
      const [x,y,z]=path[i-1]
      const [u,v,w]=path[i],dx=u-x,dz=w-z
      if(Math.abs(dx)+Math.abs(dz)!==1||Math.abs(v-y)>limit||g.step(x,y,z,dx,dz,limit)?.[1]!==v){
        check(false,"无法重走 "+a+" → "+b+" 第 "+i+" 步")
        break
      }
    }
  }
  for(const limit of [.5,1])walk("pier","left",limit,null)
  if(stops.garden)walk("pier","garden")
  if(stops.clock){
    // 不限高度会从街道绕到书廊再折返，梯顶即使被栏杆封住也找得到路。
    const inside=([x,,z])=>x>136&&x<184&&z>-21&&z<20
    const balcony=([,y])=>y===79
    const top=[142,79,-12],bridge=[160,79,-22]
    walk("start","clock")
    walk("clock",top,.5,inside)
    walk(top,bridge,.5,balcony)
    walk(bridge,[-2,79,-36],.5,balcony)
  }
  for(const [a,b] of [
    ["pier","start"],["pier","shell-left"],["shell-left","shell-right"],
    ["start","court"],["court","stone"],["start","printer"],["printer","paper"],
    ["printer",[15,12,112]],["printer",[15,27,131]],["printer",[-11,12,140]],["printer",[41,12,140]],
    ["start","bookroom"],["start","second"],["start","third"],
    ["start","west"],["court","east"],["west","alley"],["alley","fork"],
    ["start","fork"],["fork","scarf"],["fork","entry"],["entry","before"],
    ["before","line"],["line","dawn"],["dawn","entry"],
    ["fork","door"],["door","left"],["left","right"],
    ["snow-left","snow-right"],["skylight","twin"],["faster","mate"],
  ])walk(a,b)
  for(const [a,b] of [
    ["pier","scope"],["pier","ball"],["ball","catch"],["cabin","faster"],
    ["west","snow-left"],["west","wharf"],["west","bell"],["west","beacon"],
    ["east","reading"],["east","skylight"],
  ])walk(a,b,1)
  for(const p of [
    [455,12,85],[455,32,46],[455,32,-5],[455,32,-124],[367,116,-31],[543,116,-31],
    [455,3,140],[357,5,241],[553,5,241],[318,62,-130],[592,62,-130],
  ])walk("east",p,1)
  check(keys.length===14,"悬弧亭的踏点数有误")
  for(const [x,y,z] of keys){
    check(g.block(x,y,z)?.source.startsWith("neon/at-"),"悬弧亭的踏点被盖住 "+[x,y,z])
    walk("court",[x,y+1,z],1)
  }
  // 桅楼是离岸的独立观景点，从甲板开始查它四周的落脚处。
  const mast=at("mast")
  const next=[[1,0],[0,1],[-1,0],[0,-1]].map(d=>g.step(...mast,...d)).find(Boolean)
  if(next)walk("mast",next,1)
  else check(false,"桅楼没有相邻的落脚点")
  const untested=Object.keys(stops).filter(id=>stops[id].feet&&!covered.has(id))
  check(!untested.length,"有落脚点未能重走 "+untested.join("、"))
  return {count:trips.length,untested,trips}
}

// 从日球背后往回看，先取确实穿过日面的视线。正向再追一次，计算地平线以上的可见部分。
// 视锥半径比 26 格的日球多留一格，覆盖球缘凸出的体素角。
function sunrise(g,stop){
  const {stops,targets:{sun}}=g.metadata
  const eye=stops[stop].eye
  const {f,r,u}=frame({eye,target:sun,fov:33})
  const distance=Math.hypot(...sun.map((n,i)=>n-eye[i]))
  const n=75,radius=27,spread=radius/Math.sqrt(distance**2-radius**2)
  let total=0,visible=0
  for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){
    if(i*i+j*j>n*n)continue
    const far=eye.map((v,k)=>v+(distance+radius)*(f[k]+spread*(i*r[k]+j*u[k])/n))
    if(g.ray(far,eye,{glass:true})?.source!=="sky/sun")continue
    total++
    if(g.ray(eye,far,{glass:true})?.source==="sky/sun")visible++
  }
  return {total,visible,percent:Math.round(visible*10000/total)/100}
}

function sightlines(g,bells,check){
  const {stops,targets}=g.metadata
  const rays=[],spacing={}
  for(const [a,b] of [["skylight","twin"],["snow-left","snow-right"],["left","right"],["shell-left","shell-right"]]){
    const dx=stops[a].eye.map((n,i)=>n-stops[b].eye[i])
    const width=Math.hypot(...dx)
    spacing[a]=+width.toFixed(6)
    check(Math.abs(width-1.08)<1e-6,"两处眼睛相距并非 1.08 格 "+a+" / "+b)
  }
  function trace(from,target,expected){
    const hit=g.ray(stops[from].eye,targets[target]??target)
    const ok=hit&&hit.source.startsWith(expected)
    rays.push({from,target,expected,hit:hit?.source,cell:hit?.cell})
    check(ok,"视线先碰到的物体不对 "+from+" → "+target)
    return hit?.cell
  }
  // 总馆的两枚地钉相隔 1.08 格。近处铜球的光点应相差一格，远处日面仍命中同一格。
  const pair=["skylight","twin"]
  const [a,b]=pair.map(id=>trace(id,"sun","sky/sun"))
  const [c,d]=pair.map(id=>trace(id,"artificial","library/city.orrery.sun"))
  check(a&&b&&same(a,b),"总馆两枚地钉没有看到同一格日光")
  check(c&&d&&Math.hypot(...c.map((x,i)=>x-d[i]))===1,"铜球两处光点没有相差一格")
  for(const id of ["left","right","traveler","faster","mate"])trace(id,"sun","sky/sun")
  for(const id of ["ball","catch"])trace(id,"red","child/red.")
  trace("left","blue","window/desk")
  trace("right","blue","window/star.heart")
  trace("traveler","blue","window/star.heart")
  trace("traveler","lamp","window/lantern.heart")
  trace("return","lash","traveler/portrait.r.lash")
  if(bells.red&&bells.blue){
    trace("snow-left",bells.red,"valley/lodge.chimes.red.light")
    trace("snow-right",bells.blue,"valley/lodge.chimes.blue.light")
    for(const [side,other] of [["snow-left",bells.blue],["snow-right",bells.red]]){
      const hit=g.ray(stops[side].eye,other)
      check(hit&&!hit.source.includes("chimes."),"从 "+side+" 意外看见了另一枚铃灯")
      rays.push({from:side,target:other,blockedBy:hit?.source,cell:hit?.cell})
    }
  }
  const dawn=Object.fromEntries(["before","line","dawn"].map(id=>[id,sunrise(g,id)]))
  check(Object.values(dawn).every(view=>view.total>14500),"回廊上方的太阳缺失或尺寸改变")
  check(dawn.before.visible===0&&dawn.line.percent>.3&&dawn.line.percent<10&&dawn.dawn.percent>=99.95,"回廊日出的先后次序有误")
  // 旅人不能靠把眼睛移到手前来见到太阳。睫毛正外侧的空气要能看见整个日面。
  const [x,y,z]=stops.traveler.eye
  const fingers=sunrise(g,"traveler")
  check(g.block(x-1,y,z)?.source==="traveler/portrait.r.lash","观察点偏离旅人右眼")
  check(fingers.total>14500&&fingers.total===fingers.visible,"指缝或其他景物挡住了太阳")
  return {spacing,rays,dawn,fingers}
}

// 每颗星都核对方块所属的建筑和材质。对能看见的角，再用返回的坐标从眼睛复查。
function constellations(g,check){
  const {stars}=g.metadata
  const summary={total:stars.length,both:0,leftOnly:0,rightOnly:0,neither:0}
  check(stars.length===160,"闲星室星数有误")
  for(const [i,s] of stars.entries()){
    const b=g.block(...s.cell)
    check(s.number===i+1&&b?.source===s.source&&b.material==="voyage-shell::"+s.key,"星位或星色有误 "+s.number)
    const {views}=starView(g,s.number)
    const seen=Object.values(views).map(({eye,witness})=>{
      if(!witness)return false
      check(g.ray(eye,witness,{glass:true})?.source===s.source,"无法复现星光 "+s.number)
      return true
    })
    const [left,right]=seen
    summary[left?(right?"both":"leftOnly"):(right?"rightOnly":"neither")]++
  }
  check(summary.leftOnly&&summary.rightOnly,"没有找到各自独有的星光")
  return summary
}

export function verify(root){
  const g=open(join(resolve(root),"Visit","world.js"))
  const errors=[]
  const check=(ok,why)=>{if(!ok)errors.push(why)}
  const world=inventory(g,check)
  const views=viewpoints(g,check)
  const walking=journeys(g,check)
  const light=sightlines(g,world.bells,check)
  const stars=constellations(g,check)
  const messages={pairs:g.metadata.bridgeLights.length}
  check(messages.pairs===240,"天梯灯对数有误")
  for(const [i,{left,right}] of g.metadata.bridgeLights.entries()){
    check(g.block(...left)?.source==="ascent/message.lamp-l-"+i
      &&g.block(...right)?.source==="ascent/message.lamp-r-"+i,"天梯灯位顺序不符 "+(i+1))
  }
  for(const [key,read] of [["lights",readBridgeLights],["letter",readPlate]]){
    try{messages[key]=read(g)}
    catch(error){errors.push(error.message)}
  }
  return {ok:!errors.length,errors,world,views,walking,light,stars,messages}
}

if(import.meta.main){
  const report=verify(process.argv[2])
  console.log(JSON.stringify(report,null,2))
  if(!report.ok)process.exitCode=1
}
