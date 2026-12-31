"use strict"

const $=id=>document.getElementById(id)
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v))
const add=(a,b,t=1)=>a.map((v,i)=>v+t*b[i])
const fixed=p=>p.map(n=>+n.toFixed(4)).join(",")
// 名字来自同一张机位表。先给出便于散步的路线，独立的摄影机位留在最后。
const route=[
  ["海与天", "whole voyage mast nest harbour books coastline clipper"],
  ["往远处扔", "farther arm gaze curve throw ball catch palm"],
  ["海螺里的星空", "pearl pier scope crest shell-left shell-right"],
  ["午夜的港口", "printer paper press-hall press-roll press-quay clock clock-face garden botany sea-wall"],
  ["沿书脊上楼", "folio letterpress bookroom second third alley"],
  ["雪谷的窗", "west valley-spring valley-shore wharf bell beacon snow-left snow-right"],
  ["一万册日光", "east library-sun reading library-hour skylight twin library-ray library-arc"],
  ["悬弧亭", "touch neon court stone exit"],
  ["云梯", "start ascent-step ascent-turn ascent-wind cirrus swell"],
  ["越过晨昏线", "takeoff swift-wake cabin faster mate swift-engines"],
  ["离开太阳以后", "probe golden beyond"],
  ["她的眼睛", "fork scarf ascent-porch meeting guard traveler three return rail"],
  ["日出回廊", "entry before line dawn"],
  ["第二十五小时", "observatory crescent house door deck window-desk left right"],
]
const names={
  whole:"和你看同一颗太阳",voyage:"天梯与明月",touch:"点亮一阶",arm:"球离开了手",
  skylight:"黄铜地钉",twin:"蓝色地钉",paper:"彩窗下的日出",scarf:"旅人身旁",
  left:"窗边左座",right:"窗边右座",return:"太阳望向她",traveler:"从她的眼睛",
}
function itinerary(){
  const poses=Object.fromEntries(g.metadata.cameras.map(c=>[c.id,c.name]))
  const stops=Object.fromEntries(Object.entries(g.metadata.stops).map(([id,s])=>[id,s.name]))
  const used=new Set(route.flatMap(([,items])=>items.split(" ")))
  const rest=Object.keys(poses).filter(id=>!used.has(id)&&!["window-left","window-right","valley-left","valley-right","first-sight"].includes(id))
  const captions={...names}
  Object.assign(names,poses,stops,captions)
  return [...route,["更多取景点",rest.join(" ")]].map(([title,items])=>[title,items.split(" ").map(id=>[id,names[id]])])
}
const touchView={eye:[111.5,23.5,106.05],target:[111.5,7,103.5],fov:54}
const adjacent={
  whole:["farther","从一颗球开始"],farther:["curve","抬头看"],arm:["curve","抬头看"],
  curve:["takeoff","追上飞机"],takeoff:["faster","坐到舷窗边"],faster:["mate","去邻座"],mate:["faster","回到前窗"],
  left:["right","向右 1.08 格"],right:["left","回到左座"],
  "snow-left":["snow-right","向右 1.08 格"],"snow-right":["snow-left","回到左座"],
  "shell-left":["shell-right","向右 1.08 格"],"shell-right":["shell-left","回到左座"],
  skylight:["twin","挪开 1.08 格"],twin:["skylight","回到黄铜地钉"],
  "library-hour":["skylight","仰望天窗"],"library-ray":["twin","回到天窗下"],
  "valley-spring":["snow-left","推开窗"],"valley-shore":["snow-left","推开窗"],
  books:["letterpress","走近一些"],letterpress:["bookroom","进书廊"],bookroom:["second","翻到第二页"],second:["third","翻到第三页"],
  entry:["before","走到弧顶"],before:["line","再走几步"],line:["dawn","看全圆"],dawn:["before","再看一次"],
  meeting:["traveler","借她的眼睛"],guard:["traveler","借她的眼睛"],"ascent-porch":["traveler","借她的眼睛"],
  traveler:["three","三盏灯"],three:["return","从太阳看她"],return:["traveler","换她看太阳"],rail:["return","看她的眼睛"],
  touch:["neon","Neon 的眼睛"],neon:["court","站到亭里"],court:["touch","点亮弧阶"],
  ball:["catch","去接球"],catch:["books","看港口"],gaze:["catch","到岸边"],
  voyage:["pier","回到地面"],pier:["shell-left","去看星星"],pearl:["shell-right","进海螺"],
  probe:["golden","看唱片"],golden:["beyond","回望"],beyond:["observatory","去月牙"],
  start:["ascent-step","读一盏灯"],"ascent-step":["ascent-wind","再上一级"],"ascent-wind":["fork","穿过云层"],
  observatory:["left","去窗边"],house:["left","进屋坐坐"],crescent:["left","去窗边"],door:["left","坐下"],
}
const keys=new Map(), fingers=new Map()
const shift={down:false}
let view=$("view"),g,draw,scene,cam,mode,anchor,yaw,pitch,pulse=null,until=0,
  firstLength,lastStep=0,handle=0,lastFrame=0,queue=0,refine,reminder,activeTouch=-1
