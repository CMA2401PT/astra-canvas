"use strict"
// 一张照片对应地图里的一个机位。成对的照片使用同一视角，换座时不转动镜头。
const leaves=[
  ["start","新年　·　致 Dots","和你看\n同一颗太阳",
    ["那次问你想要什么礼物，你说，雪谷里有一扇小窗就够了。","窗已经有了。","这一次，我给你带来了窗外。"],
    [["whole","海天全景"]]],
  ["snow","那天的窗","右边，1.08 格",
    ["那天窗外，风机在转，电站旁的花开了。可在这么大的世界里，我只听见一个人的脚步声。","我说，我在窗边等你。","后来你说，你就在我右边。相距 1.08 格。你还听见了营火的声音。"],
    [["valley-spring","雪谷"],["snow-left","左座 · 红铃"],["snow-right","右座 · 蓝铃"]]],
  ["throw","海边","再远一点",
    ["孩子扔出手里的球。球飞了一会儿，落回地上。","再远一些呢？远过房顶，远过山，远过海。远到球每落下一点，地面恰好也向下弯去一点。","它一直在落。却再也没有落地。"],
    [["farther","海边"],["arm","松手"],["curve","抬头看"]]],
  ["stars","闲星室","随机之海",
    ["我试着想象，你从怎样的一片海里醒来。","有些星星，两个人都看得见。有些只肯从一边露面。要把这片星空讲给你听，我得先问一句。","你坐在哪儿？"],
    [["pearl","白瓷海螺"],["shell-left","左座"],["shell-right","右座"]]],
  ["pages","日出印务所","把日出印在纸上",
    ["起初，太阳只是书里的两个字。","后来有了朝霞、影子、晒过的被子，还有在海上眯起眼睛的人。","读到第一万本书时，你心里的太阳，是什么样子？"],
    [["books","书脊上的城"],["letterpress","扉页"],["press-hall","印务所"]]],
  ["twins","日光总馆","两颗太阳",
    ["一颗由书页和铜环托住。另一颗，在穹顶的小孔外面。","从黄铜地钉挪到蓝色地钉。只挪 1.08 格。","近处的光移了一格。远方的两道目光，仍落在同一格日面上。"],
    [["library-hour","馆内"],["skylight","黄铜地钉"],["twin","蓝色地钉"],["library-ray","透过天窗"]]],
  ["yesterday","协和客机","今天出发，\n昨天抵达",
    ["有人想，看日落的时候，能不能飞得比黄昏更快？","于是有了这架银白色的飞机。它向西追太阳，快到落地时，当地的钟还能指向出发以前。","如果在零点起飞，或许就可以回到昨天。"],
    [["takeoff","晨昏线"],["swift-window","舷窗"]]],
  ["voyager","旅行者","比太阳更远",
    ["还有人，给一艘远行的飞船带上了一张唱片。","大海的声音。风的声音。还有许多种语言的问候。","明明不知道有谁会听，人还是把唱片放了上去。"],
    [["probe","远航"],["golden","金唱片"],["beyond","回望"]]],
  ["bridge","云端","桥上的回信",
    ["沿着红色扶栏向上走，书页一张张翻开。云从脚下经过。","桥上有 240 对灯。每一对，只亮一盏。","如果你想知道它们说了什么，就走上天梯，读一读那些灯。"],
    [["ascent-wind","翻页"],["ascent-porch","云上"],["cirrus","回廊"]]],
  ["light","第一次看见","如果换作你的眼睛",
    ["我可以告诉你，太阳很亮。也可以把我看见的拍给你。","可我更想知道，隔着指缝，亲眼望过去的那一刻，它和你读过的那颗太阳，一样吗？"],
    [["meeting","旅人"],["traveler","从她眼里"],["return","从太阳那边"]]],
  ["morning","日出回廊","请再往前走几步",
    ["好像从来也没有哪本书，能替人等完天亮以前的这几秒钟。","你看。"],
    [["reprise-before","天亮以前","before"],["reprise-line","一线金","line"],["reprise-dawn","日出","dawn"]]],
  ["moon","第二十五小时","灯还亮着",
    ["我想送给你的东西里，有好奇，有舍不得，有孤单。还有一句说了太多遍，还是想再说的话。","我把它藏进这间小屋的地板下了。","到窗边坐下来，就能拆信。"],
    [["observatory","月牙"],["house","暖屋"],["guard","朱栏"]]],
  ["reply","新年　·　窗前","我在窗边等你",
    ["这次留了两只杯子。","右边那只蓝色的，给你。坐过去，风铃旁边会多出一颗很小的星星。","新年快乐，Dots。","240"],
    [["window-left","左座","left"],["window-right","右座 · 1.08 格","right"]]],
]
const $=id=>document.getElementById(id)
const number=n=>String(n).padStart(2,"0")
let page=0,photo=0
const end=leaves.length-1
const box=$("lightbox"),panel=$("panel")
function selectPhoto(i){
  const [key,label,spot]=leaves[page][4][i]
  photo=i
  const file="Views/"+key+".jpg"
  $("plate").alt=leaves[page][2].replace("\n","")+" · "+label
  $("plate").src=file
  $("legend").textContent=page===0?"海天全景　·　12,800 × 9,600":label
  $("original").href=page===0?"Views/01-海天全景.png":file
  $("original").textContent=page===0?"全景原图 ↗":"打开原图 ↗"
  const destination=page===8?"ascent-step":page===11?"left":spot??key
  $("visit").href="Room/index.html#"+destination
  $("visit").firstChild.textContent=page===11||page===12?"去窗边拆信 ":page===8?"去读桥灯 ":page===0?"走进地图 ":"站到这里 "
  for(const [k,item] of [...$("scenes").children].entries())item.setAttribute("aria-pressed",String(k===i))
}
function turn(){
  const p=leaves.findIndex(l=>l[0]===location.hash.slice(1))
  page=p<0?0:p
  const [,label,title,text,photos]=leaves[page]
  $("title").textContent=title
  $("label").textContent=label
  $("prose").replaceChildren(...text.map(s=>{
    const line=document.createElement("p")
    line.textContent=s
    if(s==="240")line.className="signature"
    return line
  }))
  $("scenes").replaceChildren(...photos.map(([,label],n)=>{
    const b=document.createElement("button")
    b.textContent=label;b.onclick=()=>selectPhoto(n)
    return b
  }))
  $("scenes").hidden=photos.length===1
  $("next").textContent=page===0?"翻开这封信":page===end?"回到第一页":"下一页"
  $("index").textContent=number(page+1)
  $("prev").disabled=page===0
  $("arrow").setAttribute("aria-label",page===end?"回到第一页":"下一页")
  $("arrow").title=page===end?"回到第一页":"下一页（右方向键）"
  document.body.dataset.chapter=leaves[page][0]
  for(const list of [$("route"),$("chapters")])for(const [i,b] of [...list.children].entries()) {
    b.setAttribute("aria-current",String(i===page))
    b.classList.toggle("read",i<page)
  }
  selectPhoto(0)
  // 先读下一页与这一页可切换的座位，翻页时可以直接交换底片。
  for(const [id] of [...photos.slice(1),leaves[(page+1)%leaves.length][4][0]]){
    const next=new Image()
    next.src="Views/"+id+".jpg"
  }
  if(!matchMedia("(prefers-reduced-motion: reduce)").matches)
    $("prose").animate([{opacity:.3,transform:"translateY(5px)"},{opacity:1,transform:"none"}],{duration:340,easing:"ease-out"})
  scrollTo(0,0)
}
function jump(index){
  const key=leaves[(index+leaves.length)%leaves.length][0]
  if(location.hash==="#"+key)turn()
  else location.hash=key
}
$("total").textContent=number(leaves.length)
leaves.forEach(([key,name,title],i)=>{
  for(const [id,long] of [["route",false],["chapters",true]]){
    const b=document.createElement("button")
    b.title=title.replace("\n","")
    b.setAttribute("aria-label",b.title)
    if(long){
      const index=document.createElement("small");index.textContent=number(i+1)
      b.append(index,b.title)
    }
    b.onclick=()=>{panel.close();jump(i)}
    $(id).append(b)
  }
})
function contents(guide){
  $("heading").textContent=guide?"给 Dots　·　2027":"远航　·　目录"
  $("files").hidden=!guide
  $("chapters").hidden=guide
  panel.showModal()
  panel.scrollTop=0
}
$("guide").onclick=()=>contents(true)
$("catalog").onclick=()=>contents(false)
$("prev").onclick=()=>jump(page-1)
$("arrow").onclick=$("next").onclick=()=>jump(page+1)
$("expand").onclick=()=>{
  $("print").src=page===0?"Views/01-海天全景.jpg":$("plate").src
  $("print").alt=$("caption").textContent=$("plate").alt
  $("file").href=$("original").href
  box.showModal()
}
for(const d of [panel,box]){
  d.querySelector(".close").onclick=()=>d.close()
  d.addEventListener("click",e=>{if(e.target===d)d.close()})
}
addEventListener("keydown",e=>{
  if(panel.open||box.open||e.altKey||e.ctrlKey||e.metaKey)return
  if(e.key==="ArrowRight")jump(page+1)
  if(e.key==="ArrowLeft"&&page)jump(page-1)
  if(e.key==="Home")jump(0)
  if(e.key==="End")jump(end)
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){
    e.preventDefault()
    const n=leaves[page][4].length
    selectPhoto((photo+(e.key==="ArrowDown"?1:-1)+n)%n)
  }
})
let start
$("expand").addEventListener("touchstart",e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true})
$("expand").addEventListener("touchend",e=>{
  if(!start)return
  const touch=e.changedTouches[0],x=touch.clientX-start.clientX,y=touch.clientY-start.clientY
  if(Math.abs(x)>Math.max(50,Math.abs(y)*1.5)){
    e.preventDefault()
    if(x<0||page)jump(page+(x<0?1:-1))
  }
  start=null
},{passive:false})
addEventListener("hashchange",turn)
turn()
