// 直接在方块地图里采光。每块底片多算两圈最宽的光晕，合并时只收中间的像素。
import { createWriteStream, mkdirSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { createDeflate, crc32, inflateSync } from "node:zlib"
import { once } from "node:events"
import { chromium } from "playwright-core"
import { browserPath } from "../../../../../src/server/render.ts"

const [folder,frame,path,width,height,count="24",size="2560",guard="128"]=process.argv.slice(2)
const W=Number(width), H=Number(height), samples=Number(count), edge=Number(size), bleed=Number(guard)
const browser=await chromium.launch({executablePath:browserPath(),args:["--enable-gpu","--use-angle=metal"]})
mkdirSync(dirname(path),{recursive:true})

// 原片每行按横向色差压缩。整行是在所有分区读回后才写入，文件里只有一套完整的坐标。
function film(path,w,h) {
  const stream=createWriteStream(path)
  const chunk=(kind,bytes)=>{
    const block=Buffer.alloc(12+bytes.length)
    block.writeUInt32BE(bytes.length)
    block.write(kind,4)
    bytes.copy(block,8)
    block.writeUInt32BE(crc32(block.subarray(4,-4)),8+bytes.length)
    stream.write(block)
  }
  const header=Buffer.alloc(13)
  header.writeUInt32BE(w)
  header.writeUInt32BE(h,4)
  header[8]=8
  header[9]=2
  stream.write(Buffer.from([137,80,78,71,13,10,26,10]))
  chunk("IHDR",header)
  chunk("sRGB",Buffer.of(0))
  const z=createDeflate({level:5,chunkSize:65536})
  z.on("data",data=>chunk("IDAT",data))
  return {
    async print(rgb,lines){
      const pitch=w*3
      const strip=Buffer.allocUnsafe((pitch+1)*lines)
      for(let y=0;y<lines;y++){
        const index=y*(pitch+1)
        strip[index]=1
        const start=y*pitch
        for(let i=0;i<3;i++) strip[index+i+1]=rgb[start+i]
        for(let i=3;i<pitch;i++) strip[index+i+1]=rgb[start+i]-rgb[start+i-3]
      }
      if(!z.write(strip)) await once(z,"drain")
    },
    async seal(){
      z.end()
      await once(z,"end")
      chunk("IEND",Buffer.alloc(0))
      stream.end()
      await once(stream,"finish")
    }
  }
}
try {
  const page=await browser.newPage({viewport:{width:1280,height:840}})
  page.on("pageerror",e=>console.error(e.message))
  await page.goto(pathToFileURL(resolve(folder,"Room/index.html")).href+"#whole")
  await page.waitForFunction(()=>document.body.dataset.ready)
  if(await page.evaluate(()=>document.body.dataset.engine!=="gpu")) throw Error("印制大幅照片需要 WebGL 2")
  const image=film(path,W,H)
  for(let y=0;y<H;y+=edge){
    const h=Math.min(H-y,edge)
    const strip=Buffer.allocUnsafe(W*h*3)
    for(let x=0;x<W;x+=edge){
      const w=Math.min(W-x,edge)
      const a=Math.min(bleed,x), b=Math.min(bleed,y)
      const c=Math.min(bleed,W-x-w), d=Math.min(bleed,H-y-h)
      const shot={w:w+a+c,h:h+b+d,paper:[W,H],tile:[x-a,H-y-h-d],samples}
      const pixels=await page.evaluate(async ({shot,frame,w,h,a,d})=>{
        const camera=frame.startsWith("see=")?Voyage.fromPostcard(g,frame):Voyage.camera(g,frame)
        const gl=view.getContext("webgl2")
        draw(camera,null,0,false,shot)
        const data=new Uint8Array(4*w*h)
        gl.readPixels(a,d,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data)
        if(gl.isContextLost()||gl.getError()||gl.drawingBufferWidth!==shot.w || gl.drawingBufferHeight!==shot.h)
          throw Error("底片尺寸不符，请降低单块尺寸")
        const rgb=new Uint8Array(3*w*h)
        let at=0
        for(let y=h-1;y>=0;y--){
          let p=y*w*4
          for(let x=0;x<w;x++,p+=4){
            rgb[at++]=data[p];rgb[at++]=data[p+1];rgb[at++]=data[p+2]
          }
        }
        const packed=new Blob([rgb]).stream().pipeThrough(new CompressionStream("deflate"))
        const blob=await new Response(packed).blob()
        return new Promise((res,rej)=>{
          const reader=new FileReader()
          reader.onload=()=>res(reader.result.split(",")[1])
          reader.onerror=()=>rej(reader.error)
          reader.readAsDataURL(blob)
        })
      },{shot,frame,w,h,a,d})
      const rgb=inflateSync(Buffer.from(pixels,"base64"))
      for(let j=0;j<h;j++) rgb.copy(strip,(j*W+x)*3,j*w*3,(j+1)*w*3)
    }
    await image.print(strip,h)
    console.log(frame,W+" × "+H,Math.round((y+h)*100/H)+"%")
  }
  await image.seal()
} finally {await browser.close()}
