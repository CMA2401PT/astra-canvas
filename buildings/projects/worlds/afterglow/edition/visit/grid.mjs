// 浏览器与命令行共用这份方块索引。眼睛所在格按连续坐标向下取整，
// 脚底高度则是承重面的实际高度，踩到下半砖时保留半格。
export function unpack(bytes){
  const {buffer,byteOffset,byteLength}=bytes
  const view=new DataView(buffer,byteOffset,byteLength)
  if(view.getUint32(0,false)!==0x56594731)throw Error("需要 VYG1 地图")
  const size=view.getUint32(4,true)
  const metadata=JSON.parse(new TextDecoder().decode(bytes.subarray(8,8+size)))
  const pos=8+Math.ceil(size/4)*4
  const count=1+metadata.size[0]*metadata.size[2]
  const offsets=new Uint32Array(buffer,byteOffset+pos,count)
  const len=byteLength-pos-4*count
  if(len!==8*offsets[count-1])throw Error("方块表不完整")
  const runs=new Uint16Array(buffer,byteOffset+pos+4*count,len/2)
  return {metadata,offsets,runs}
}

export function atlas({metadata,offsets,runs}){
  const {origin:[ox,oy,oz],size:[w,h,d],materials,sources}=metadata
  const height=materials.map(m=>m.shape==="slab"?.5:1)
  const clear=materials.map(m=>(m.opacity??1)<.8)
  const printable=materials.map(m=>(m.name??m.key))
  const column=(x,z)=>x>=ox&&x<ox+w&&z>=oz&&z<oz+d?(z-oz)*w+(x-ox):-1
  function seek(x,y,z){
    const i=column(x,z)
    if(i===-1 || y<oy || y>=oy+h)return -1
    y-=oy
    let lo=offsets[i],hi=offsets[i+1]
    while(lo<hi){
      const m=(lo+hi)>>1
      if(y<runs[m*4])hi=m
      else if(y>=runs[m*4+1])lo=m+1
      else return m*4
    }
    return -1
  }
  const id=(x,y,z)=>{const r=seek(x,y,z);return r===-1?-1:runs[r+2]}
  function block(x,y,z){
    x=Math.floor(x);y=Math.floor(y);z=Math.floor(z)
    const r=seek(x,y,z);if(r<0)return null
    const k=runs[r+2]
    return {cell:[x,y,z],source:sources[runs[r+3]],material:materials[k].key,name:printable[k]}
  }
  // 每一步都给来访者留出整格宽、1.8 格高的空间。
  function headroom(x,y,z){
    for(let b=Math.floor(y);b<y+1.8;b++){
      const m=id(x,b,z)
      if(m>=0 && b+height[m]>y)return false
    }
    return true
  }
  function standing(x,y,z){
    const f=Math.ceil(y)-1,m=id(x,f,z)
    return m>=0 && f+height[m]===y && headroom(x,y,z)
  }
  function step(x,y,z,dx,dz,limit=1){
    const a=x+dx,c=z+dz
    for(const k of [0,.5,-.5,1,-1]){
      if(Math.abs(k)>limit)continue
      const b=y+k
      if(!standing(a,b,c))continue
      if(k>0&&!headroom(x,b,z) || k<0&&!headroom(a,y,c))continue
      return [a,b,c]
    }
  }
  const code=([x,y,z])=>((2*(y-oy))*d+z-oz)*w+x-ox
  const directions=[[1,0],[0,1],[-1,0],[0,-1]]
  // 两个方向各扩完一层才换边。这样在海面和细桥之间能优先探索较小的桥端，
  // 第一次相遇依然给出最少步数。step 同时检查两侧的净空，所以每一步都能倒走。
  function walk(start,finish,{limit=1,cap=320000,filter=()=>true}={}){
    const foot=p=>p.map((v,i)=>i===1?v:Math.floor(v))
    const source=foot(start),goal=foot(finish)
    if(!standing(...source))return {error:"起点没有落脚处",at:source}
    if(!standing(...goal))return {error:"终点没有落脚处",at:goal}
    const first=code(source)
    if(first===code(goal))return {steps:0,path:[source]}

    function bank(point){
      const root={point,prev:null}
      return {layer:[root],visited:new Map([[code(point),root]])}
    }
    function chain(node){
      const result=[]
      for(;node;node=node.prev)result.push(node.point)
      return result
    }
    const forward=bank(source),reverse=bank(goal)
    const distance=([x,y,z])=>Math.hypot(x-goal[0],y-goal[1],z-goal[2])
    let closest=source,remaining=distance(source),searched=0
    const failure=error=>({error,from:source,to:goal,closest,searched})
    if(!filter(goal))return failure("未连通")
    while(forward.layer.length&&reverse.layer.length){
      const up=forward.layer.length<=reverse.layer.length
      const side=up?forward:reverse,other=up?reverse:forward
      const next=[]
      for(const node of side.layer){
        if(searched>=cap)return failure("搜索到达上限")
        searched++
        const [x,y,z]=node.point
        for(const [dx,dz] of directions){
          const p=step(x,y,z,dx,dz,limit)
          if(!p)continue
          const id=code(p)
          if(side.visited.has(id)||id!==first&&!filter(p))continue
          const meeting=other.visited.get(id)
          if(meeting){
            const left=chain(up?node:meeting),right=chain(up?meeting:node)
            return {steps:left.length+right.length-1,path:left.reverse().concat(right)}
          }
          const child={point:p,prev:node}
          side.visited.set(id,child)
          next.push(child)
          if(up){
            const gap=distance(p)
            if(gap<remaining){closest=p;remaining=gap}
          }
        }
      }
      side.layer=next
    }
    return failure("未连通")
  }
  // 沿有限线段逐格推进。在棱角恰好同时穿过两三个面时，一起跨过它们。
  function ray(from,to,{glass=false}={}){
    const a=from.map(Math.floor),v=to.map((n,i)=>n-from[i]),s=v.map(Math.sign)
    const dt=v.map(n=>n===0?Infinity:1/Math.abs(n))
    const t=a.map((n,i)=>s[i]===0?Infinity:(n+(s[i]>0?1:0)-from[i])/v[i])
    const length=Math.hypot(...v)
    if(!Number.isFinite(length) || length>10000)throw Error("视线过长或无效")
    let u=0
    while(u<=1){
      const next=Math.min(...t,1+1e-9)
      const m=id(a[0],a[1],a[2])
      if(next>u+1e-12 && m>=0 && (glass||!clear[m])){
        const top=a[1]+height[m],lo=from[1]+Math.min(u*v[1],next*v[1])
        if(lo<top){
          const cut=v[1]<0?Math.max(u,(top-from[1])/v[1]):u
          return {...block(...a),distance:+(cut*length).toFixed(4)}
        }
      }
      if(next>1)break
      for(let i=0;i<3;i++)if(t[i]<=next+1e-11){a[i]+=s[i];t[i]+=dt[i]}
      u=next
    }
    return null
  }
  return {metadata,offsets,runs,seek,id,column,block,standing,headroom,step,walk,ray}
}
