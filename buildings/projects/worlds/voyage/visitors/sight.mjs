// Observation and inspection shared by command line and the offline room.
// No answer is stored here. The letter is read from its two kinds of voxel.
export function readPlate(g){
  const {corner,columns,rows,one,zero}=g.metadata.plate
  if(columns*rows%8)throw Error("版心有残页")
  const bytes=new Uint8Array(columns*rows/8)
  for(let i=0;i<columns*rows;i++){
    const x=corner[0]+i%columns,z=corner[2]+Math.floor(i/columns)
    const key=g.block(x,corner[1],z)?.material
    if(key!==zero&&key!==one)throw Error("在 "+x+","+corner[1]+","+z+" 找不到活字")
    if(key===one)bytes[i>>3]|=1<<(7-i%8)
  }
  return new TextDecoder("utf-8",{fatal:true}).decode(bytes)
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
    // A point at the centre can be hidden even though a corner is visible.
    // Sample the three faces facing the observer. Return an actual ray, not
    // an estimate of a projected area.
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

// On the pier, a standing visitor is much closer than the elevation camera.
const closeViews={
  pier:{target:[-183,25,96],fov:67},
  ball:{target:[-96,41,149],fov:83},
  thrower:{target:[-187,33,98],fov:68},
  court:{target:[104,8.05,109],fov:79},
  scope:{target:[-174,43,105],fov:78},
  stone:{target:[103,8.2,111],fov:71},
  start:{target:[-106,14,51],fov:66},
  scarf:{target:[-158,524,105],fov:75},
  fork:{target:[-77,498,95],fov:67},
  entry:{target:[-6,508,84],fov:68},
  door:{target:[-58,617,-24],fov:66}
}

export function camera(g,from,to,fov,ortho){
  const m=g.metadata
  const eye=address(g,from)
  const stop=Object.hasOwn(m.stops,from)?m.stops[from]:null
  const c=m.cameras.find(c=>c.id===(stop?.camera??from.replace(/^@/,"")))
  const close=stop?closeViews[from]:null
  const target=to?address(g,to):close?.target??c?.target??m.targets.sun
  if(Math.hypot(...eye.map((x,i)=>x-target[i]))<1e-6)throw Error("请让目标离开眼睛的位置。")
  if(fov!==undefined && ortho!==undefined)throw Error("透视视角和正交高度只能选一种。")
  const angle=fov===undefined?close?.fov??c?.fov??60:Number(fov)
  if(!Number.isFinite(angle)||angle<2||angle>149)throw Error("视角应在 2 到 149 度之间。")
  const span=ortho===undefined ? (!stop&&!to&&fov===undefined?c?.ortho:undefined) : Number(ortho)
  if(span!==undefined && (!Number.isFinite(span)||span<1||span>10000))throw Error("正交高度应在 1 到 10000 格之间。")
  return {eye,target,fov:angle,...(span&&{ortho:span})}
}

// Portable postcards contain only seven numbers. No user text, session or path.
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
