// No browser, filesystem or network dependency. Cell coordinates are integers.
// Continuous points (eyes) are floored. Feet are the elevation above the floor.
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
  // A conservative full-square avatar with 1.8 cells' headroom.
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
  function walk(start,finish,{limit=1,cap=320000,filter=()=>true}={}){
    const source=start.map((v,i)=>i===1?v:Math.floor(v))
    const goal=finish.map((v,i)=>i===1?v:Math.floor(v))
    if(!standing(...source))return {error:"起点没有落脚处",at:source}
    if(!standing(...goal))return {error:"终点没有落脚处",at:goal}
    const end=code(goal), q=[source],prev=[-1],seen=new Set([code(source)])
    let best=0,bestDist=Infinity
    for(let i=0;i<q.length && i<cap;i++){
      const p=q[i]
      if(code(p)===end){
        const path=[]
        for(let k=i;k!==-1;k=prev[k])path.push(q[k])
        return {steps:path.length-1,path:path.reverse()}
      }
      const dist=Math.hypot(p[0]-goal[0],p[1]-goal[1],p[2]-goal[2])
      if(dist<bestDist){bestDist=dist;best=i}
      for(const [dx,dz] of directions){
        const v=step(p[0],p[1],p[2],dx,dz,limit)
        if(!v||!filter(v))continue
        const key=code(v);if(seen.has(key))continue
        q.push(v);prev.push(i);seen.add(key)
      }
    }
    return {error:q.length>=cap?"搜索到达上限":"未连通",from:source,to:goal,closest:q[best],searched:q.length}
  }
  // Amanatides-Woo traversal of a finite segment. Tied faces are crossed together.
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