const softRenderer=()=>{draw=fallbackScreen(view,g);document.body.dataset.engine="cpu"}
function setup(){
  try{
    draw=makeScreen(view,g)
    document.body.dataset.engine="gpu"
  }catch(e){
    console.warn("切换到离线相机",e.message)
    const copy=view.cloneNode();view.replaceWith(copy);view=copy
    softRenderer()
  }
}
function hint(text,wait=2150){
  clearTimeout(reminder)
  $("notice").hidden=false
  $("notice").textContent=text
  reminder=setTimeout(()=>$("notice").hidden=true,wait)
}
function aim(){
  const c=Math.cos(pitch)
  cam.target=add(cam.eye,[Math.sin(yaw)*c,Math.sin(pitch),-Math.cos(yaw)*c],32)
}
function resetAngles(){
  const f=Voyage.frame(cam).f
  yaw=Math.atan2(f[0],-f[2])
  pitch=Math.asin(clamp(f[1],-1,1))
}
function describe(){
  $("act").textContent=mode==="stand"?"在地面  /  WALK":mode==="touch"?"悬弧亭  /  NEON":mode==="ortho"?"全景  /  VOYAGE":"自由视角  /  FLY"
  $("name").textContent=names[scene]||"有人想给你看"
  $("hint").textContent=mode==="touch"?"按亮一阶，松开三秒后熄灭":mode==="ortho"?"滚轮缩放，拖动画面转一圈":mode==="stand"?"沿地面行走，拖动环顾四周":scene==="traveler"?"此刻从她的右眼望出去":scene==="return"?"太阳就在身后一格。顺着这道光，看回她的眼睛。":"拖动画面环顾，移动时可以穿过建筑"
  document.body.classList.toggle("touch",mode==="touch")
  document.body.classList.toggle("overview",mode==="ortho")
  $("lanterns").hidden=!["start","ascent-step","ascent-wind","ascent-turn","fork"].includes(scene)
}
function loadPlace(id){
  let received=null
  if(id.startsWith("see=")){
    try{received=Voyage.fromPostcard(g,id)}
    catch{ /* 看不清的明信片回到港口全景。 */ }
  }
  if(!received&&!Object.hasOwn(names,id))id="whole"
  $("sidebar").close()
  scene=id;clearMotion();clearLight()
  const stop=g.metadata.stops[id]
  cam=structuredClone(received||(id==="touch"?touchView:Voyage.camera(g,id)))
  if(!received){
    if(cam.ortho){
      // 全景在窄屏保持完整的两翼，在宽屏留出页眉和下方控件的空间。
      const width=cam.ortho*(cam.fitAspect??4/3)
      const usable=id==="whole"?Math.max(.8,1-134/innerHeight):.96
      cam.ortho=Math.max(cam.ortho/usable,width*innerHeight/innerWidth)
    }else if(innerWidth/innerHeight<1.25){
      cam.fov=Math.min(132,Math.atan(Math.tan(cam.fov*Math.PI/360)*(id==="touch"?1:1.43)*innerHeight/innerWidth)*360/Math.PI)
    }
  }
  anchor=stop?.feet?.map((v,i)=>i===1?v:Math.floor(v))||null
  mode=cam.ortho?"ortho":id==="touch"?"touch":anchor?"stand":"fly"
  resetAngles()
  $("partner").hidden=!adjacent[id]
  if(adjacent[id])$("partner").textContent=adjacent[id][1]
  $("points").replaceChildren()
  $("notice").hidden=true
  if(mode==="touch")makeKeys()
  document.querySelectorAll(".locations button").forEach(b=>b.setAttribute("aria-current",String(b.dataset.name===id)))
  history.replaceState(null,"","#"+id)
  describe();redraw(false)
}
function redraw(fast=false){
  if(queue)cancelAnimationFrame(queue)
  clearTimeout(refine)
  queue=requestAnimationFrame(()=>{
    queue=0
    const [x,y,z]=cam.eye
    const [a,b,c]=g.metadata.stops.left.eye
    $("unseal").hidden=Math.abs(x-a)>10 || Math.abs(y-b)>5 || Math.abs(z-c)>11
    draw(cam,pulse,pulse?1:0,fast)
    if(mode==="touch")placeKeys()
    if(fast)refine=setTimeout(()=>redraw(false),165)
  })
}
function clearLight(){
  clearTimeout(until);until=0;pulse=null
  if(activeTouch!==-1)$("points").children[activeTouch]?.classList.remove("lit")
  activeTouch=-1
}
function light(index){
  clearLight()
  pulse=g.metadata.keys[index];activeTouch=index
  $("points").children[index]?.classList.add("lit");redraw()
}
function linger(){
  clearTimeout(until)
  until=setTimeout(()=>{clearLight();redraw(false)},3000)
}
function stepLight(){
  const key=anchor?g.metadata.keys.findIndex(([x,y,z])=>anchor[0]===x&&anchor[1]===y+1&&anchor[2]===z):-1
  if(key!==-1)light(key)
  else if(pulse&&!until)linger()
}
function placeKeys(){
  const {f,u,r,scale}=Voyage.frame(cam)
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
  g.metadata.keys.forEach((p,i)=>{
    const rel=add(add(p,[.5,1.005,.5]),cam.eye,-1)
    const k=innerHeight/(2*scale*dot(rel,f))
    const b=$("points").children[i]
    b.style.left=(innerWidth/2+k*dot(rel,r))+"px"
    b.style.top=(innerHeight/2-k*dot(rel,u))+"px"
  })
}
function makeKeys(){
  g.metadata.keys.forEach((p,i)=>{
    const b=document.createElement("button")
    b.setAttribute("aria-label","亮阶 "+(i+1))
    b.onpointerdown=ev=>{b.setPointerCapture(ev.pointerId);light(i)}
    b.onpointerup=b.onpointercancel=()=>{if(activeTouch===i)linger()}
    b.onkeydown=e=>{if(["Enter"," "].includes(e.key)&&!e.repeat)light(i)}
    b.onkeyup=e=>{if(["Enter"," "].includes(e.key))linger()}
    b.onclick=e=>{if(!e.detail){light(i);linger()}}
    $("points").append(b)
  })
}
function zoom(f){
  if(mode==="touch")return
  if(cam.ortho)cam.ortho=clamp(cam.ortho*f,15,9600)
  else cam.fov=clamp(f*cam.fov,2,142)
  redraw(true)
}
function fly(){
  if(mode==="fly")return
  if(cam.ortho){
    const f=Voyage.frame(cam).f
    cam.eye=add(cam.target,f,-cam.ortho*1.15)
    delete cam.ortho
  }
  if(mode==="touch")$("points").replaceChildren()
  if(pulse)linger()
  mode="fly";anchor=null;describe()
}
function clearMotion(){
  keys.clear();fingers.clear();shift.down=false
  cancelAnimationFrame(handle);handle=0;lastStep=0;lastFrame=0
}
function updateMotion(time){
  handle=0
  if(!keys.size)return
  const dt=Math.min(74,Math.max(10,time-(lastFrame||time-20)))*.001
  lastFrame=time
  const amount=k=>keys.has(k)?1:0
  const forward=amount("w")-amount("s"),side=amount("d")-amount("a"),lift=amount("e")-amount("q")
  if(lift||mode==="ortho"||mode==="touch")fly()
  if(mode==="stand"){
    if(!lastStep||time-lastStep>(shift.down?94:182)){
      lastStep=time
      const x=forward*Math.sin(yaw)+side*Math.cos(yaw),z=-forward*Math.cos(yaw)+side*Math.sin(yaw)
      if(x||z){
        const dx=Math.abs(x)>=Math.abs(z)?Math.sign(x):0,dz=dx?0:Math.sign(z)
        const p=g.step(...anchor,dx,dz)
        if(!p)hint("再往前没有落脚处。按 E 可以飞起来。",1250)
        else{
          anchor=p
          cam.eye=add(p,[.5,1.62,.5]);aim();stepLight();redraw(true)
        }
      }
    }
  }else{
    const {f,r}=Voyage.frame(cam)
    const speed=dt*(shift.down?89:12)
    cam.eye=add(add(cam.eye,f,forward*speed),r,side*speed)
    cam.eye[1]+=lift*speed
    aim();redraw(true)
  }
  handle=requestAnimationFrame(updateMotion)
}
function hold(key){
  if(keys.has(key))return
  keys.set(key,1)
  if(!handle)updateMotion(performance.now())
}
function release(key){
  keys.delete(key)
  if(!keys.size){cancelAnimationFrame(handle);handle=0;lastStep=0;lastFrame=0}
}
function showHelp(id){
  clearMotion()
  for(const name of ["catalog","controls","share","envelope","lamps"])$(name).hidden=name!==id
  if(id==="lamps"){
    const bits=document.createDocumentFragment()
    for(const {right} of g.metadata.bridgeLights){
      const lamp=document.createElement("i")
      const lit=g.block(...right).material.endsWith("::lit")
      lamp.className=lit?"right":"left"
      bits.append(lamp)
    }
    $("bits").replaceChildren(bits)
    $("decoded").textContent=Voyage.readBridgeLights(g)
  }
  if(id==="envelope"){
    const p=g.metadata.plate,[x,y,z]=p.corner
    const types=document.createDocumentFragment()
    for(let i=0;i<p.columns*p.rows;i++){
      const t=document.createElement("i")
      if(g.block(x+i%p.columns,y,z+Math.floor(i/p.columns))?.material===p.one)t.className="gold"
      types.append(t)
    }
    $("type").replaceChildren(types)
    $("text").replaceChildren(...Voyage.readPlate(g).split(/(?<=，)/).map(line=>{
      const s=document.createElement("span");s.textContent=line;return s
    }),"\n\n—— "+p.author)
  }
  if(id==="share"){
    const target=g.ray(cam.eye,add(cam.eye,Voyage.frame(cam).f,2300))
    if(target){
      const features={"traveler/portrait.r.lash":"旅人右眼的睫毛","traveler/portrait.l.lash":"旅人左眼的睫毛",
        "window/lantern.heart":"船灯的灯芯","window/star.heart":"蓝星的芯","sky/sun":"日面"}
      const star=target.source.match(/^shell\/idle-s-(\d+)$/)
      const name=features[target.source]||(star?"第 "+star[1]+" 号星":target.name)
      $("target").textContent="沿着画面正中望去，"+target.distance.toFixed(2)+" 格外是"+name+"。\n方块位置　"+target.cell.join(", ")
    }else $("target").textContent="前方是天空。"
    const lens=cam.ortho?" --ortho="+cam.ortho.toFixed(4):" --fov="+cam.fov.toFixed(4)
    const point=fixed(cam.eye)+" "+fixed(cam.target)+lens
    const w=Math.min(1440,Math.max(12,Math.round(2560*innerWidth/innerHeight)))
    const h=Math.max(1,Math.min(4096,Math.round(w*innerHeight/innerWidth)))
    $("cmd").textContent="node visit.mjs photo "+point+" --width="+w+" --height="+h+" > here.png"
    $("copy").textContent="复制命令"
    $("give").textContent="复制明信片"
    $("card").value=""
    $("wrong").hidden=true
  }
  $("sidebar").showModal()
  $("sidebar").scrollTo(0,0)
}
function hide(){
  const plain=document.body.classList.toggle("plain")
  $("restore").hidden=!plain
}
function listen(){
  view.onwheel=e=>{e.preventDefault();zoom(Math.exp(.0012*clamp(e.deltaY,-300,300)))}
  view.ondblclick=hide
  view.onpointerdown=e=>{
    view.setPointerCapture(e.pointerId)
    view.classList.add("drag")
    fingers.set(e.pointerId,[e.clientX,e.clientY])
    if(fingers.size===2){
      const pts=[...fingers.values()]
      firstLength=Math.hypot(...add(pts[0],pts[1],-1))
    }
  }
  view.onpointermove=e=>{
    const old=fingers.get(e.pointerId)
    if(!old||mode==="touch")return
    const next=[e.clientX,e.clientY]
    fingers.set(e.pointerId,next)
    if(fingers.size===2){
      const pts=[...fingers.values()],length=Math.hypot(...add(pts[0],pts[1],-1))
      if(length>0&&firstLength>0)zoom(firstLength/length)
      firstLength=length;return
    }
    const k=(cam.ortho?1.8:cam.fov*Math.PI/180)/innerHeight
    yaw-=(next[0]-old[0])*k
    pitch=clamp(pitch+(next[1]-old[1])*k,-1.555,1.555)
    if(cam.ortho){
      const v=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)]
      cam.eye=add(cam.target,v,-1550)
    }else aim()
    redraw(true)
  }
  view.onpointerup=view.onpointercancel=e=>{
    fingers.delete(e.pointerId)
    if(!fingers.size)view.classList.remove("drag")
  }
  for(const b of $("pad").querySelectorAll("button")){
    b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);hold(b.dataset.key)}
    b.onpointerup=b.onpointercancel=()=>release(b.dataset.key)
    b.onclick=e=>{if(e.detail===0){hold(b.dataset.key);release(b.dataset.key)}}
  }
  const filter=$("search")
  filter.oninput=()=>{
    const word=filter.value.trim().toLowerCase()
    for(const row of $("list").querySelectorAll(".locations")){
      let visible=false
      for(const button of row.children) {
        button.hidden=!(row.previousElementSibling.textContent+button.textContent+button.dataset.name).toLowerCase().includes(word)
        visible||=!button.hidden
      }
      row.previousElementSibling.hidden=row.hidden=!visible
    }
  }
  $("places").onclick=()=>{
    filter.value=""
    filter.oninput()
    showHelp("catalog")
  }
  $("help").onclick=()=>showHelp("controls")
  $("coords").onclick=()=>showHelp("share")
  $("lanterns").onclick=()=>showHelp("lamps")
  $("unseal").onclick=()=>showHelp("envelope")
  $("stay").onclick=()=>$("sidebar").close()
  $("give").onclick=async()=>{
    const t="#"+Voyage.postcard(cam)
    try{await navigator.clipboard.writeText(t);$("give").textContent="已复制明信片"}
    catch{$("card").value=t;$("card").select();$("give").textContent="已选中，可复制"}
  }
  $("receive").onsubmit=e=>{
    e.preventDefault()
    const raw=$("card").value.trim().split("#").at(-1)
    try{
      const photo=Voyage.fromPostcard(g,raw)
      loadPlace(Voyage.postcard(photo))
    }catch{$("wrong").hidden=false;$("wrong").textContent="请粘贴以 #see= 开头的完整坐标。"}
  }
  $("clean").onclick=$("restore").onclick=hide
  $("home").onclick=()=>loadPlace(scene)
  $("partner").onclick=()=>loadPlace(adjacent[scene][0])
  $("close").onclick=()=>$("sidebar").close()
  $("sidebar").onclick=e=>{if(e.clientX<$("sidebar").getBoundingClientRect().left)$("sidebar").close()}
  $("copy").onclick=async()=>{
    try{await navigator.clipboard.writeText($("cmd").textContent);$("copy").textContent="已复制"}
    catch{
      const r=document.createRange()
      r.selectNodeContents($("cmd"))
      getSelection().removeAllRanges();getSelection().addRange(r);$("copy").textContent="已选中，可复制"
    }
  }
  $("save").onclick=()=>{
    draw(cam,pulse,pulse?1:0,false)
    view.toBlob(blob=>{
      if(!blob)return
      const a=document.createElement("a")
      a.href=URL.createObjectURL(blob);a.download="Voyage-"+(names[scene]?scene:"postcard")+".png";a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),3000)
    })
  }
  const toKey=e=>({arrowup:"w",arrowdown:"s",arrowleft:"a",arrowright:"d"}[e.key.toLowerCase()]||e.key.toLowerCase())
  window.addEventListener("keydown",e=>{
    if($("sidebar").open||e.metaKey||e.altKey||e.ctrlKey)return
    const key=toKey(e)
    if(key==="shift")shift.down=true
    if(["w","a","s","d","q","e"].includes(key)){e.preventDefault();hold(key);return}
    if(e.repeat)return
    if(key==="h")hide()
    if(key==="r")loadPlace(scene)
    if(key==="?"||key==="/")showHelp("controls")
    if(key==="escape"&&document.body.classList.contains("plain"))hide()
    if(key==="+"||key==="=")zoom(.87)
    if(key==="-")zoom(1.15)
  })
  window.addEventListener("keyup",e=>{release(toKey(e));if(e.key==="Shift")shift.down=false})
  window.addEventListener("blur",()=>{clearMotion();if(mode==="touch"&&pulse)linger()})
  window.addEventListener("resize",()=>{
    if(mode==="touch"||mode==="ortho")loadPlace(scene)
    else redraw(true)
  })
  view.addEventListener("webglcontextlost",e=>{e.preventDefault();hint("正在恢复视图。")})
  view.addEventListener("webglcontextrestored",()=>{setup();redraw()})
  window.addEventListener("hashchange",()=>loadPlace(location.hash.slice(1)))
}
async function begin(){
  try{
    g=await Voyage.load()
    $("progress").textContent="正在铺开海面…"
    for(const [name,items] of itinerary()){
      const h=document.createElement("h3");h.textContent=name
      const row=document.createElement("div");row.className="locations"
      for(const [key,label] of items){
        const b=document.createElement("button")
        b.dataset.name=key;b.textContent=label;b.onclick=()=>loadPlace(key)
        row.append(b)
      }
      $("list").append(h,row)
    }
    setup();listen()
    loadPlace(location.hash.slice(1)||"whole")
    requestAnimationFrame(()=>{$("wait").hidden=true;document.body.dataset.ready="yes"})
  }catch(err){
    console.error(err)
    $("progress").textContent="地图没有完整打开。请先解压整个文件夹，或换到支持本地脚本的新浏览器。"
    document.body.dataset.ready="error"
  }
}
begin()
