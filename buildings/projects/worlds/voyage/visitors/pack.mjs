// A column directory followed by runs of occupied cells. In each nonempty
// column, runs are stored from low to high. Air has no records.
import { gzipSync } from "node:zlib"
import { writeFileSync } from "node:fs"

export function pack({cells,materials,sources,warnings},palette,extra={}){
  if(warnings.length) throw Error(warnings.join("\n"))
  let ax=Infinity, ay=Infinity, az=Infinity, bx=-Infinity, by=-Infinity,bz=-Infinity
  for(let i=0;i<cells.length;i+=5){
    ax=Math.min(ax,cells[i]);ay=Math.min(ay,cells[i+1]);az=Math.min(az,cells[i+2])
    bx=Math.max(bx,cells[i]);by=Math.max(by,cells[i+1]);bz=Math.max(bz,cells[i+2])
  }
  const nx=bx-ax+1, height=by-ay+1, nz=bz-az+1
  if(Math.max(height,sources.length,materials.length)>65534)throw Error("需要改为 32 位记录")
  const address=(x,z)=>x-ax+(z-az)*nx
  const count=nx*nz, starts=new Uint32Array(count+1)
  for(let i=0;i<cells.length;i+=5)starts[address(cells[i],cells[i+2])+1]++
  for(let i=1;i<=count;i++) starts[i]+=starts[i-1]
  const fill=starts.slice(), ordered=new Uint32Array(cells.length/5)
  for(let i=0;i<cells.length;i+=5)ordered[fill[address(cells[i],cells[i+2])]++]=i
  const runs=new Uint16Array(ordered.length*4)
  const offsets=new Uint32Array(count+1)
  let j=0,blocks=0
  for(let k=0;k<count;k++){
    const lo=starts[k],hi=starts[k+1]
    offsets[k]=j/4
    if(lo===hi)continue
    if(hi>lo+1)ordered.subarray(lo,hi).sort((a,b)=>cells[a+1]-cells[b+1])
    let prev=-2
    for(let n=lo;n<hi;n++){
      const i=ordered[n], y=cells[i+1]-ay, m=cells[i+3], s=cells[i+4]
      if(y<=prev)throw Error("duplicate cell")
      if(y===prev+1 && runs[j-2]===m && runs[j-1]===s)runs[j-3]=y+1
      else {runs[j++]=y;runs[j++]=y+1;runs[j++]=m;runs[j++]=s}
      prev=y; blocks++
    }
  }
  offsets[count]=j/4
  const metadata={
    version:1,origin:[ax,ay,az],size:[nx,height,nz],blocks,
    materials:materials.map((key)=>({key,...palette[key]})),
    sources,...extra
  }
  return {metadata,offsets,runs:runs.subarray(0,j)}
}

export function serialize(world,file){
  const header=Buffer.from(JSON.stringify(world.metadata))
  const prefix=Buffer.alloc(8);prefix.write("VYG1");prefix.writeUInt32LE(header.length,4)
  const pad=Buffer.alloc((4-header.length%4)%4)
  const bytes=Buffer.concat([prefix,header,pad,Buffer.from(world.offsets.buffer),
    Buffer.from(world.runs.buffer,world.runs.byteOffset,world.runs.byteLength)])
  const gz=gzipSync(bytes,{level:8})
  // A local script makes the same file directly readable from file: in a browser
  // without a fetch request or server. The command line reads it as inert data.
  writeFileSync(file,'globalThis.VOYAGE_DATA="'+gz.toString("base64")+'";\n')
  return {raw:bytes.length,compressed:gz.length}
}
