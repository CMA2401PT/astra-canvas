import {deflateSync,crc32} from "node:zlib"
import {painter} from "./trace.mjs"

function segment(type,value){
  const out=Buffer.alloc(value.length+12)
  out.writeUInt32BE(value.length)
  out.write(type,4)
  value.copy(out,8)
  out.writeUInt32BE(crc32(out.subarray(4,8+value.length)),8+value.length)
  return out
}
function png(pixels,w,h){
  const header=Buffer.alloc(13)
  header.writeUInt32BE(w)
  header.writeUInt32BE(h,4)
  header[8]=8
  header[9]=6
  const raw=Buffer.alloc((w*4+1)*h)
  for(let j=0;j<h;j++)raw.set(pixels.subarray(j*w*4,(j+1)*w*4),1+j*(w*4+1))
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),segment("IHDR",header),
    segment("IDAT",deflateSync(raw)),segment("IEND",Buffer.alloc(0))])
}

export function printView(g,cam,width,ascii=false,height){
  const w=Math.floor(width??(ascii?72:960))
  if(w<12||w>2560||!Number.isFinite(w))throw Error("宽度可选 12 到 2560。")
  // 竖幅全景按机位预留的宽高比出片，文本模式另外补偿字形的高宽差。
  const ratio=1/(cam.fitAspect??16/9)
  const h=height===undefined?Math.max(1,Math.round(w*ratio*(ascii?.56:1))):Math.floor(height)
  if(!Number.isFinite(h)||h<1||h>4096||h*w>10_000_000)throw Error("高度可选 1 到 4096，最多一千万像素。")
  const rgba=painter(g)(cam,w,h)
  if(!ascii)return png(rgba,w,h)
  const symbols="  .·:-=+o*#%@"
  let result=""
  for(let j=0;j<h;j++){
    for(let i=0;i<w;i++){
      const k=(j*w+i)*4
      const light=rgba[k]*.213+rgba[k+1]*.715+rgba[k+2]*.072
      result+=symbols[Math.min(symbols.length-1,Math.floor(light*symbols.length/256))]
    }
    result+="\n"
  }
  return result
}
