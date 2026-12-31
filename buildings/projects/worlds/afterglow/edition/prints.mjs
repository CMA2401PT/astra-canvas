// 从离线地图的同名机位直接出片，桌面和手机画册公用一套画幅。
import { mkdirSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { chromium } from "playwright-core"
import { browserPath } from "../../../../../src/server/render.ts"

const folder=resolve(process.argv[2]??"../FirstLight")
const out=join(folder,"Views")
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({executablePath:browserPath(),args:["--enable-gpu","--use-angle=metal"]})
const page=await browser.newPage({viewport:{width:1280,height:840}})
const sceneList=[
  "whole","arm","curve","farther","press-hall","letterpress","books","valley-spring","snow-left","snow-right",
  "pearl","shell-left","shell-right","ascent-wind","takeoff","swift-window","probe","golden","beyond",
  "library-hour","skylight","twin","library-ray","meeting","ascent-porch","traveler","return","observatory",
  "window-left","window-right","reprise-before","reprise-line","reprise-dawn","guard","cirrus","house",
]
try {
  await page.goto(pathToFileURL(join(folder,"Room/index.html")).href+"#whole")
  await page.waitForFunction(()=>document.body.dataset.ready)
  if(await page.evaluate(()=>document.body.dataset.engine!=="gpu")) throw Error("印制画册需要 WebGL 2")
  const take=async (name,w,h,samples,file,camera=name)=>{
    const data=await page.evaluate(({camera,w,h,samples})=>{
      const target=camera.startsWith("see=")?Voyage.fromPostcard(g,camera):Voyage.camera(g,camera)
      draw(target,null,0,false,{w,h,samples})
      const gl=view.getContext("webgl2")
      if(gl.isContextLost()||gl.drawingBufferWidth!==w||gl.drawingBufferHeight!==h) throw Error("相机缓冲区不足")
      const type=w===64?"image/png":"image/jpeg"
      return view.toDataURL(type,.955).split(",")[1]
    },{camera,w,h,samples})
    writeFileSync(join(out,file),Buffer.from(data,"base64"))
    console.log(name,w,h,file)
  }
  await take("icon",64,64,64,"icon.png","see=2,933,600/-53,912,-25/-277")
  for(const name of sceneList) await take(name,2560,1920,12,name+".jpg")
  await take("voyage",2560,3840,16,"02-天梯长卷.jpg")
} finally {await browser.close()}
