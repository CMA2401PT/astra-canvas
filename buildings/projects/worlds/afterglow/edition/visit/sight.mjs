// 铜版与阶灯的每八位组成一个字节，先读高位。实际文字要在开图后，从方块逐格读出。
function decode(count,bit){
  if(count%8)throw Error("最后一个字节不完整")
  const bytes=new Uint8Array(count/8)
  for(let i=0;i<count;i++)bytes[i>>3]|=bit(i)<<(7-i%8)
  return new TextDecoder("utf-8",{fatal:true}).decode(bytes)
}

export function readPlate(g){
  const {corner,columns,rows,one,zero}=g.metadata.plate
  return decode(columns*rows,i=>{
    const x=corner[0]+i%columns,z=corner[2]+Math.floor(i/columns)
    const key=g.block(x,corner[1],z)?.material
    if(key===one)return 1
    if(key===zero)return 0
    throw Error("在 "+x+","+corner[1]+","+z+" 找不到活字")
  })
}

// 灯位沿登云方向排列。左亮为零、右亮为一，同明或同暗都无法辨认。
export function readBridgeLights(g){
  const pairs=g.metadata.bridgeLights
  const lit="afterglow-ascent::lit",unlit="afterglow-ascent::unlit"
  return decode(pairs.length,i=>{
    const {left,right}=pairs[i]
    const a=g.block(...left)?.material,b=g.block(...right)?.material
    if(a===lit&&b===unlit)return 0
    if(a===unlit&&b===lit)return 1
    throw Error("天梯第 "+(i+1)+" 对灯无法辨认")
  })
}

export function starView(g,number){
  const star=g.metadata.stars.find(s=>s.number===number)
  if(!star)throw Error("星号应在 1 到 "+g.metadata.stars.length+" 之间")
  const center=star.cell.map(n=>n+.5)
  const views={}
  for(const name of ["shell-left","shell-right"]){
    const eye=g.metadata.stops[name].eye
    const test=p=>g.ray(eye,p,{glass:true})
    const hit=test(center)
    // 星心被遮住时，三个朝向座位的面上仍可能有一角可见。返回一条实际命中的视线。
    let witness=hit?.source===star.source?center:null
    for(let axis=0;axis<3 && !witness;axis++){
      for(let j=0;j<=8&&!witness;j++)for(let k=0;k<=8;k++){
        const p=star.cell.slice()
        p[axis]+=eye[axis]<center[axis]?.015:.985
        p[(axis+1)%3]+=.02+j*.12
        p[(axis+2)%3]+=.02+k*.12
        if(test(p)?.source===star.source){witness=p.map(n=>+n.toFixed(4));break}
      }
    }
    views[name]={eye,centerHit:hit?.source??null,witness}
  }
  return {star,views}
}

export function address(g,word,use="eye"){
  const m=g.metadata
  if(!word)throw Error("请给出地点名或 x,y,z。")
  if(Object.hasOwn(m.stops,word)) {
    const p=m.stops[word][use]
    if(!p)throw Error(word+" 是相机或物体，没有落脚处。")
    return p
  }
  if(use==="eye"){
    if(Object.hasOwn(m.targets,word))return m.targets[word]
    const camera=m.cameras.find(c=>c.id===word.replace(/^@/,""))
    if(camera)return camera.eye
  }
  const v=word.split(",").map(Number)
  if(v.length!==3||!v.every(n=>Number.isFinite(n)&&Math.abs(n)<=100000)||word.split(",").some(v=>!v.trim()))throw Error("找不到 "+word+"。可以用 places 查看地名。")
  return v
}

// 站在地上时，眼睛比取全景的相机低得多。方向按脚点相对定位，随整座岛一起移动。
const closeViews={
  pier:{offset:[-41,18,-12],fov:67},
  ball:{offset:[10,41,-21],fov:83},
  catch:{target:"red",fov:79},
  court:{offset:[-7,1.05,6],fov:79},
  scope:{offset:[11,11,12],fov:78},
  stone:{offset:[-6,1.2,8],fov:71},
  start:{offset:[-34,16,-6],fov:66},
  scarf:{offset:[-9,43,14],fov:75},
  fork:{offset:[42,17,11],fov:67},
  entry:{offset:[23,4,0],fov:68},
  door:{offset:[54,7,1],fov:66},
}

export function camera(g,from,to,fov,ortho){
  const m=g.metadata
  const eye=address(g,from)
  const stop=Object.hasOwn(m.stops,from)?m.stops[from]:null
  const c=m.cameras.find(c=>c.id===(stop?.camera??from.replace(/^@/,"")))
  const close=stop?closeViews[from]:null
  const target=to?address(g,to):close?.offset?stop.feet.map((n,i)=>n+close.offset[i])
    :m.targets[close?.target]??c?.target??m.targets.sun
  if(Math.hypot(...eye.map((x,i)=>x-target[i]))<1e-6)throw Error("请让目标离开眼睛的位置。")
  if(fov!==undefined && ortho!==undefined)throw Error("透视视角和正交高度只能选一种。")
  const angle=fov===undefined?close?.fov??c?.fov??60:Number(fov)
  if(!Number.isFinite(angle)||angle<2||angle>149)throw Error("视角应在 2 到 149 度之间。")
  const span=ortho===undefined ? (!stop&&!to&&fov===undefined?c?.ortho:undefined) : Number(ortho)
  if(span!==undefined && (!Number.isFinite(span)||span<1||span>10000))throw Error("正交高度应在 1 到 10000 格之间。")
  const fitAspect=!stop&&!to&&fov===undefined&&ortho===undefined?c?.fitAspect:undefined
  return {eye,target,fov:angle,...(span&&{ortho:span}),...(fitAspect&&{fitAspect})}
}

// 明信片里的七个数字依次给出眼睛、目标和镜头。最后一个数为负时，绝对值表示正交高度。
export function postcard(cam){
  const pack=p=>p.map(n=>+n.toFixed(6)).join(",")
  return "see="+pack(cam.eye)+"/"+pack(cam.target)+"/"+pack([cam.ortho?-cam.ortho:cam.fov])
}

export function fromPostcard(g,fragment){
  const key=fragment.replace(/^#/,"")
  if(!/^see=[\d.,\/-]{9,220}$/.test(key))throw Error("看不清这张明信片。")
  const [eye,target,value,extra]=key.slice(4).split("/")
  const field=Number(value)
  if(extra!==undefined||!target||!Number.isFinite(field))throw Error("明信片没有完整的机位。")
  return field<0?camera(g,eye,target,undefined,-field):camera(g,eye,target,field)
}
